import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { mountOptions, type OptionsStorage } from "../src/options.ts";
import { CLOUD_KEY } from "../src/worker-core.ts";

const URL_TEXT = "https://fresh-owl-12345.upstash.io";
const TOKEN = "AXyz-secret-token-0123456789";
const NEW_TOKEN = "BQrs-second-token-9876543210";

// Lets the click handlers and their promises finish.
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data = new Map<string, unknown>(Object.entries(initial));
  const storage: OptionsStorage = {
    async get(key) {
      return data.has(key) ? { [key]: data.get(key) } : {};
    },
    async set(items) {
      for (const [key, value] of Object.entries(items)) {
        data.set(key, value);
      }
    },
    async remove(key) {
      data.delete(key);
    },
  };
  return { storage, data };
}

// A fake Upstash that answers every command with the given result, and records the calls it got.
function fakeUpstash(answer: () => unknown) {
  const calls: Array<{ authorization: string | null }> = [];
  const fetchImpl: typeof fetch = async (_input, init) => {
    calls.push({ authorization: new Headers(init?.headers).get("Authorization") });
    return new Response(JSON.stringify(answer()), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  return { fetchImpl, calls };
}

async function mount(initial: Record<string, unknown> = {}, fetchImpl?: typeof fetch) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://localhost/options.html" });
  const doc = dom.window.document;
  const memory = memoryStorage(initial);
  await mountOptions(doc, memory.storage, fetchImpl);
  return { doc, data: memory.data };
}

function field(doc: Document, id: string): HTMLInputElement {
  const node = doc.getElementById(id);
  assert.ok(node instanceof doc.defaultView!.HTMLInputElement, `${id} is an input`);
  return node;
}

function button(doc: Document, label: string): HTMLButtonElement {
  const found = [...doc.querySelectorAll("button")].find((node) => node.textContent === label);
  assert.ok(found, `button ${label}`);
  return found;
}

function statusText(doc: Document): string {
  return doc.querySelector("[role=status]")?.textContent ?? "";
}

test("an empty page shows no saved settings and says sync is off", async () => {
  const { doc } = await mount();
  assert.equal(field(doc, "cloud-url").value, "");
  assert.equal(field(doc, "cloud-token").type, "password");
  assert.equal(field(doc, "cloud-token").placeholder, "");
  assert.equal(field(doc, "cloud-device").value, "");
  assert.equal(statusText(doc), "sync is off: enter the REST URL and the token");
});

test("Save writes the url, token and device under the cloud key", async () => {
  const { doc, data } = await mount();
  field(doc, "cloud-url").value = URL_TEXT;
  field(doc, "cloud-token").value = TOKEN;
  field(doc, "cloud-device").value = "laptop";
  button(doc, "Save").click();
  await settle();
  assert.deepEqual(data.get(CLOUD_KEY), { url: URL_TEXT, token: TOKEN, device: "laptop" });
  assert.equal(statusText(doc), "saved");
  assert.equal(field(doc, "cloud-token").value, "");
  assert.equal(field(doc, "cloud-token").placeholder, "saved");
});

test("Save with an empty device name makes one short random name and keeps it", async () => {
  const { doc, data } = await mount();
  field(doc, "cloud-url").value = URL_TEXT;
  field(doc, "cloud-token").value = TOKEN;
  button(doc, "Save").click();
  await settle();
  const first = (data.get(CLOUD_KEY) as { device: string }).device;
  assert.match(first, /^device-[0-9a-z]{4}$/);

  button(doc, "Save").click();
  await settle();
  assert.equal((data.get(CLOUD_KEY) as { device: string }).device, first);
});

test("Save with an empty token keeps the saved token", async () => {
  const { doc, data } = await mount({ [CLOUD_KEY]: { url: URL_TEXT, token: TOKEN, device: "laptop" } });
  assert.equal(field(doc, "cloud-token").placeholder, "saved");
  field(doc, "cloud-device").value = "desk";
  button(doc, "Save").click();
  await settle();
  assert.deepEqual(data.get(CLOUD_KEY), { url: URL_TEXT, token: TOKEN, device: "desk" });

  field(doc, "cloud-token").value = NEW_TOKEN;
  button(doc, "Save").click();
  await settle();
  assert.equal((data.get(CLOUD_KEY) as { token: string }).token, NEW_TOKEN);
});

test("Test connection shows the version when the database answers", async () => {
  const upstash = fakeUpstash(() => ({ result: "6" }));
  const { doc } = await mount({}, upstash.fetchImpl);
  field(doc, "cloud-url").value = URL_TEXT;
  field(doc, "cloud-token").value = TOKEN;
  button(doc, "Test connection").click();
  await settle();
  assert.equal(statusText(doc), "connected, version 6");
  assert.equal(upstash.calls.length, 1);
  assert.equal(upstash.calls[0]!.authorization, `Bearer ${TOKEN}`);
});

test("Test connection uses the saved token when the token field is empty", async () => {
  const upstash = fakeUpstash(() => ({ result: "1" }));
  const { doc } = await mount({ [CLOUD_KEY]: { url: URL_TEXT, token: TOKEN, device: "laptop" } }, upstash.fetchImpl);
  button(doc, "Test connection").click();
  await settle();
  assert.equal(statusText(doc), "connected, version 1");
  assert.equal(upstash.calls[0]!.authorization, `Bearer ${TOKEN}`);
});

test("Test connection shows the error when the database fails", async () => {
  const upstash = fakeUpstash(() => ({ error: "NOAUTH Authentication required." }));
  const { doc } = await mount({}, upstash.fetchImpl);
  field(doc, "cloud-url").value = URL_TEXT;
  field(doc, "cloud-token").value = TOKEN;
  button(doc, "Test connection").click();
  await settle();
  assert.equal(statusText(doc), "HGET failed: HTTP 200 NOAUTH Authentication required.");
});

test("Test connection without a url or token sends nothing", async () => {
  const upstash = fakeUpstash(() => ({ result: "1" }));
  const { doc } = await mount({}, upstash.fetchImpl);
  button(doc, "Test connection").click();
  await settle();
  assert.equal(statusText(doc), "enter the REST URL and the token first");
  assert.equal(upstash.calls.length, 0);
});

test("Remove deletes the saved settings and clears the fields", async () => {
  const { doc, data } = await mount({ [CLOUD_KEY]: { url: URL_TEXT, token: TOKEN, device: "laptop" } });
  assert.equal(field(doc, "cloud-url").value, URL_TEXT);
  button(doc, "Remove").click();
  await settle();
  assert.equal(data.has(CLOUD_KEY), false);
  assert.equal(field(doc, "cloud-url").value, "");
  assert.equal(field(doc, "cloud-device").value, "");
  assert.equal(field(doc, "cloud-token").placeholder, "");
  assert.equal(statusText(doc), "removed");
});

test("the token value is never put in any text of the page", async () => {
  const upstash = fakeUpstash(() => ({ result: "2" }));
  const { doc } = await mount({ [CLOUD_KEY]: { url: URL_TEXT, token: TOKEN, device: "laptop" } }, upstash.fetchImpl);
  assert.equal(doc.body.textContent?.includes(TOKEN), false);
  button(doc, "Test connection").click();
  await settle();
  assert.equal(doc.body.textContent?.includes(TOKEN), false);
  button(doc, "Save").click();
  await settle();
  assert.equal(doc.body.textContent?.includes(TOKEN), false);
  field(doc, "cloud-token").value = NEW_TOKEN;
  button(doc, "Save").click();
  await settle();
  assert.equal(doc.body.textContent?.includes(NEW_TOKEN), false);
  assert.equal(doc.body.textContent?.includes(TOKEN), false);
});

test("Save and Test connection refuse a url that is not on upstash.io and send nothing", async () => {
  for (const bad of ["https://evil-upstash.io", "http://x.upstash.io", "https://user:pw@x.upstash.io"]) {
    const upstash = fakeUpstash(() => ({ result: "1" }));
    const { doc, data } = await mount({}, upstash.fetchImpl);
    field(doc, "cloud-url").value = bad;
    field(doc, "cloud-token").value = TOKEN;
    button(doc, "Save").click();
    await settle();
    assert.equal(data.has(CLOUD_KEY), false, bad);
    assert.match(statusText(doc), /must be an https address on upstash\.io/, bad);
    button(doc, "Test connection").click();
    await settle();
    assert.match(statusText(doc), /must be an https address on upstash\.io/, bad);
    assert.equal(upstash.calls.length, 0, bad);
  }
});
