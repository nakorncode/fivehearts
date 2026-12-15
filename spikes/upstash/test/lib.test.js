import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createClient, parseEventData, runAllProbes, probeCompareAndSet, KEY_PREFIX } from "../lib.js";

// A minimal stand-in for Upstash's REST API: strings, one hash with a version, publish and an SSE subscribe.
function startFake({ token = "secret" } = {}) {
  const strings = new Map();
  const hashes = new Map();
  const subscribers = new Map();
  const server = http.createServer(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${token}`) {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (req.url.startsWith("/subscribe/")) {
      const channel = decodeURIComponent(req.url.slice("/subscribe/".length));
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.write(`data: subscribe,${channel},1\n\n`);
      if (!subscribers.has(channel)) subscribers.set(channel, new Set());
      subscribers.get(channel).add(res);
      req.on("close", () => subscribers.get(channel).delete(res));
      return;
    }
    const [name, ...args] = JSON.parse(Buffer.concat(chunks).toString());
    let result = null;
    switch (name) {
      case "SET": strings.set(args[0], args[1]); result = "OK"; break;
      case "GET": result = strings.get(args[0]) ?? null; break;
      case "DEL": result = Number(strings.delete(args[0])) + Number(hashes.delete(args[0])); break;
      case "HMGET": {
        const h = hashes.get(args[0]);
        result = [h?.v ?? null, h?.d ?? null];
        break;
      }
      case "EVAL": { // mirrors CAS_SCRIPT; each request runs to completion, as Redis does
        const [, , key, expected, data] = args;
        const h = hashes.get(key) ?? { v: "0", d: null };
        if (h.v === expected) {
          hashes.set(key, { v: String(Number(h.v) + 1), d: data });
          result = 1;
        } else {
          result = 0;
        }
        break;
      }
      case "PUBLISH": {
        const group = subscribers.get(args[0]) ?? new Set();
        for (const sub of group) sub.write(`data: message,${args[0]},${args[1]}\n\n`);
        result = group.size;
        break;
      }
      default:
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: `ERR unknown command ${name}` }));
        return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ result }));
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => {
          server.closeAllConnections();
          server.close();
        },
      });
    });
  });
}

test("parseEventData keeps commas inside the payload", () => {
  assert.deepEqual(parseEventData("message,chan,a,b,c"), { type: "message", channel: "chan", message: "a,b,c" });
  assert.deepEqual(parseEventData("subscribe,chan,1"), { type: "subscribe", channel: "chan", message: "1" });
  assert.equal(parseEventData("nonsense").type, "raw");
});

test("all probes pass against the fake server", async () => {
  const fake = await startFake();
  try {
    const results = await runAllProbes(createClient({ url: fake.url, token: "secret" }));
    for (const result of results) assert.equal(result.ok, true, `${result.name}: ${result.detail}`);
    assert.equal(results.length, 4);
  } finally {
    fake.close();
  }
});

test("a wrong token fails with the HTTP status", async () => {
  const fake = await startFake();
  try {
    const client = createClient({ url: `${fake.url}/`, token: "wrong" });
    await assert.rejects(client.get(`${KEY_PREFIX}x`), /HTTP 401/);
  } finally {
    fake.close();
  }
});

function streamFetch(chunks) {
  const encoder = new TextEncoder();
  return async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
          controller.close();
        },
      }),
      { status: 200, headers: { "content-type": "text/event-stream" } },
    );
}

test("the subscribe reader joins lines split across chunks, handles CRLF and resolves closed when the stream ends", async () => {
  const events = [];
  const fetchImpl = streamFetch(["data: subscribe,c,1\r\n\r\nda", "ta: message,c,a,", "b\n\n: comment\nevent: x\n", "data: message,c,tail"]);
  const stream = createClient({ url: "http://unused.invalid", token: "t", fetchImpl }).subscribe("c", (e) => events.push(e));
  await stream.ready;
  await stream.closed;
  assert.deepEqual(events, [
    { type: "subscribe", channel: "c", message: "1" },
    { type: "message", channel: "c", message: "a,b" },
  ]);
});

test("ready rejects when the stream ends before the acknowledgement, and when the server refuses", async () => {
  const ended = createClient({ url: "http://unused.invalid", token: "t", fetchImpl: streamFetch([]) }).subscribe("c", () => {});
  await assert.rejects(ended.ready, /ended before/);
  await ended.closed;
  const fake = await startFake();
  try {
    const refused = createClient({ url: fake.url, token: "wrong" }).subscribe("c", () => {});
    await assert.rejects(refused.ready, /HTTP 401/);
    await assert.rejects(refused.closed, /HTTP 401/);
  } finally {
    fake.close();
  }
});

test("closed resolves when the client closes a live stream", async () => {
  const fake = await startFake();
  try {
    const stream = createClient({ url: fake.url, token: "secret" }).subscribe("c", () => {});
    await stream.ready;
    stream.close();
    await stream.closed;
  } finally {
    fake.close();
  }
});

test("the compare-and-set probe fails when the store accepts a stale version", async () => {
  const client = createClient({ url: "http://unused.invalid", token: "t" });
  client.casWrite = async () => true; // a store with no version check lets both writers win
  client.del = async () => 0;
  const result = await probeCompareAndSet(client);
  assert.equal(result.ok, false);
  assert.match(result.detail, /exactly one winner/);
});
