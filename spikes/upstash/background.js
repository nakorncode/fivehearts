// Holds one subscribe stream and logs every event, so the page can show whether the stream survived idle time.
// The stream lives only in this worker's memory. When the browser stops the worker, the stream dies silently and
// is not reopened on the next start; the log shows it as "worker started" after "listening" with no "stream ..." entry.
import { createClient } from "./lib.js";

const LOG_KEY = "swLog";
const ACTIVE_KEY = "listenerActive"; // true from "listening" until the owner stops it
let queue = Promise.resolve();
let stream = null;

function log(kind, detail = "") {
  // A failed write must not break the chain, or every later entry would be dropped.
  queue = queue
    .then(async () => {
      const stored = await chrome.storage.local.get(LOG_KEY);
      const entries = stored[LOG_KEY] ?? [];
      entries.push({ at: Date.now(), kind, detail: String(detail) });
      await chrome.storage.local.set({ [LOG_KEY]: entries.slice(-300) });
    })
    .catch(() => {});
  return queue;
}

// Runs on every start of the worker, so a restart is visible. If a listener was active before, its stream is gone.
(async () => {
  const stored = await chrome.storage.local.get(ACTIVE_KEY);
  await log("worker started", stored[ACTIVE_KEY] ? "a listener was active before: its stream is lost, press Start listener again" : "");
})();

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("page.html") });
});

async function startListening(channel) {
  const { url, token } = await chrome.storage.local.get(["url", "token"]);
  if (!url || !token) throw new Error("Save the REST URL and token first");
  if (stream) {
    stream.replaced = true;
    stream.close();
  }
  const client = createClient({ url, token });
  const current = client.subscribe(channel, (event) => log(event.type, event.message));
  stream = current;
  current.closed.then(
    () => log(current.replaced ? "stream replaced" : current.stopped ? "stream stopped by owner" : "stream ended"),
    (error) => log("stream error", String(error?.message ?? error)),
  );
  try {
    await current.ready;
  } catch (error) {
    if (stream === current) stream = null;
    throw error;
  }
  await chrome.storage.local.set({ [ACTIVE_KEY]: true });
  await log("listening", channel);
}

async function stopListening() {
  if (stream) {
    stream.stopped = true;
    stream.close();
    stream = null;
  }
  await chrome.storage.local.remove(ACTIVE_KEY);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "listen") {
    startListening(message.channel).then(
      () => sendResponse({ ok: true }),
      (error) => sendResponse({ ok: false, error: String(error?.message ?? error) }),
    );
    return true;
  }
  if (message?.type === "stop") {
    stopListening().then(
      () => sendResponse({ ok: true }),
      (error) => sendResponse({ ok: false, error: String(error?.message ?? error) }),
    );
    return true;
  }
  return false;
});
