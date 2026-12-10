// Keeps this device's library and the synced copy together, one run at a time.
import { STORAGE_KEY, emptyLibrary, load, parseImport, save, type Library, type StorageLike } from "./library.ts";
import { FROM_PAGE, FROM_RELAY, type Reply, type Request } from "./relay.ts";
import { fromItems, mergeSync, sameLibrary, toItems, type Items } from "./sync.ts";

export const SYNC_ON_KEY = "fivehearts.sync.v1";
export const SYNC_BASE_KEY = "fivehearts.syncbase.v1";

export type Transport = { get(): Promise<Items>; set(items: Items): Promise<void> };

type Host = {
  storage: StorageLike;
  transport: Transport;
  // The local library was changed by a sync.
  applied: () => void;
  status: (text: string) => void;
};

function readBase(storage: StorageLike): Library {
  // Without a local library nothing was removed on purpose, so no base applies.
  if (storage.getItem(STORAGE_KEY) === null) {
    return emptyLibrary();
  }
  return parseImport(storage.getItem(SYNC_BASE_KEY) ?? "").library ?? emptyLibrary();
}

async function syncOnce(host: Host): Promise<void> {
  const remote = fromItems(await host.transport.get());
  if (remote.state === "broken") {
    host.status("The synced copy is incomplete; nothing was changed.");
    return;
  }
  // Read after the await, so that a rating made meanwhile is part of the merge.
  const local = load(host.storage);
  if (!local.ok) {
    host.status("The ratings on this device cannot be read; nothing was synced.");
    return;
  }
  const merged = remote.state === "ok" ? mergeSync(readBase(host.storage), local.library, remote.library) : local.library;
  if (!sameLibrary(merged, local.library)) {
    save(host.storage, merged, true);
    host.applied();
  }
  if (remote.state === "absent" || !sameLibrary(merged, remote.library)) {
    await host.transport.set(toItems(merged));
  }
  // Only now do both sides hold the same ratings.
  host.storage.setItem(SYNC_BASE_KEY, JSON.stringify(merged));
  host.status("Synced");
}

export function createSyncer(host: Host) {
  let running: Promise<void> | null = null;
  let again = false;
  const enabled = () => host.storage.getItem(SYNC_ON_KEY) === "on";

  async function loop(): Promise<void> {
    do {
      again = false;
      try {
        await syncOnce(host);
      } catch (error) {
        host.status(`Sync failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    } while (again && enabled());
  }

  function run(): Promise<void> {
    if (!enabled()) {
      return Promise.resolve();
    }
    if (running) {
      again = true;
      return running;
    }
    running = loop().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    run,
    enabled,
    enable(on: boolean): Promise<void> {
      host.storage.setItem(SYNC_ON_KEY, on ? "on" : "off");
      host.status(on ? "Syncing…" : "");
      return run();
    },
  };
}

// Talks to the relay through window messages; onRemoteChange fires when the synced copy changes.
export function relayTransport(onRemoteChange: () => void): Transport {
  let nextId = 1;
  const waiting = new Map<number, (reply: Reply) => void>();
  window.addEventListener("message", (event) => {
    const reply = event.data as Reply | null;
    if (event.source !== window || reply?.source !== FROM_RELAY) {
      return;
    }
    if (reply.id === 0) {
      onRemoteChange();
      return;
    }
    waiting.get(reply.id)?.(reply);
  });

  function ask(request: { op: "get" } | { op: "set"; items: Items }): Promise<Reply> {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error("the sync relay did not answer"));
      }, 5000);
      waiting.set(id, (reply) => {
        clearTimeout(timer);
        waiting.delete(id);
        if (reply.error !== undefined) {
          reject(new Error(reply.error));
        } else {
          resolve(reply);
        }
      });
      window.postMessage({ source: FROM_PAGE, id, ...request } as Request, location.origin);
    });
  }

  return {
    get: async () => (await ask({ op: "get" })).items ?? {},
    set: async (items) => {
      await ask({ op: "set", items });
    },
  };
}
