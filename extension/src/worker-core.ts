// The service worker's logic, without chrome APIs: turns a request into a reply and calls the database.
// A reply never holds the token or the url.

import { cloudFrom, isUpstashUrl } from "./cloud.ts";
import { isPlainObject } from "./library.ts";
import { parsePayload } from "./sync-rules.ts";
import type { Reply, Request, StatusReply } from "./sync-protocol.ts";

export const CLOUD_KEY = "fivehearts.cloud.v1";

const PAGE_PREFIX = "https://music.youtube.com/";

// True only for a message from this extension's own relay in the top frame of a YouTube Music page. The frame's
// own url is checked, not the tab's, so an iframe of another site inside such a tab is refused.
export function isPageSender(
  sender: { id?: string; url?: string; frameId?: number; tab?: { url?: string } },
  extensionId: string,
): boolean {
  return (
    sender.id === extensionId &&
    sender.frameId === 0 &&
    typeof sender.url === "string" &&
    sender.url.startsWith(PAGE_PREFIX) &&
    typeof sender.tab?.url === "string" &&
    sender.tab.url.startsWith(PAGE_PREFIX)
  );
}

const DEFAULT_DEVICE = "this device";
const NOT_CONFIGURED = "sync is not configured";
// Said by a status reply when something is saved but cannot be used. It never holds the saved text itself.
const URL_PROBLEM = "the saved address is not on upstash.io";
const TOKEN_PROBLEM = "no token is saved";

// The reason a saved config cannot sync, or null when nothing is saved or the saved config is usable.
function problemWith(url: string, token: string): string | null {
  if (url !== "" && !isUpstashUrl(url)) {
    return URL_PROBLEM;
  }
  if (url !== "" && token.trim() === "") {
    return TOKEN_PROBLEM;
  }
  return null;
}

export async function handleRequest(
  request: Request,
  deps: { load(): Promise<unknown>; fetchImpl?: typeof fetch; now(): number },
): Promise<Reply> {
  try {
    const saved = await deps.load();
    const url = isPlainObject(saved) && typeof saved.url === "string" ? saved.url : "";
    const token = isPlainObject(saved) && typeof saved.token === "string" ? saved.token : "";
    const device =
      isPlainObject(saved) && typeof saved.device === "string" && saved.device.trim() !== ""
        ? saved.device.trim()
        : DEFAULT_DEVICE;
    const cloud = cloudFrom({ url, token }, deps.fetchImpl);

    if (request.type === "status") {
      const reply: StatusReply = { ok: true, configured: cloud !== null, device };
      const problem = cloud === null ? problemWith(url, token) : null;
      if (problem !== null) {
        reply.problem = problem;
      }
      return reply;
    }
    if (cloud === null) {
      return { ok: false, error: NOT_CONFIGURED };
    }
    switch (request.type) {
      case "version":
        return { ok: true, version: await cloud.readVersion() };
      case "read": {
        const state = await cloud.read();
        return { ok: true, version: state.version, data: state.data, time: state.time, by: state.by };
      }
      case "write": {
        if (parsePayload(request.data) === null) {
          return { ok: false, error: "not a fivehearts payload" };
        }
        const written = await cloud.write(request.expected, request.data, device, deps.now());
        return { ok: true, written };
      }
    }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "request failed" };
  }
}
