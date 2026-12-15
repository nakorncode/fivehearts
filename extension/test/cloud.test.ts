import { test } from "node:test";
import assert from "node:assert/strict";
import { cloudFrom, isUpstashUrl } from "../src/cloud.ts";

const URL_ = "https://example-db.upstash.io";
const TOKEN = "secret-token-123";
const KEY = "fivehearts:v1:library";

type Sent = { url: string; init: RequestInit };

// A fake fetch that records each call and answers with reply(command array).
function fakeFetch(reply: (command: unknown[]) => Response) {
  const calls: Sent[] = [];
  const fn = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    calls.push({ url: String(input), init: init ?? {} });
    return reply(JSON.parse(String(init?.body)) as unknown[]);
  };
  return { fn: fn as typeof fetch, calls };
}

function resultReply(result: unknown): Response {
  return new Response(JSON.stringify({ result }), { status: 200 });
}

function headerOf(sent: Sent, name: string): string | undefined {
  return (sent.init.headers as Record<string, string>)[name];
}

test("cloudFrom returns null when the url is missing", () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.equal(cloudFrom({ token: TOKEN }, spy.fn), null);
  assert.equal(spy.calls.length, 0);
});

test("cloudFrom returns null when the token is missing", () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.equal(cloudFrom({ url: URL_ }, spy.fn), null);
  assert.equal(spy.calls.length, 0);
});

test("cloudFrom returns null for an http url", () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.equal(cloudFrom({ url: "http://example-db.upstash.io", token: TOKEN }, spy.fn), null);
  assert.equal(spy.calls.length, 0);
});

test("cloudFrom returns null for a token that is only spaces", () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.equal(cloudFrom({ url: URL_, token: "   " }, spy.fn), null);
  assert.equal(spy.calls.length, 0);
});

test("cloudFrom returns a client for an https url and a token", () => {
  assert.notEqual(cloudFrom({ url: URL_, token: TOKEN }, fakeFetch(() => resultReply(null)).fn), null);
});

test("read maps the result array to the typed state", async () => {
  const spy = fakeFetch(() => resultReply(["3", "{\"ratings\":{}}", "1765800000000", "Desk"]));
  const state = await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.read();
  assert.deepEqual(state, { version: 3, data: "{\"ratings\":{}}", time: 1765800000000, by: "Desk" });
});

test("read maps an empty cloud to version 0 and nulls", async () => {
  const spy = fakeFetch(() => resultReply([null, null, null, null]));
  const state = await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.read();
  assert.deepEqual(state, { version: 0, data: null, time: null, by: null });
});

test("read sends one HMGET of the library key", async () => {
  const spy = fakeFetch(() => resultReply([null, null, null, null]));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.read();
  assert.equal(spy.calls.length, 1);
  assert.deepEqual(JSON.parse(String(spy.calls[0]!.init.body)), ["HMGET", KEY, "v", "d", "t", "by"]);
});

test("requests carry the bearer token", async () => {
  const spy = fakeFetch(() => resultReply(null));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion();
  assert.equal(headerOf(spy.calls[0]!, "Authorization"), `Bearer ${TOKEN}`);
});

test("requests carry the JSON content type", async () => {
  const spy = fakeFetch(() => resultReply(null));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion();
  assert.equal(headerOf(spy.calls[0]!, "Content-Type"), "application/json");
});

test("requests carry an abort signal for the timeout", async () => {
  const spy = fakeFetch(() => resultReply(null));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion();
  assert.ok(spy.calls[0]!.init.signal instanceof AbortSignal);
});

test("readVersion returns the stored version as a number", async () => {
  const spy = fakeFetch(() => resultReply("7"));
  assert.equal(await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion(), 7);
});

test("readVersion returns 0 when the version is missing", async () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.equal(await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion(), 0);
});

test("write returns true when the script returns 1", async () => {
  const spy = fakeFetch(() => resultReply(1));
  assert.equal(await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(2, "DATA", "Desk", 1765800000000), true);
});

test("write returns false when the script returns 0", async () => {
  const spy = fakeFetch(() => resultReply(0));
  assert.equal(await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(2, "DATA", "Desk", 1765800000000), false);
});

test("write sends the EVAL command name", async () => {
  const spy = fakeFetch(() => resultReply(1));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(2, "DATA", "Desk", 1765800000000);
  assert.equal((JSON.parse(String(spy.calls[0]!.init.body)) as unknown[])[0], "EVAL");
});

test("write sends the key, expected version, data, device and time", async () => {
  const spy = fakeFetch(() => resultReply(1));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(2, "DATA", "Desk", 1765800000000);
  const args = JSON.parse(String(spy.calls[0]!.init.body)) as unknown[];
  assert.deepEqual(args.slice(2), ["1", KEY, "2", "DATA", "Desk", "1765800000000"]);
});

