// The options page: saves the REST URL, token and device name, tests the connection and removes the saved sync.
// The saved token is never shown; the field holds nothing and shows the placeholder "saved" when one exists.

import { REFUSED_URL_TEXT, cloudFrom, isUpstashUrl } from "./cloud.ts";
import { isPlainObject } from "./library.ts";
import { CLOUD_KEY } from "./worker-core.ts";

export type OptionsStorage = {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(key: string): Promise<void>;
};

type Saved = { url: string; token: string; device: string };

const BASE36 = "0123456789abcdefghijklmnopqrstuvwxyz";
const DEVICE_PREFIX = "device-";
const DEVICE_SUFFIX_LENGTH = 4;

// A short random name, generated once and then kept with the saved settings.
function generateDevice(): string {
  let suffix = "";
  for (let i = 0; i < DEVICE_SUFFIX_LENGTH; i += 1) {
    suffix += BASE36[Math.floor(Math.random() * BASE36.length)];
  }
  return DEVICE_PREFIX + suffix;
}

function readSaved(raw: unknown): Saved | null {
  if (!isPlainObject(raw)) {
    return null;
  }
  return {
    url: typeof raw.url === "string" ? raw.url : "",
    token: typeof raw.token === "string" ? raw.token : "",
    device: typeof raw.device === "string" ? raw.device : "",
  };
}

function element<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// Builds the form in the document and wires the buttons. Resolves once the saved settings are shown.
export async function mountOptions(doc: Document, storage: OptionsStorage, fetchImpl?: typeof fetch): Promise<void> {
  const heading = element(doc, "h1", "fivehearts sync");

  const urlLabel = element(doc, "label", "REST URL");
  const urlInput = element(doc, "input");
  urlInput.type = "url";
  urlInput.id = "cloud-url";
  urlInput.autocomplete = "off";
  urlLabel.htmlFor = urlInput.id;

  const tokenLabel = element(doc, "label", "REST token");
  const tokenInput = element(doc, "input");
  tokenInput.type = "password";
  tokenInput.id = "cloud-token";
  tokenInput.autocomplete = "new-password";
  tokenLabel.htmlFor = tokenInput.id;

  const deviceLabel = element(doc, "label", "Device name");
  const deviceInput = element(doc, "input");
  deviceInput.type = "text";
  deviceInput.id = "cloud-device";
  deviceInput.autocomplete = "off";
  deviceLabel.htmlFor = deviceInput.id;

  const saveButton = element(doc, "button", "Save");
  saveButton.type = "button";
  const testButton = element(doc, "button", "Test connection");
  testButton.type = "button";
  const removeButton = element(doc, "button", "Remove");
  removeButton.type = "button";

  const status = element(doc, "p");
  status.setAttribute("role", "status");

  const form = element(doc, "div");
  form.append(
    urlLabel,
    urlInput,
    tokenLabel,
    tokenInput,
    deviceLabel,
    deviceInput,
    saveButton,
    testButton,
    removeButton,
    status,
  );
  doc.body.append(heading, form);

  let saved: Saved | null = null;

  function show(text: string): void {
    status.textContent = text;
  }

  function render(next: Saved | null): void {
    saved = next;
    urlInput.value = next?.url ?? "";
    deviceInput.value = next?.device ?? "";
    tokenInput.value = "";
    tokenInput.placeholder = next !== null && next.token !== "" ? "saved" : "";
  }

  // The settings as typed; an empty token or device name keeps the saved one.
  function typed(): Saved {
    return {
      url: urlInput.value.trim(),
      token: tokenInput.value.trim() || saved?.token || "",
      device: deviceInput.value.trim(),
    };
  }

  async function attempt(task: () => Promise<void>): Promise<void> {
    try {
      await task();
    } catch (error) {
      show(error instanceof Error ? error.message : "something went wrong");
    }
  }

  async function save(): Promise<void> {
    const current = typed();
    if (current.url !== "" && !isUpstashUrl(current.url)) {
      show(REFUSED_URL_TEXT);
      return;
    }
    const next: Saved = {
      url: current.url,
      token: current.token,
      device: current.device || saved?.device || generateDevice(),
    };
    await storage.set({ [CLOUD_KEY]: next });
    render(next);
    show("saved");
  }

  async function test(): Promise<void> {
    const current = typed();
    if (current.url !== "" && !isUpstashUrl(current.url)) {
      show(REFUSED_URL_TEXT);
      return;
    }
    const cloud = cloudFrom({ url: current.url, token: current.token }, fetchImpl);
    if (cloud === null) {
      show("enter the REST URL and the token first");
      return;
    }
    const version = await cloud.readVersion();
    show(`connected, version ${version}`);
  }

  async function remove(): Promise<void> {
    await storage.remove(CLOUD_KEY);
    render(null);
    show("removed");
  }

  saveButton.addEventListener("click", () => void attempt(save));
  testButton.addEventListener("click", () => void attempt(test));
  removeButton.addEventListener("click", () => void attempt(remove));

  const stored = await storage.get(CLOUD_KEY);
  render(readSaved(stored[CLOUD_KEY]));
  show(saved === null ? "sync is off: enter the REST URL and the token" : "saved settings loaded");
}

if (typeof chrome !== "undefined" && typeof document !== "undefined") {
  void mountOptions(document, chrome.storage.local);
}
