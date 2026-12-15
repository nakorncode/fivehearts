// The service worker entry: answers the relay's requests from YouTube Music tabs, and only those.

import { CLOUD_KEY, handleRequest, isPageSender } from "./worker-core.ts";
import { parseRequest } from "./sync-protocol.ts";

async function loadSaved(): Promise<unknown> {
  const stored = await chrome.storage.local.get(CLOUD_KEY);
  return stored[CLOUD_KEY];
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isPageSender(sender, chrome.runtime.id)) {
    sendResponse({ ok: false, error: "not allowed" });
    return false;
  }
  const request = parseRequest(message);
  if (request === null) {
    sendResponse({ ok: false, error: "bad request" });
    return false;
  }
  handleRequest(request, { load: loadSaved, now: () => Date.now() }).then(
    (reply) => sendResponse(reply),
    () => sendResponse({ ok: false, error: "request failed" }),
  );
  return true;
});
