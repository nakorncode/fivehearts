import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { CLOSE_EVENT, PAGE_SOURCE, RELAY_SOURCE, createBridge, installRelay, parseRequest, type Request } from "../src/sync-protocol.ts";

const ORIGIN = "https://music.youtube.com";
const MAX_DATA = 5_000_000;

test("parseRequest accepts each valid request and returns it", () => {
  assert.deepEqual(parseRequest({ type: "status" }), { type: "status" });
  assert.deepEqual(parseRequest({ type: "version" }), { type: "version" });
  assert.deepEqual(parseRequest({ type: "read" }), { type: "read" });
  assert.deepEqual(parseRequest({ type: "write", expected: 0, data: "{}" }), { type: "write", expected: 0, data: "{}" });
  assert.deepEqual(parseRequest({ type: "write", expected: 12, data: "" }), { type: "write", expected: 12, data: "" });
});

test("parseRequest accepts a write of exactly the largest data size", () => {
  const data = "x".repeat(MAX_DATA);
  assert.deepEqual(parseRequest({ type: "write", expected: 1, data }), { type: "write", expected: 1, data });
});

test("parseRequest rejects junk values and unknown types", () => {
  for (const junk of [null, undefined, "status", 7, [], ["status"], {}, { type: "delete" }, { type: 1 }]) {
    assert.equal(parseRequest(junk), null, JSON.stringify(junk));
  }
});

test("parseRequest rejects extra keys on every type", () => {
  assert.equal(parseRequest({ type: "status", extra: 1 }), null);
  assert.equal(parseRequest({ type: "version", token: "x" }), null);
  assert.equal(parseRequest({ type: "read", url: "x" }), null);
  assert.equal(parseRequest({ type: "write", expected: 1, data: "", extra: true }), null);
});

test("parseRequest rejects a write with a bad expected version", () => {
  assert.equal(parseRequest({ type: "write", expected: -1, data: "" }), null);
  assert.equal(parseRequest({ type: "write", expected: 1.5, data: "" }), null);
  assert.equal(parseRequest({ type: "write", expected: NaN, data: "" }), null);
  assert.equal(parseRequest({ type: "write", expected: Infinity, data: "" }), null);
  assert.equal(parseRequest({ type: "write", expected: "1", data: "" }), null);
  assert.equal(parseRequest({ type: "write", data: "" }), null);
});

test("parseRequest rejects a write with bad or oversized data", () => {
  assert.equal(parseRequest({ type: "write", expected: 1, data: 5 }), null);
  assert.equal(parseRequest({ type: "write", expected: 1 }), null);
  assert.equal(parseRequest({ type: "write", expected: 1, data: "x".repeat(MAX_DATA + 1) }), null);
});

// A window whose postMessage is replaced by a fake relay; events are delivered with the source the test chooses.
function setup(respond: (message: { source: string; id: string; request: Request }) => void = () => {}) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: `${ORIGIN}/` });
  const win = dom.window as unknown as Window;
  const sent: Array<{ message: { source: string; id: string; request: Request }; origin: string }> = [];
  Object.assign(win, {
    postMessage(message: { source: string; id: string; request: Request }, origin: string) {
      sent.push({ message, origin });
      respond(message);
    },
  });
  function deliver(data: unknown, source: unknown): void {
    const event = new dom.window.Event("message");
    Object.defineProperty(event, "data", { value: data });
    Object.defineProperty(event, "source", { value: source });
    win.dispatchEvent(event);
  }
  return { win, sent, deliver };
}

test("createBridge posts the request to the page origin and resolves with the relay reply", async () => {
  const env = setup(({ id }) => env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 7 } }, env.win));
  const bridge = createBridge(env.win);
  const reply = await bridge.request({ type: "version" });
  assert.deepEqual(reply, { ok: true, version: 7 });
  assert.equal(env.sent.length, 1);
  assert.equal(env.sent[0]!.origin, ORIGIN);
  assert.equal(env.sent[0]!.message.source, PAGE_SOURCE);
  assert.deepEqual(env.sent[0]!.message.request, { type: "version" });
});

