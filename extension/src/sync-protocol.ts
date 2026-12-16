// Messages between the three parts of the sync: the page script (world MAIN), the relay content script
// (world ISOLATED) and the service worker, which alone holds the token and calls the database.

export const PAGE_SOURCE = "fivehearts-page";
export const RELAY_SOURCE = "fivehearts-relay";
// A write the page sends while it closes: a DOM event, so that it reaches the relay of the other world synchronously.
export const CLOSE_EVENT = "fivehearts-close-write";

// The longest library text a write may carry.
const MAX_DATA_CHARS = 5_000_000;
// Longer than the cloud client's own 30 s limit, so a slow write is not reported as lost while it may still land.
const DEFAULT_TIMEOUT_MS = 45000;
const NO_ANSWER = "no answer from the extension";
const BAD_REPLY = "bad reply from the extension";
const UNAVAILABLE = "extension unavailable";

export type Request =
  | { type: "status" }
  | { type: "version" }
  | { type: "read" }
  | { type: "write"; expected: number; data: string };

export type StatusReply = { ok: true; configured: boolean; device: string; problem?: string };
export type VersionReply = { ok: true; version: number };
export type ReadReply = { ok: true; version: number; data: string | null; time: number | null; by: string | null };
export type WriteReply = { ok: true; written: boolean };
export type FailReply = { ok: false; error: string };
export type Reply = StatusReply | VersionReply | ReadReply | WriteReply | FailReply;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Returns a fresh request built from the known fields only, or null for anything else, including extra keys.
export function parseRequest(value: unknown): Request | null {
  if (!isRecord(value)) {
    return null;
  }
  const keys = Object.keys(value);
  const exactly = (names: string[]): boolean => keys.length === names.length && names.every((name) => keys.includes(name));
  switch (value.type) {
    case "status":
      return exactly(["type"]) ? { type: "status" } : null;
    case "version":
      return exactly(["type"]) ? { type: "version" } : null;
    case "read":
      return exactly(["type"]) ? { type: "read" } : null;
    case "write": {
      if (!exactly(["type", "expected", "data"])) {
        return null;
      }
      const { expected, data } = value;
      if (typeof expected !== "number" || !Number.isSafeInteger(expected) || expected < 0) {
        return null;
      }
      if (typeof data !== "string" || data.length > MAX_DATA_CHARS) {
        return null;
      }
      return { type: "write", expected, data };
    }
    default:
      return null;
  }
}

// The relay side (world ISOLATED): passes each valid request of the page to `send` (the service worker) and posts the
// answer back with the same id. It needs no trust in the page: every request is parsed again and the worker checks
// the sender. A page script can post requests itself, so the relay only offers what the page script could do anyway.
export function installRelay(win: Window, send: (request: Request) => Promise<unknown>): void {
  win.addEventListener("message", (event: MessageEvent) => {
    const data: unknown = event.data;
    if (event.source !== win || !isRecord(data) || data.source !== PAGE_SOURCE || typeof data.id !== "string") {
      return;
    }
    const request = parseRequest(data.request);
    if (request === null) {
      return;
    }
    const id = data.id;
    const post = (reply: unknown): void => {
      win.postMessage({ source: RELAY_SOURCE, id, reply }, win.location.origin);
    };
    Promise.resolve()
      .then(() => send(request))
      .then(
      // No listener in the worker answers with no value at all.
      (reply) => post(isReply(reply) ? reply : { ok: false, error: UNAVAILABLE }),
      () => post({ ok: false, error: UNAVAILABLE }),
    );
  });
  // A write the page sends as it closes. The page does not wait for its answer, so it is sent at once and its result
  // is dropped. If it is lost, the change stays dirty on this device and the next visit syncs it.
  win.addEventListener(CLOSE_EVENT, (event: Event) => {
    const detail: unknown = (event as CustomEvent<unknown>).detail;
    if (typeof detail !== "string") {
      return;
    }
    let value: unknown;
    try {
      value = JSON.parse(detail);
    } catch (error) {
      return;
    }
    const request = parseRequest(value);
    if (request === null || request.type !== "write") {
      return;
    }
    try {
      void Promise.resolve(send(request)).catch(() => {});
    } catch (error) {
      // Sending failed at once; nothing is saved here, as for a lost write.
    }
  });
}

function isReply(value: unknown): value is Reply {
  return isRecord(value) && typeof value.ok === "boolean";
}

// The page side: posts a request to the relay and waits for the reply with the same id.
// This is NOT a defence against a hostile script in the page: any script in the page's world can post a RELAY_SOURCE
// message with a guessable id and so forge a reply, or post a PAGE_SOURCE request itself. The checks below only keep
// honest code apart (other windows, other requests, other bridges); no secret is ever carried over this channel.
export function createBridge(
  win: Window,
  options: { timeoutMs?: number } = {},
): {
  request(req: Request): Promise<Reply>;
  sendOnClose(req: Extract<Request, { type: "write" }>): void;
} {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let counter = 0;
  // Two bridges in one window must not answer each other's requests.
  const nonce = Math.random().toString(36).slice(2, 10);
  return {
    request(req: Request): Promise<Reply> {
      counter += 1;
      const id = `${PAGE_SOURCE}-${nonce}-${counter}`;
      return new Promise<Reply>((resolve) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = (reply: Reply): void => {
          win.removeEventListener("message", onMessage);
          clearTimeout(timer);
          resolve(reply);
        };
        function onMessage(event: MessageEvent): void {
          const data: unknown = event.data;
          if (event.source !== win || !isRecord(data) || data.source !== RELAY_SOURCE || data.id !== id) {
            return;
          }
          finish(isReply(data.reply) ? data.reply : { ok: false, error: BAD_REPLY });
        }
        win.addEventListener("message", onMessage);
        timer = setTimeout(() => finish({ ok: false, error: NO_ANSWER }), timeoutMs);
        win.postMessage({ source: PAGE_SOURCE, id, request: req }, win.location.origin);
      });
    },
    // Synchronous: the relay receives the event before this returns. No answer is awaited.
    sendOnClose(req: Extract<Request, { type: "write" }>): void {
      // The window's own constructor, so that the event is an event of that window.
      const EventOfWindow = (win as Window & typeof globalThis).CustomEvent;
      win.dispatchEvent(new EventOfWindow(CLOSE_EVENT, { detail: JSON.stringify(req) }));
    },
  };
}
