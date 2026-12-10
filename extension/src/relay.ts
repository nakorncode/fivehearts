// The messages between the page script and the relay, and what the relay does with the sync store.
import type { Items } from "./sync.ts";

export const FROM_PAGE = "fivehearts-page";
export const FROM_RELAY = "fivehearts-relay";
// The reply id that announces a change of the synced copy; requests count from 1.
export const REMOTE_CHANGED = 0;

export type SyncArea = {
  get(keys: null): Promise<Items>;
  set(items: Items): Promise<void>;
  remove(keys: string[]): Promise<void>;
};

export type Request = { source: typeof FROM_PAGE; id: number; op: "get" } | { source: typeof FROM_PAGE; id: number; op: "set"; items: Items };
export type Reply = { source: typeof FROM_RELAY; id: number; items?: Items; error?: string };

const OURS = /^fh:(meta|\d+)$/;

// Only this extension's own keys are read, written or removed.
export async function handle(area: SyncArea, request: Request): Promise<Reply> {
  const reply: Reply = { source: FROM_RELAY, id: request.id };
  try {
    const stored = await area.get(null);
    const mine = Object.keys(stored).filter((key) => OURS.test(key));
    if (request.op === "get") {
      reply.items = Object.fromEntries(mine.map((key) => [key, stored[key]]));
    } else if (request.op === "set" && "fh:meta" in request.items) {
      const items = Object.fromEntries(Object.entries(request.items).filter(([key]) => OURS.test(key)));
      await area.set(items);
      await area.remove(mine.filter((key) => !(key in items)));
    } else {
      reply.error = "unknown request";
    }
  } catch (error) {
    reply.error = error instanceof Error ? error.message : String(error);
  }
  return reply;
}
