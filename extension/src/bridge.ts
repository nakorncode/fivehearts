// Runs in the extension's isolated world, which may use the sync store; the page script may not.
import { FROM_PAGE, FROM_RELAY, handle, type Request, type SyncArea } from "./relay.ts";

declare const chrome: {
  storage: { sync: SyncArea; onChanged: { addListener(listener: (changes: object, area: string) => void): void } };
};

window.addEventListener("message", (event) => {
  const request = event.data as Request | null;
  if (event.source !== window || event.origin !== location.origin || request?.source !== FROM_PAGE) {
    return;
  }
  void handle(chrome.storage.sync, request).then((reply) => window.postMessage(reply, location.origin));
});

chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") {
    window.postMessage({ source: FROM_RELAY, id: 0 }, location.origin);
  }
});
