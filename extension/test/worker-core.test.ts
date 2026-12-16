import { test } from "node:test";
import assert from "node:assert/strict";
import { CLOUD_KEY, handleRequest, isPageSender } from "../src/worker-core.ts";
import type { Reply, Request } from "../src/sync-protocol.ts";
import { DEFAULT_SETTINGS } from "../src/settings.ts";
import { emptyLibrary } from "../src/library.ts";
import { makePayload } from "../src/sync-rules.ts";

const URL_TEXT = "https://fresh-owl-12345.upstash.io";
const TOKEN = "AXyz-secret-token-0123456789";
const KEY = "fivehearts:v1:library";
const NOW = 1700000000000;

type Call = { url: string; method: string; authorization: string | null; args: unknown[] };

// A fake Upstash: answers each command with the result the test gives for its first word.
function fakeUpstash(answer: (args: unknown[]) => unknown) {
  const calls: Call[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const body = JSON.parse(String(init?.body)) as unknown[];
    const headers = new Headers(init?.headers);
    calls.push({
      url: String(input),
      method: String(init?.method),
      authorization: headers.get("Authorization"),
      args: body,
    });
    return new Response(JSON.stringify(answer(body)), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  return { fetchImpl, calls };
}

// A fetch that must not run: any call fails the test.
function noFetch() {
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (input) => {
    calls.push(String(input));
    throw new Error("fetch must not be called");
  };
  return { fetchImpl, calls };
}

function savedConfig(device?: string): Record<string, string> {
  return device === undefined ? { url: URL_TEXT, token: TOKEN } : { url: URL_TEXT, token: TOKEN, device };
}

function run(request: Request, saved: unknown, fetchImpl: typeof fetch): Promise<Reply> {
  return handleRequest(request, { load: async () => saved, fetchImpl, now: () => NOW });
}

const PAYLOAD = makePayload({ library: emptyLibrary(), settings: DEFAULT_SETTINGS });

test("CLOUD_KEY is the storage key of the saved config", () => {
  assert.equal(CLOUD_KEY, "fivehearts.cloud.v1");
});

test("with nothing saved every request but status is refused and fetch is never called", async () => {
  const spy = noFetch();
  const requests: Request[] = [
    { type: "version" },
    { type: "read" },
    { type: "write", expected: 0, data: PAYLOAD },
    { type: "write", expected: 0, data: "not a payload" },
  ];
  for (const request of requests) {
    assert.deepEqual(await run(request, null, spy.fetchImpl), { ok: false, error: "sync is not configured" });
  }
  assert.deepEqual(spy.calls, []);
});

test("status names the saved address when it is not on upstash.io, and the reply holds neither url nor token", async () => {
  const spy = noFetch();
  const badUrl = "https://fresh-owl-12345.example.com";
  const reply = await run({ type: "status" }, { url: badUrl, token: TOKEN }, spy.fetchImpl);
  assert.deepEqual(reply, {
    ok: true,
    configured: false,
    device: "this device",
    problem: "the saved address is not on upstash.io",
  });
  assert.equal(JSON.stringify(reply).includes(badUrl), false);
  assert.equal(JSON.stringify(reply).includes(TOKEN), false);
  assert.deepEqual(spy.calls, []);
});

test("status names the missing token when the address is on upstash.io but no token is saved", async () => {
  const spy = noFetch();
  const reply = await run({ type: "status" }, { url: URL_TEXT, token: "" }, spy.fetchImpl);
  assert.deepEqual(reply, { ok: true, configured: false, device: "this device", problem: "no token is saved" });
  assert.equal(JSON.stringify(reply).includes(URL_TEXT), false);
  assert.deepEqual(spy.calls, []);
});

test("status names the address first when both the address is wrong and no token is saved", async () => {
  const spy = noFetch();
  const reply = await run({ type: "status" }, { url: "https://fresh-owl-12345.example.com", token: "" }, spy.fetchImpl);
  assert.deepEqual(reply, {
    ok: true,
    configured: false,
    device: "this device",
    problem: "the saved address is not on upstash.io",
  });
  assert.deepEqual(spy.calls, []);
});

test("status gives no problem when nothing usable is saved, so the reply has no problem field", async () => {
  const spy = noFetch();
  for (const saved of [{ url: "", token: "" }, { url: "", token: TOKEN }]) {
    const reply = await run({ type: "status" }, saved, spy.fetchImpl);
    assert.deepEqual(reply, { ok: true, configured: false, device: "this device" });
    assert.equal("problem" in reply, false);
  }
  assert.deepEqual(spy.calls, []);
});

test("a saved config without a token counts as not configured", async () => {
  const spy = noFetch();
  assert.deepEqual(await run({ type: "read" }, { url: URL_TEXT, token: "" }, spy.fetchImpl), {
    ok: false,
    error: "sync is not configured",
  });
  assert.deepEqual(spy.calls, []);
});

test("status reports not configured and the default device name when nothing is saved", async () => {
  const spy = noFetch();
  assert.deepEqual(await run({ type: "status" }, null, spy.fetchImpl), {
    ok: true,
    configured: false,
    device: "this device",
  });
  assert.deepEqual(spy.calls, []);
});

test("status reports configured and the saved device name", async () => {
  const spy = noFetch();
  assert.deepEqual(await run({ type: "status" }, savedConfig("phone"), spy.fetchImpl), {
    ok: true,
    configured: true,
    device: "phone",
  });
  assert.deepEqual(await run({ type: "status" }, savedConfig(), spy.fetchImpl), {
    ok: true,
    configured: true,
    device: "this device",
  });
  assert.deepEqual(spy.calls, []);
});

test("version sends HGET of the version field with the token", async () => {
  const upstash = fakeUpstash(() => ({ result: "4" }));
  assert.deepEqual(await run({ type: "version" }, savedConfig("phone"), upstash.fetchImpl), { ok: true, version: 4 });
  assert.equal(upstash.calls.length, 1);
  assert.deepEqual(upstash.calls[0]!.args, ["HGET", KEY, "v"]);
  assert.equal(upstash.calls[0]!.method, "POST");
  assert.equal(upstash.calls[0]!.authorization, `Bearer ${TOKEN}`);
});

test("read sends HMGET of the version, data, time and device fields", async () => {
  const upstash = fakeUpstash(() => ({ result: ["5", "{\"format\":1}", "1699999000000", "laptop"] }));
  assert.deepEqual(await run({ type: "read" }, savedConfig("phone"), upstash.fetchImpl), {
    ok: true,
    version: 5,
    data: "{\"format\":1}",
    time: 1699999000000,
    by: "laptop",
  });
  assert.deepEqual(upstash.calls[0]!.args, ["HMGET", KEY, "v", "d", "t", "by"]);
});

test("read of an empty cloud answers version 0 with no data", async () => {
  const upstash = fakeUpstash(() => ({ result: [null, null, null, null] }));
  assert.deepEqual(await run({ type: "read" }, savedConfig(), upstash.fetchImpl), {
    ok: true,
    version: 0,
    data: null,
    time: null,
    by: null,
  });
});

test("write sends EVAL with the expected version, the payload, the device and the time", async () => {
  const upstash = fakeUpstash(() => ({ result: 1 }));
  assert.deepEqual(await run({ type: "write", expected: 3, data: PAYLOAD }, savedConfig("phone"), upstash.fetchImpl), {
    ok: true,
    written: true,
  });
  const args = upstash.calls[0]!.args;
  assert.equal(args[0], "EVAL");
  assert.equal(args[2], "1");
  assert.equal(args[3], KEY);
  assert.deepEqual(args.slice(4), ["3", PAYLOAD, "phone", String(NOW)]);
});

test("write answers written false when the expected version is stale", async () => {
  const upstash = fakeUpstash(() => ({ result: 0 }));
  assert.deepEqual(await run({ type: "write", expected: 3, data: PAYLOAD }, savedConfig(), upstash.fetchImpl), {
    ok: true,
    written: false,
  });
  assert.equal(upstash.calls[0]!.args[0], "EVAL");
});

test("write uses the default device name when none is saved", async () => {
  const upstash = fakeUpstash(() => ({ result: 1 }));
  await run({ type: "write", expected: 0, data: PAYLOAD }, savedConfig(), upstash.fetchImpl);
  assert.equal(upstash.calls[0]!.args[6], "this device");
});

test("write of something that is not a fivehearts payload is refused with no request", async () => {
  const spy = noFetch();
  assert.deepEqual(await run({ type: "write", expected: 0, data: "not json" }, savedConfig(), spy.fetchImpl), {
    ok: false,
    error: "not a fivehearts payload",
  });
  assert.deepEqual(spy.calls, []);
});

test("an Upstash error becomes an ok false reply", async () => {
  const upstash = fakeUpstash(() => ({ error: "WRONGTYPE wrong kind of value" }));
  const reply = await run({ type: "version" }, savedConfig(), upstash.fetchImpl);
  assert.deepEqual(reply, { ok: false, error: "HGET failed: HTTP 200 WRONGTYPE wrong kind of value" });
});

test("a network failure becomes an ok false reply that does not show the token or the url", async () => {
  const fetchImpl: typeof fetch = async () => {
    throw new Error(`could not reach ${URL_TEXT} with ${TOKEN}`);
  };
  const reply = await run({ type: "read" }, savedConfig(), fetchImpl);
  assert.equal(reply.ok, false);
  assert.equal(JSON.stringify(reply).includes(TOKEN), false);
  assert.equal(JSON.stringify(reply).includes(URL_TEXT), false);
});

test("no reply holds the token or the url, in any case", async () => {
  const upstash = fakeUpstash((args) => {
    if (args[0] === "EVAL") {
      return { result: 1 };
    }
    if (args[0] === "HMGET") {
      return { result: ["2", PAYLOAD, "1699999000000", "laptop"] };
    }
    return { result: "2" };
  });
  const failing = fakeUpstash(() => ({ error: `bad token ${TOKEN} at ${URL_TEXT}` }));
  const replies: Reply[] = [
    await run({ type: "status" }, savedConfig("phone"), upstash.fetchImpl),
    await run({ type: "version" }, savedConfig("phone"), upstash.fetchImpl),
    await run({ type: "read" }, savedConfig("phone"), upstash.fetchImpl),
    await run({ type: "write", expected: 2, data: PAYLOAD }, savedConfig("phone"), upstash.fetchImpl),
    await run({ type: "version" }, savedConfig("phone"), failing.fetchImpl),
    await run({ type: "read" }, null, noFetch().fetchImpl),
  ];
  for (const reply of replies) {
    const text = JSON.stringify(reply);
    assert.equal(text.includes(TOKEN), false, text);
    assert.equal(text.includes(URL_TEXT), false, text);
    assert.equal(text.includes("upstash.io"), false, text);
  }
});

const EXT_ID = "abcdefghijklmnopabcdefghijklmnop";
const PAGE_URL = "https://music.youtube.com/watch?v=x";

test("isPageSender accepts only this extension's top frame on YouTube Music", () => {
  const good = { id: EXT_ID, frameId: 0, url: PAGE_URL, tab: { url: PAGE_URL } };
  assert.equal(isPageSender(good, EXT_ID), true);
  assert.equal(isPageSender({ ...good, id: "other" }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, id: undefined }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, frameId: 3 }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, frameId: undefined }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, url: "https://evil.example/" }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, url: "https://music.youtube.com.evil.example/" }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, url: undefined }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, tab: undefined }, EXT_ID), false);
  assert.equal(isPageSender({ ...good, tab: { url: "https://www.youtube.com/" } }, EXT_ID), false);
});

test("isPageSender refuses an iframe of another site inside a YouTube Music tab", () => {
  assert.equal(
    isPageSender({ id: EXT_ID, frameId: 7, url: "https://evil.example/", tab: { url: PAGE_URL } }, EXT_ID),
    false,
  );
});