test("createBridge gives each request its own id", async () => {
  const env = setup(({ id }) => env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 1 } }, env.win));
  const bridge = createBridge(env.win);
  await bridge.request({ type: "version" });
  await bridge.request({ type: "version" });
  assert.notEqual(env.sent[0]!.message.id, env.sent[1]!.message.id);
});

test("createBridge ignores a reply with a wrong id, a wrong source or another window", async () => {
  const env = setup(({ id }) => {
    env.deliver({ source: RELAY_SOURCE, id: "other", reply: { ok: true, version: 99 } }, env.win);
    env.deliver({ source: PAGE_SOURCE, id, reply: { ok: true, version: 98 } }, env.win);
    env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 97 } }, null);
    env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 3 } }, env.win);
  });
  const bridge = createBridge(env.win);
  assert.deepEqual(await bridge.request({ type: "version" }), { ok: true, version: 3 });
});

test("createBridge answers after its timeout when the relay never replies", async () => {
  const env = setup();
  const bridge = createBridge(env.win, { timeoutMs: 5 });
  assert.deepEqual(await bridge.request({ type: "read" }), { ok: false, error: "no answer from the extension" });
});

test("createBridge removes its listener once the request is done", async () => {
  const env = setup(({ id }) => env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 2 } }, env.win));
  const add = mock.method(env.win, "addEventListener");
  const remove = mock.method(env.win, "removeEventListener");
  const bridge = createBridge(env.win);
  await bridge.request({ type: "version" });
  assert.equal(add.mock.callCount(), 1);
  assert.equal(remove.mock.callCount(), 1);
  assert.equal(remove.mock.calls[0]!.arguments[1], add.mock.calls[0]!.arguments[1]);
});

test("createBridge removes its listener after a timeout too", async () => {
  const env = setup();
  const remove = mock.method(env.win, "removeEventListener");
  const bridge = createBridge(env.win, { timeoutMs: 5 });
  await bridge.request({ type: "status" });
  assert.equal(remove.mock.callCount(), 1);
});

test("createBridge gives two bridges in one window different ids", async () => {
  const env = setup(({ id }) => env.deliver({ source: RELAY_SOURCE, id, reply: { ok: true, version: 1 } }, env.win));
  await createBridge(env.win).request({ type: "version" });
  await createBridge(env.win).request({ type: "version" });
  assert.notEqual(env.sent[0]!.message.id, env.sent[1]!.message.id);
});

test("createBridge turns a malformed reply into a failed reply", async () => {
  const env = setup(({ id }) => env.deliver({ source: RELAY_SOURCE, id, reply: "oops" }, env.win));
  const reply = await createBridge(env.win).request({ type: "version" });
  assert.equal(reply.ok, false);
});

// A window that records what the relay posts, with events delivered from the source the test chooses.
function relayEnv(send: (request: Request) => Promise<unknown>) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: `${ORIGIN}/` });
  const win = dom.window as unknown as Window;
  const posted: Array<{ message: any; origin: string }> = [];
  Object.assign(win, {
    postMessage(message: unknown, origin: string) {
      posted.push({ message, origin });
    },
  });
  installRelay(win, send);
  function deliver(data: unknown, source: unknown): void {
    const event = new dom.window.Event("message");
    Object.defineProperty(event, "data", { value: data });
    Object.defineProperty(event, "source", { value: source });
    win.dispatchEvent(event);
  }
  return { win, posted, deliver };
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

test("installRelay forwards a valid request and posts the reply with the same id to the page origin", async () => {
  const seen: Request[] = [];
  const env = relayEnv(async (request) => {
    seen.push(request);
    return { ok: true, version: 4 };
  });
  env.deliver({ source: PAGE_SOURCE, id: "a1", request: { type: "version" } }, env.win);
  await tick();
  assert.deepEqual(seen, [{ type: "version" }]);
  assert.equal(env.posted.length, 1);
  assert.equal(env.posted[0]!.origin, ORIGIN);
  assert.deepEqual(env.posted[0]!.message, { source: RELAY_SOURCE, id: "a1", reply: { ok: true, version: 4 } });
});

