// Throwaway probe client for Upstash Redis over its REST API. See docs/work/20261215-1439-upstash-spike.md.

export const KEY_PREFIX = "fivehearts:spike:";

// Compare-and-set on a hash that holds a version (v) and the data (d). Returns 1 when written, 0 when the
// expected version is stale.
export const CAS_SCRIPT = [
  "local cur = redis.call('HGET', KEYS[1], 'v')",
  "if not cur then cur = '0' end",
  "if cur == ARGV[1] then",
  "  redis.call('HSET', KEYS[1], 'v', tostring(tonumber(cur) + 1), 'd', ARGV[2])",
  "  return 1",
  "end",
  "return 0",
].join("\n");

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createClient({ url, token, fetchImpl = globalThis.fetch }) {
  const base = String(url).replace(/\/+$/, "");
  const auth = { Authorization: `Bearer ${token}` };

  async function command(args) {
    const res = await fetchImpl(base, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(30000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.error) {
      throw new Error(`${args[0]} failed: HTTP ${res.status} ${body?.error ?? "unreadable response"}`.trim());
    }
    return body.result;
  }

  // Opens a subscribe stream. onEvent gets { type, channel, message } for each "data:" line.
  // Resolves `ready` on the subscribe acknowledgement and `closed` when the stream ends.
  function subscribe(channel, onEvent) {
    const controller = new AbortController();
    let markReady;
    let failReady;
    const ready = new Promise((resolve, reject) => {
      markReady = resolve;
      failReady = reject;
    });
    ready.catch(() => {}); // a caller that never awaits `ready` must not cause an unhandled rejection
    const closed = (async () => {
      let reader;
      try {
        const res = await fetchImpl(`${base}/subscribe/${encodeURIComponent(channel)}`, {
          method: "POST",
          headers: { ...auth, Accept: "text/event-stream" },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) throw new Error(`subscribe failed: HTTP ${res.status}`);
        reader = res.body.getReader();
        const decoder = new TextDecoder();
        let pending = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          pending += decoder.decode(value, { stream: true });
          let newline;
          while ((newline = pending.indexOf("\n")) >= 0) {
            const line = pending.slice(0, newline).replace(/\r$/, "");
            pending = pending.slice(newline + 1);
            if (!line.startsWith("data:")) continue;
            const event = parseEventData(line.slice(5).trimStart());
            if (event.type === "subscribe") markReady();
            onEvent(event);
          }
        }
      } catch (error) {
        failReady(error);
        if (error?.name !== "AbortError") throw error;
      } finally {
        // Release the connection on every exit path, including an error thrown by onEvent.
        controller.abort();
        reader?.cancel().catch(() => {});
      }
      failReady(new Error("stream ended before the subscribe acknowledgement"));
    })();
    closed.catch(() => {});
    return { ready, closed, close: () => controller.abort() };
  }

  return {
    command,
    get: (key) => command(["GET", key]),
    set: (key, value) => command(["SET", key, value]),
    del: (key) => command(["DEL", key]),
    publish: (channel, message) => command(["PUBLISH", channel, message]),
    casRead: async (key) => {
      const [version, data] = await command(["HMGET", key, "v", "d"]);
      return { version: version ?? "0", data: data ?? null };
    },
    casWrite: async (key, expectedVersion, data) =>
      (await command(["EVAL", CAS_SCRIPT, "1", key, String(expectedVersion), data])) === 1,
    subscribe,
  };
}

// "message,chan,payload" keeps commas inside the payload; "subscribe,chan,1" is the acknowledgement.
export function parseEventData(text) {
  const first = text.indexOf(",");
  if (first < 0) return { type: "raw", channel: "", message: text };
  const second = text.indexOf(",", first + 1);
  if (second < 0) return { type: text.slice(0, first), channel: text.slice(first + 1), message: "" };
  return { type: text.slice(0, first), channel: text.slice(first + 1, second), message: text.slice(second + 1) };
}

async function timed(name, run) {
  const started = Date.now();
  try {
    const detail = await run();
    return { name, ok: true, ms: Date.now() - started, detail };
  } catch (error) {
    return { name, ok: false, ms: Date.now() - started, detail: String(error?.message ?? error) };
  }
}

function payloadOf(bytes) {
  const item = { id: "x".repeat(11), r: 4, c: "main", t: 1765800000000 };
  const count = Math.max(1, Math.floor(bytes / JSON.stringify(item).length));
  return JSON.stringify(Array.from({ length: count }, () => item));
}

// Stores a value of about `bytes`, reads it back and compares it.
export function probeRoundTrip(client, bytes) {
  return timed(`round trip of ${Math.round(bytes / 1024)} KB`, async () => {
    const key = `${KEY_PREFIX}roundtrip`;
    const value = payloadOf(bytes);
    const t0 = Date.now();
    let back;
    let writeMs;
    let readMs;
    try {
      await client.set(key, value);
      writeMs = Date.now() - t0;
      const t1 = Date.now();
      back = await client.get(key);
      readMs = Date.now() - t1;
    } finally {
      await client.del(key).catch(() => {});
    }
    if (back !== value) throw new Error(`value differs: wrote ${value.length} chars, read ${back?.length ?? "none"}`);
    return `${value.length} chars; write ${writeMs} ms, read ${readMs} ms`;
  });
}

// Two writers hold the same version; exactly one may win, and a stale writer must lose.
export function probeCompareAndSet(client) {
  return timed("compare-and-set with two concurrent writers", async () => {
    const key = `${KEY_PREFIX}cas`;
    await client.del(key);
    const [a, b] = await Promise.all([client.casWrite(key, 0, "from A"), client.casWrite(key, 0, "from B")]);
    if (Number(a) + Number(b) !== 1) throw new Error(`expected exactly one winner, got A=${a} B=${b}`);
    const afterRace = await client.casRead(key);
    const expectedData = a ? "from A" : "from B";
    if (afterRace.version !== "1" || afterRace.data !== expectedData) {
      throw new Error(`after the race: version ${afterRace.version}, data ${afterRace.data}, expected 1 and "${expectedData}"`);
    }
    const stale = await client.casWrite(key, 0, "stale");
    if (stale) throw new Error("a write with a stale version was accepted");
    const fresh = await client.casWrite(key, afterRace.version, "fresh");
    if (!fresh) throw new Error("a write with the current version was refused");
    const final = await client.casRead(key);
    await client.del(key);
    if (final.data !== "fresh" || final.version !== "2") {
      throw new Error(`unexpected final state: version ${final.version}, data ${final.data}`);
    }
    return `winner ${a ? "A" : "B"}; stale write refused; final version ${final.version}`;
  });
}

// Subscribes, publishes one message and measures how long it takes to arrive.
export function probePubSub(client, { timeoutMs = 8000 } = {}) {
  return timed("publish and receive through a subscribe stream", async () => {
    const channel = `${KEY_PREFIX}chan`;
    const token = `ping-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let resolveMessage;
    const received = new Promise((resolve) => {
      resolveMessage = resolve;
    });
    // Only this run's token counts, so a leftover message from an earlier run cannot fail or fake the probe.
    const stream = client.subscribe(channel, (event) => {
      if (event.type === "message" && event.message === token) resolveMessage(Date.now());
    });
    try {
      await withTimeout(stream.ready, timeoutMs, "subscribe acknowledgement");
      const sentAt = Date.now();
      await client.publish(channel, token);
      const got = { at: await withTimeout(received, timeoutMs, "message delivery") };
      return `delivered in ${got.at - sentAt} ms`;
    } finally {
      stream.close();
    }
  });
}

export async function runAllProbes(client) {
  const results = [];
  results.push(await probeRoundTrip(client, 100 * 1024));
  results.push(await probeRoundTrip(client, 500 * 1024));
  results.push(await probeCompareAndSet(client));
  results.push(await probePubSub(client));
  return results;
}