test("a write sends one command per call", async () => {
  const spy = fakeFetch(() => resultReply(1));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(0, "DATA", "Desk", 1);
  assert.equal(spy.calls.length, 1);
});

test("an error response throws without the token or the url", async () => {
  const spy = fakeFetch(() => new Response(JSON.stringify({ error: "WRONGTYPE bad key" }), { status: 200 }));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.read(), (error: Error) => {
    assert.equal(error.message, "HMGET failed: HTTP 200 WRONGTYPE bad key");
    assert.ok(!error.message.includes(TOKEN));
    assert.ok(!error.message.includes(URL_));
    return true;
  });
});

test("an error text that repeats the token is redacted", async () => {
  const spy = fakeFetch(() => new Response(JSON.stringify({ error: `denied for ${TOKEN}` }), { status: 401 }));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion(), (error: Error) => {
    assert.equal(error.message, "HGET failed: HTTP 401 denied for [redacted]");
    return true;
  });
});

test("a non-OK status with an unreadable body throws with the status", async () => {
  const spy = fakeFetch(() => new Response("<html>gateway</html>", { status: 503 }));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion(), (error: Error) => {
    assert.equal(error.message, "HGET failed: HTTP 503 unreadable response");
    assert.ok(!error.message.includes(TOKEN));
    return true;
  });
});

test("a non-OK status with an error field throws with that error", async () => {
  const spy = fakeFetch(() => new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.write(0, "D", "Desk", 1), (error: Error) => {
    assert.equal(error.message, "EVAL failed: HTTP 429 rate limited");
    return true;
  });
});

test("a trailing slash in the url is stripped before the request", async () => {
  const spy = fakeFetch(() => resultReply(null));
  await cloudFrom({ url: `${URL_}///`, token: TOKEN }, spy.fn)!.readVersion();
  assert.equal(spy.calls[0]!.url, URL_);
});

test("a network error that names the url is redacted", async () => {
  const fn = (async () => {
    throw new TypeError(`fetch failed for ${URL_}/ with ${TOKEN} at example-db.upstash.io`);
  }) as typeof fetch;
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, fn)!.readVersion(), (error: Error) => {
    assert.ok(!error.message.includes(TOKEN));
    assert.ok(!error.message.includes("upstash.io"));
    assert.ok(error.message.startsWith("HGET failed: "));
    return true;
  });
});

test("a version that is not a whole number throws instead of returning NaN", async () => {
  const spy = fakeFetch(() => resultReply("abc"));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion(), /unexpected version/);
  const spy2 = fakeFetch(() => resultReply(["-1", null, null, null]));
  await assert.rejects(cloudFrom({ url: URL_, token: TOKEN }, spy2.fn)!.read(), /unexpected version/);
});

test("read gives a null time when the stored time is not a number", async () => {
  const spy = fakeFetch(() => resultReply(["1", "D", "soon", "Desk"]));
  assert.equal((await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.read()).time, null);
});

test("requests do not follow a redirect", async () => {
  const spy = fakeFetch(() => resultReply(null));
  await cloudFrom({ url: URL_, token: TOKEN }, spy.fn)!.readVersion();
  assert.equal(spy.calls[0]!.init.redirect, "error");
});

test("the url is trimmed and an unparseable url gives no client", () => {
  const spy = fakeFetch(() => resultReply(null));
  assert.notEqual(cloudFrom({ url: ` ${URL_} `, token: TOKEN }, spy.fn), null);
  assert.equal(cloudFrom({ url: "https://", token: TOKEN }, spy.fn), null);
});

const REFUSED_URLS = [
  "https://evil-upstash.io",
  "https://upstash.io.evil.example",
  "https://x.upstash.io.evil.example",
  "https://evil.example/x.upstash.io",
  "https://evil.example?h=x.upstash.io",
  "https://x.upstash.io@evil.example",
  "https://user:pw@x.upstash.io",
  "https://user@x.upstash.io",
  "https://x.upstash.io.",
  "https://notupstash.io",
  "http://x.upstash.io",
  "ftp://x.upstash.io",
  "https://localhost",
];

test("cloudFrom refuses every look-alike or unsafe url and sends nothing", async () => {
  for (const url of REFUSED_URLS) {
    const spy = fakeFetch(() => resultReply(null));
    assert.equal(cloudFrom({ url, token: TOKEN }, spy.fn), null, url);
    assert.equal(spy.calls.length, 0, url);
    assert.equal(isUpstashUrl(url), false, url);
  }
});

test("cloudFrom accepts upstash.io, its subdomains and a port", () => {
  for (const url of ["https://upstash.io", "https://a.b.upstash.io", "HTTPS://A.UPSTASH.IO", "https://fake-db.upstash.io:8443"]) {
    assert.notEqual(cloudFrom({ url, token: TOKEN }, fakeFetch(() => resultReply(null)).fn), null, url);
  }
});