test("installRelay ignores other windows, other sources, bad ids and bad requests", async () => {
  const seen: Request[] = [];
  const env = relayEnv(async (request) => {
    seen.push(request);
    return { ok: true, version: 1 };
  });
  env.deliver({ source: PAGE_SOURCE, id: "a", request: { type: "read" } }, null);
  env.deliver({ source: "other", id: "a", request: { type: "read" } }, env.win);
  env.deliver({ source: PAGE_SOURCE, id: 5, request: { type: "read" } }, env.win);
  env.deliver({ source: PAGE_SOURCE, id: "a", request: { type: "read", token: "x" } }, env.win);
  env.deliver({ source: PAGE_SOURCE, id: "a", request: { type: "delete" } }, env.win);
  env.deliver("text", env.win);
  env.deliver(null, env.win);
  await tick();
  assert.deepEqual(seen, []);
  assert.deepEqual(env.posted, []);
});

test("installRelay answers extension unavailable when sending fails or returns nothing", async () => {
  const failing = relayEnv(async () => {
    throw new Error("Could not establish connection");
  });
  failing.deliver({ source: PAGE_SOURCE, id: "x", request: { type: "status" } }, failing.win);
  const silent = relayEnv(async () => undefined);
  silent.deliver({ source: PAGE_SOURCE, id: "y", request: { type: "status" } }, silent.win);
  const throwing = relayEnv(() => {
    throw new Error("sync throw");
  });
  throwing.deliver({ source: PAGE_SOURCE, id: "z", request: { type: "status" } }, throwing.win);
  await tick();
  for (const [env, id] of [[failing, "x"], [silent, "y"], [throwing, "z"]] as const) {
    assert.deepEqual(env.posted[0]!.message, { source: RELAY_SOURCE, id, reply: { ok: false, error: "extension unavailable" } });
  }
});

test("sendOnClose reaches the relay's send synchronously, before it returns, and posts nothing back", () => {
  const seen: Request[] = [];
  const env = relayEnv(async (request) => {
    seen.push(request);
    return { ok: true, written: true };
  });
  createBridge(env.win).sendOnClose({ type: "write", expected: 3, data: "{}" });
  assert.deepEqual(seen, [{ type: "write", expected: 3, data: "{}" }]);
  assert.deepEqual(env.posted, []);
});

test("sendOnClose ignores a send that fails or throws, and does not reject", async () => {
  const failing = relayEnv(async () => {
    throw new Error("Could not establish connection");
  });
  createBridge(failing.win).sendOnClose({ type: "write", expected: 0, data: "" });
  const throwing = relayEnv(() => {
    throw new Error("sync throw");
  });
  createBridge(throwing.win).sendOnClose({ type: "write", expected: 0, data: "" });
  await tick();
  assert.deepEqual(failing.posted, []);
  assert.deepEqual(throwing.posted, []);
});

test("the close listener sends only a valid write given as a string, and ignores everything else", async () => {
  const seen: Request[] = [];
  const env = relayEnv(async (request) => {
    seen.push(request);
    return { ok: true, version: 1 };
  });
  const fire = (detail: unknown): void => {
    const EventOfWindow = (env.win as Window & typeof globalThis).CustomEvent;
    env.win.dispatchEvent(new EventOfWindow(CLOSE_EVENT, { detail }));
  };
  fire({ type: "write", expected: 1, data: "{}" });
  fire(42);
  fire(null);
  fire("{not json");
  fire(JSON.stringify({ type: "read" }));
  fire(JSON.stringify({ type: "status" }));
  fire(JSON.stringify({ type: "write", expected: 1, data: "{}", extra: true }));
  fire(JSON.stringify({ type: "write", expected: -1, data: "{}" }));
  fire(JSON.stringify({ type: "write", expected: 1, data: 5 }));
  assert.deepEqual(seen, []);
  fire(JSON.stringify({ type: "write", expected: 2, data: "{}" }));
  assert.deepEqual(seen, [{ type: "write", expected: 2, data: "{}" }]);
  await tick();
  assert.deepEqual(env.posted, []);
});
