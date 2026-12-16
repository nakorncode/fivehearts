import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyLibrary, setHearts, type Library } from "../src/library.ts";
import { createSyncEngine, parseSyncState, type SyncEngine, type SyncState } from "../src/sync-engine.ts";
import { FOCUS_PULL_MS, PUSH_DELAY_MS, makePayload, type Choice, type Snapshot } from "../src/sync-rules.ts";
import type { Reply, Request } from "../src/sync-protocol.ts";
import type { ConflictInfo } from "../src/sync-dialog.ts";

const SONG_A = "aaaaaaaaaaa";
const SONG_B = "bbbbbbbbbbb";
const START_MS = 1_700_000_000_000;

function library(songId: string, level: number): Library {
  return setHearts(emptyLibrary(), songId, "overall", level, 100);
}

function snapshot(lib: Library): Snapshot {
  return { library: lib, settings: { askBeforeClear: true } };
}

function payload(lib: Library): string {
  return makePayload(snapshot(lib));
}

// The same local time text the engine shows: HH:MM, zero padded.
function syncedText(ms: number): string {
  const when = new Date(ms);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `Synced ${pad(when.getHours())}:${pad(when.getMinutes())}`;
}

// Lets every chained promise of a sync run to its end. The fake cloud answers at once, so a fixed number of turns is enough.
async function settle(): Promise<void> {
  for (let turn = 0; turn < 200; turn += 1) {
    await Promise.resolve();
  }
}

// A fake Upstash that follows the compare-and-set rules of the real cloud.
class FakeCloud {
  configured = true;
  // The problem the status reply gives when the saved config cannot sync; none when null.
  problem: string | null = null;
  version = 0;
  data: string | null = null;
  time: number | null = START_MS;
  by: string | null = "Other PC";
  // The next request of this type gets a failure reply, or throws.
  failOn: { type: Request["type"]; error: string } | null = null;
  throwOn: Request["type"] | null = null;
  // Another device writes before the next write is decided, so the next write sees a newer version.
  otherWrite: string | null = null;
  // Every write is refused, as if another device always wrote first.
  refuseAlways = false;
  // The next request waits for this gate.
  holdNext: Promise<void> | null = null;
  // The next request of this type waits for this gate.
  holdOn: { type: Request["type"]; gate: Promise<void> } | null = null;
  calls: Request[] = [];

  async request(req: Request): Promise<Reply> {
    this.calls.push(req);
    if (this.holdNext !== null) {
      const gate = this.holdNext;
      this.holdNext = null;
      await gate;
    }
    if (this.holdOn !== null && this.holdOn.type === req.type) {
      const gate = this.holdOn.gate;
      this.holdOn = null;
      await gate;
    }
    if (this.throwOn === req.type) {
      throw new Error("boom");
    }
    if (this.failOn !== null && this.failOn.type === req.type) {
      return { ok: false, error: this.failOn.error };
    }
    switch (req.type) {
      case "status":
        return {
          ok: true,
          configured: this.configured,
          device: "Test PC",
          ...(this.problem === null ? {} : { problem: this.problem }),
        };
      case "version":
        return { ok: true, version: this.version };
      case "read":
        return { ok: true, version: this.version, data: this.data, time: this.time, by: this.by };
      case "write": {
        if (this.otherWrite !== null) {
          this.version += 1;
          this.data = this.otherWrite;
          this.otherWrite = null;
        }
        if (this.refuseAlways || req.expected !== this.version) {
          return { ok: true, written: false };
        }
        this.version += 1;
        this.data = req.data;
        this.time = START_MS + 500_000;
        this.by = "Test PC";
        return { ok: true, written: true };
      }
    }
  }

  writes(): Request[] {
    return this.calls.filter((call) => call.type === "write");
  }
}

// Fake timers: a set of pending callbacks that the test fires by hand.
class FakeTimers {
  private next = 1;
  readonly pending = new Map<number, { fn: () => void; ms: number }>();

  set = (fn: () => void, ms: number): unknown => {
    const id = this.next;
    this.next += 1;
    this.pending.set(id, { fn, ms });
    return id;
  };

  clear = (handle: unknown): void => {
    this.pending.delete(handle as number);
  };

  fireAll(): void {
    for (const [id, timer] of [...this.pending]) {
      this.pending.delete(id);
      timer.fn();
    }
  }
}

type SetupOptions = {
  local?: Library;
  stored?: SyncState | null;
  answers?: Array<Choice | null>;
};

function setup(options: SetupOptions = {}) {
  const cloud = new FakeCloud();
  const timers = new FakeTimers();
  const env = {
    local: snapshot(options.local ?? emptyLibrary()),
    stored: options.stored ?? null,
    applied: [] as Snapshot[],
    answers: [...(options.answers ?? [])],
    asks: [] as ConflictInfo[],
    statusLog: [] as string[],
    canSync: true,
    stateLoads: 0,
    clock: START_MS,
    storeFails: false,
    // Runs inside the conflict dialog, before the owner's answer is returned.
    duringAsk: null as (() => void) | null,
    // The writes sent as the page closes, and whether sending them fails.
    closeSends: [] as Request[],
    closeFails: false,
  };
  const engine: SyncEngine = createSyncEngine({
    request: (req) => cloud.request(req),
    sendOnClose: (req) => {
      if (env.closeFails) {
        throw new Error("gone");
      }
      env.closeSends.push(req);
    },
    getSnapshot: () => env.local,
    applyRemote: (next) => {
      env.applied.push(next);
      env.local = next;
    },
    askConflict: async (info) => {
      env.asks.push(info);
      env.duringAsk?.();
      return env.answers.shift() ?? null;
    },
    canSync: () => env.canSync,
    loadState: () => {
      env.stateLoads += 1;
      return env.stored;
    },
    saveState: (next) => {
      if (env.storeFails) {
        throw new Error("disk full");
      }
      env.stored = next;
    },
    now: () => env.clock,
    onStatus: () => {
      env.statusLog.push(engine.status());
    },
    setTimer: timers.set,
    clearTimer: timers.clear,
  });
  return { cloud, timers, env, engine };
}

test("close sends the pending write with the base as expected, when the device is dirty and can sync", () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 1 } });

  engine.close();

  assert.deepEqual(env.closeSends, [{ type: "write", expected: 2, data: payload(library(SONG_A, 3)) }]);
  assert.deepEqual(cloud.calls, []);
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 1 });
});

test("close sends nothing when the device is clean, or when the library cannot be used", () => {
  const clean = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 1 } });
  clean.engine.close();
  const blocked = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 1 } });
  blocked.env.canSync = false;
  blocked.engine.close();

  assert.deepEqual(clean.env.closeSends, []);
  assert.deepEqual(blocked.env.closeSends, []);
});

test("close never throws, even when the send fails, and saves nothing", () => {
  const { env, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 1 } });
  env.closeFails = true;

  assert.doesNotThrow(() => engine.close());
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 1 });
});

test("decision conflict with an identical cloud copy (the close write landed): synced, no dialog, nothing written", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 1, dirty: true, edit: 4 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_A, 3));

  await engine.syncNow();

  assert.deepEqual(env.asks, []);
  assert.deepEqual(cloud.writes(), []);
  assert.deepEqual(env.stored, { base: 2, dirty: false, edit: 4 });
  assert.equal(engine.status(), syncedText(START_MS));
});

test("identical cloud copy, edit moved during the read: adopted with no dialog, and the device stays dirty", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 1, dirty: true, edit: 4 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_A, 3));
  let release = (): void => {};
  cloud.holdOn = { type: "read", gate: new Promise<void>((resolve) => (release = resolve)) };

  const run = engine.syncNow();
  await settle();
  // Another tab saves a change that this tab has not read yet.
  env.stored = { base: 1, dirty: true, edit: 5 };
  release();
  await run;

  assert.deepEqual(env.asks, []);
  assert.deepEqual(cloud.writes(), []);
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 5 });
});

test("identical cloud copy, the state removed by Reset during the read: it stays removed", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 1, dirty: true, edit: 4 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_A, 3));
  let release = (): void => {};
  cloud.holdOn = { type: "read", gate: new Promise<void>((resolve) => (release = resolve)) };

  const run = engine.syncNow();
  await settle();
  env.stored = null;
  release();
  await run;

  assert.equal(env.stored, null);
});

test("decision conflict with a different cloud copy still asks the owner", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 1, dirty: true, edit: 4 }, answers: [null] });
  cloud.version = 2;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.equal(env.asks.length, 1);
  assert.deepEqual(cloud.writes(), []);
});

test("with no URL and token saved, only the status request is sent and the menu says sync is off", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.configured = false;

  await engine.syncNow();

  assert.deepEqual(cloud.calls, [{ type: "status" }]);
  assert.equal(engine.status(), "Sync is off");
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
});

test("a status problem is shown after sync is off, and an empty problem leaves sync is off alone", async () => {
  const { cloud, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.configured = false;
  cloud.problem = "no token is saved";

  await engine.syncNow();
  assert.equal(engine.status(), "Sync is off: no token is saved");

  cloud.problem = "";
  await engine.syncNow();
  assert.equal(engine.status(), "Sync is off");
});

test("when the library cannot be used, the engine sends no request at all, whatever triggers it", async () => {
  const { cloud, timers, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  env.canSync = false;

  await engine.syncNow();
  engine.start();
  engine.focus();
  engine.markDirty();
  engine.hide();
  timers.fireAll();
  await settle();

  assert.deepEqual(cloud.calls, []);
  assert.equal(engine.status(), "Sync stopped: the saved ratings could not be read");
});

test("no state, no hearts: an empty device pulls the cloud copy", async () => {
  const { cloud, engine, env } = setup();
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(env.applied[0]?.library.ratings, { [SONG_B]: { overall: 4 } });
  assert.deepEqual(env.stored, { base: 4, dirty: false, edit: 0 });
  assert.equal(cloud.writes().length, 0);
});

test("no state with hearts: a device that already has hearts pushes its library", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3) });

  await engine.syncNow();

  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 0, data: payload(library(SONG_A, 3)) }]);
  assert.equal(cloud.version, 1);
  assert.deepEqual(env.stored, { base: 1, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
});

test("decision none: the cloud is at the base and nothing changed here", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 3, dirty: false, edit: 0 } });
  cloud.version = 3;
  cloud.data = payload(library(SONG_A, 3));

  await engine.syncNow();

  assert.deepEqual(cloud.calls, [{ type: "status" }, { type: "version" }]);
  assert.equal(engine.status(), syncedText(START_MS));
  assert.deepEqual(env.stored, { base: 3, dirty: false, edit: 0 });
});

test("decision pull: the cloud moved on and this device has no changes, so the cloud copy is applied", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(cloud.calls.map((call) => call.type), ["status", "version", "read"]);
  assert.deepEqual(env.applied[0]?.library.ratings, { [SONG_B]: { overall: 4 } });
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
});

test("decision push: this device has changes and the cloud is at the base, so it writes with the base as expected version", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, stored: { base: 2, dirty: true, edit: 0 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 2, data: payload(local) }]);
  assert.equal(cloud.version, 3);
  assert.equal(cloud.data, payload(local));
  assert.deepEqual(env.stored, { base: 3, dirty: false, edit: 0 });
  assert.equal(env.applied.length, 0);
});

test("a cloud emptied from another device is written back when this device is clean", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, stored: { base: 4, dirty: false, edit: 0 } });
  cloud.version = 0;

  await engine.syncNow();

  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 0, data: payload(local) }]);
  assert.deepEqual(env.stored, { base: 1, dirty: false, edit: 0 });
});

test("decision conflict, Merge: keeps this device's hearts, adds what only the cloud has, and writes the merge", async () => {
  const { cloud, engine, env } = setup({
    local: library(SONG_A, 3),
    stored: { base: 2, dirty: true, edit: 0 },
    answers: ["merge"],
  });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(env.asks, [{ localSongs: 1, cloudSongs: 1, cloudTime: START_MS, cloudBy: "Other PC" }]);
  const merged = { [SONG_A]: { overall: 3 }, [SONG_B]: { overall: 4 } };
  assert.deepEqual(env.local.library.ratings, merged);
  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 4, data: payload(env.local.library) }]);
  assert.equal(cloud.version, 5);
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
});

test("decision conflict, Use cloud: takes the cloud copy and writes nothing", async () => {
  const { cloud, engine, env } = setup({
    local: library(SONG_A, 3),
    stored: { base: 2, dirty: true, edit: 0 },
    answers: ["cloud"],
  });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(env.local.library.ratings, { [SONG_B]: { overall: 4 } });
  assert.equal(cloud.writes().length, 0);
  assert.equal(cloud.version, 4);
  assert.deepEqual(env.stored, { base: 4, dirty: false, edit: 0 });
});

test("decision conflict, Keep this device: writes this device's hearts over the cloud copy", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, stored: { base: 2, dirty: true, edit: 0 }, answers: ["local"] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 4, data: payload(local) }]);
  assert.equal(cloud.data, payload(local));
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 0 });
});

test("decision conflict, Decide later (null): nothing is overwritten, the state stays and the status says how to continue", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: [null] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.equal(cloud.writes().length, 0);
  assert.equal(env.applied.length, 0);
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
  assert.equal(engine.status(), "Sync paused: choose Sync now to decide");
});

test("a push refused by a newer version is decided again, and the second decision goes through", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, stored: { base: 2, dirty: true, edit: 0 }, answers: ["local"] });
  cloud.version = 2;
  cloud.data = payload(library(SONG_A, 1));
  // Another device writes between the read and the write, so the first write is refused.
  cloud.otherWrite = payload(library(SONG_B, 4));

  await engine.syncNow();

  assert.equal(env.asks.length, 1);
  assert.deepEqual(
    cloud.writes().map((call) => (call.type === "write" ? call.expected : -1)),
    [2, 3],
  );
  assert.equal(cloud.version, 4);
  assert.equal(cloud.data, payload(local));
  assert.deepEqual(env.stored, { base: 4, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
});

test("a push that keeps being refused stops after the extra rounds and says to try again", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.version = 2;
  cloud.refuseAlways = true;

  await engine.syncNow();

  assert.equal(cloud.writes().length, 3);
  assert.equal(engine.status(), "Cloud changed again, try Sync now");
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
});

test("an unreadable cloud copy on a pull applies nothing and keeps the state", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = "not a payload";

  await engine.syncNow();

  assert.equal(engine.status(), "Cloud copy is unreadable");
  assert.equal(engine.canReplace(), true);
  assert.equal(env.applied.length, 0);
  assert.deepEqual(env.stored, { base: 2, dirty: false, edit: 0 });
});

test("an unreadable cloud copy on a conflict asks nothing and writes nothing", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: ["local"] });
  cloud.version = 5;
  cloud.data = "{broken";

  await engine.syncNow();

  assert.equal(engine.status(), "Cloud copy is unreadable");
  assert.equal(engine.canReplace(), true);
  assert.equal(env.asks.length, 0);
  assert.equal(cloud.writes().length, 0);
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
});

test("a thrown request error says so and keeps the device dirty", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.throwOn = "version";

  await engine.syncNow();

  assert.equal(engine.status(), "Sync failed: boom (retries on the next change or Sync now)");
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
});

test("a failure reply keeps the state and shows its error", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.failOn = { type: "version", error: "HTTP 500" };

  await engine.syncNow();

  assert.equal(engine.status(), "Sync failed: HTTP 500 (retries on the next change or Sync now)");
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 0 });
});

test("a status failure stops before any version is read", async () => {
  const { cloud, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.failOn = { type: "status", error: "no token" };

  await engine.syncNow();

  assert.deepEqual(cloud.calls, [{ type: "status" }]);
  assert.equal(engine.status(), "Sync failed: no token (retries on the next change or Sync now)");
});

test("a storage error during a push ends the sync with a status and does not throw", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3) });
  env.storeFails = true;

  await assert.doesNotReject(engine.syncNow());

  assert.equal(cloud.version, 1);
  assert.equal(engine.status(), "Sync failed: disk full (retries on the next change or Sync now)");
});

test("markDirty, hide and start never throw when storage refuses, and show the failure", async () => {
  const { engine, env } = setup({ local: library(SONG_A, 3) });
  env.storeFails = true;

  assert.doesNotThrow(() => engine.markDirty());
  assert.doesNotThrow(() => engine.hide());
  assert.doesNotThrow(() => engine.start());
  await settle();

  assert.equal(engine.status(), "Sync failed: disk full (retries on the next change or Sync now)");
});

test("the first sync of a device with no state is dirty only when it already holds hearts", async () => {
  const withHearts = setup({ local: library(SONG_A, 3) });
  withHearts.cloud.version = 0;
  await withHearts.engine.syncNow();
  assert.equal(withHearts.cloud.writes().length, 1);

  const empty = setup();
  empty.cloud.version = 0;
  await empty.engine.syncNow();
  assert.equal(empty.cloud.writes().length, 0);
  assert.equal(empty.cloud.calls.at(-1)?.type, "version");
});

test("a sync asked for while one runs makes exactly one more sync run after it", async () => {
  const { cloud, engine } = setup();
  let release: () => void = () => {};
  cloud.holdNext = new Promise<void>((resolve) => {
    release = resolve;
  });

  const first = engine.syncNow();
  void engine.syncNow();
  void engine.syncNow();
  void engine.syncNow();
  release();
  await first;

  assert.equal(cloud.calls.filter((call) => call.type === "status").length, 2);
});

test("a burst of changes becomes one push, PUSH_DELAY_MS after the last change", async () => {
  const local = library(SONG_A, 3);
  const { cloud, timers, engine, env } = setup({ local, stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_B, 1));

  engine.markDirty();
  env.clock += 1000;
  engine.markDirty();
  env.clock += 1000;
  engine.markDirty();

  assert.equal(timers.pending.size, 1);
  assert.equal([...timers.pending.values()][0]?.ms, PUSH_DELAY_MS);
  assert.equal(cloud.calls.length, 0);

  timers.fireAll();
  await settle();

  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 2, data: payload(local) }]);
  assert.deepEqual(env.stored, { base: 3, dirty: false, edit: 3 });
});

test("hide runs a pending push at once, without waiting for the delay", async () => {
  const local = library(SONG_A, 3);
  const { cloud, timers, engine } = setup({ local, stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_B, 1));

  engine.markDirty();
  engine.hide();
  await settle();

  assert.equal(timers.pending.size, 0);
  assert.deepEqual(cloud.writes(), [{ type: "write", expected: 2, data: payload(local) }]);
});

test("hide does nothing when no push is pending", async () => {
  const { cloud, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;

  engine.hide();
  await settle();

  assert.deepEqual(cloud.calls, []);
});

test("focus syncs only when the last pull is at least FOCUS_PULL_MS old", async () => {
  const { cloud, engine, env } = setup({ stored: { base: 0, dirty: false, edit: 0 } });

  engine.focus();
  await settle();
  const afterFirst = cloud.calls.length;
  assert.equal(afterFirst, 2, "the first focus syncs, since nothing was pulled yet");

  env.clock += 60_000;
  engine.focus();
  await settle();
  assert.equal(cloud.calls.length, afterFirst, "a focus a minute later does not sync");

  env.clock += FOCUS_PULL_MS;
  engine.focus();
  await settle();
  assert.equal(cloud.calls.length, afterFirst + 2, "a focus after the five minutes syncs");
});

test("status texts follow the last sync, and onStatus fires only when the text changes", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  assert.equal(engine.status(), "Sync not started");

  cloud.configured = false;
  await engine.syncNow();
  assert.equal(engine.status(), "Sync is off");
  assert.deepEqual(env.statusLog, ["Syncing...", "Sync is off"]);

  cloud.configured = true;
  cloud.version = 2;
  await engine.syncNow();
  assert.equal(engine.status(), syncedText(START_MS));
  assert.deepEqual(env.statusLog, ["Syncing...", "Sync is off", "Syncing...", syncedText(START_MS)]);

  // The same failure twice in a row is one change of the text, so onStatus fires once.
  env.storeFails = true;
  const before = env.statusLog.length;
  engine.markDirty();
  engine.markDirty();
  assert.equal(engine.status(), "Sync failed: disk full (retries on the next change or Sync now)");
  assert.equal(env.statusLog.length, before + 1);
});

test("the stored state is read fresh on every sync, because another tab may have changed it", async () => {
  const { cloud, engine, env } = setup({ stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;
  cloud.data = payload(library(SONG_B, 1));

  await engine.syncNow();
  assert.equal(env.stateLoads, 1);
  assert.equal(cloud.writes().length, 0);

  // Another tab marked the device dirty since the last sync.
  env.stored = { base: 2, dirty: true, edit: 0 };
  await engine.syncNow();
  // The engine reads the state at least once more; the exact count depends on how many reads one sync makes.
  assert.ok(env.stateLoads > 1);
  assert.equal(cloud.writes().length, 1);
});

test("a sync after a pull records the pull time, so the next focus waits", async () => {
  const { cloud, engine, env } = setup({ stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;

  await engine.syncNow();
  const after = cloud.calls.length;
  env.clock += 1000;
  engine.focus();
  await settle();

  assert.equal(cloud.calls.length, after);
});

test("parseSyncState keeps only a whole base and a boolean dirty flag", () => {
  assert.deepEqual(parseSyncState(JSON.stringify({ base: 3, dirty: true, edit: 2 })), { base: 3, dirty: true, edit: 2 });
  assert.equal(parseSyncState(undefined), null);
  assert.equal(parseSyncState(null), null);
  assert.equal(parseSyncState("not json"), null);
  assert.equal(parseSyncState("null"), null);
  assert.equal(parseSyncState(JSON.stringify({ base: "2", dirty: true })), null);
  assert.equal(parseSyncState(JSON.stringify({ base: 2.5, dirty: true })), null);
  assert.equal(parseSyncState(JSON.stringify({ base: -1, dirty: true })), null);
  assert.equal(parseSyncState(JSON.stringify({ base: 2 })), null);
});

test("parseSyncState reads a state without edit as edit 0, and an unusable edit as 0 too", () => {
  assert.deepEqual(parseSyncState(JSON.stringify({ base: 3, dirty: true })), { base: 3, dirty: true, edit: 0 });
  assert.deepEqual(parseSyncState(JSON.stringify({ base: 3, dirty: true, edit: "4" })), { base: 3, dirty: true, edit: 0 });
  assert.deepEqual(parseSyncState(JSON.stringify({ base: 3, dirty: true, edit: -1 })), { base: 3, dirty: true, edit: 0 });
  assert.deepEqual(parseSyncState(JSON.stringify({ base: 3, dirty: true, edit: 1.5 })), { base: 3, dirty: true, edit: 0 });
});

function gate(): { promise: Promise<void>; release: () => void } {
  let release: () => void = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

const SONG_C = "ccccccccccc";
const RETRY = "(retries on the next change or Sync now)";

test("a change made while the cloud copy is read is not replaced: the decision runs again and becomes a conflict", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 }, answers: [null] });
  cloud.version = 5;
  cloud.data = payload(library(SONG_B, 4));
  const held = gate();
  cloud.holdOn = { type: "read", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  engine.markDirty();
  held.release();
  await running;

  assert.equal(env.applied.length, 0);
  assert.equal(env.asks.length, 1);
  assert.deepEqual(env.local.library.ratings, { [SONG_A]: { overall: 3 } });
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 1 });
});

test("a change another tab saved while the cloud copy is read is not replaced either", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 }, answers: [null] });
  cloud.version = 5;
  cloud.data = payload(library(SONG_B, 4));
  const held = gate();
  cloud.holdOn = { type: "read", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  env.stored = { base: 2, dirty: true, edit: 0 };
  held.release();
  await running;

  assert.equal(env.applied.length, 0);
  assert.equal(env.asks.length, 1);
  assert.equal(cloud.writes().length, 0);
});

test("a change another tab saves while a write is in flight keeps the device dirty, and the next sync writes it", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.version = 2;
  const held = gate();
  cloud.holdOn = { type: "write", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  // Another tab saves an edit: the stored state changes, and this engine's markDirty is not called.
  env.stored = { base: 2, dirty: true, edit: 1 };
  held.release();
  await running;

  assert.deepEqual(env.stored, { base: 3, dirty: true, edit: 1 });

  await engine.syncNow();

  assert.equal(cloud.writes().length, 2);
  assert.deepEqual(env.stored, { base: 4, dirty: false, edit: 1 });
});

test("a change another tab saved and pushed while the cloud copy is read is not replaced by that older copy", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = payload(library(SONG_B, 4));
  const held = gate();
  cloud.holdOn = { type: "read", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  // The other tab edited and pushed: the device is clean again, and only the edit number shows the change.
  env.stored = { base: 6, dirty: false, edit: 1 };
  cloud.version = 6;
  held.release();
  await running;

  assert.equal(env.applied.length, 0);
  assert.deepEqual(env.stored, { base: 6, dirty: false, edit: 1 });
});

test("a change another tab saves while the merged library is written keeps the device dirty", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: ["merge"] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));
  const held = gate();
  cloud.holdOn = { type: "write", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  env.stored = { base: 2, dirty: true, edit: 1 };
  held.release();
  await running;

  assert.deepEqual(env.stored, { base: 5, dirty: true, edit: 1 });
});

test("a change on this page counts on from the edit number another tab stored", () => {
  const { engine, env } = setup({ stored: { base: 2, dirty: false, edit: 5 } });

  engine.markDirty();

  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 6 });
});

for (const [name, answers] of [["push", []], ["merge", ["merge"]]] as const) {
  test(`Reset everything during a ${name} write keeps the state forgotten, so the emptied library is not pushed`, async () => {
    const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 1 }, answers: [...answers] });
    cloud.version = name === "push" ? 2 : 4;
    cloud.data = payload(library(SONG_B, 4));
    const held = gate();
    cloud.holdOn = { type: "write", gate: held.promise };

    const running = engine.syncNow();
    await settle();
    env.stored = null;
    env.local = snapshot(emptyLibrary());
    held.release();
    await running;

    assert.equal(env.stored, null);
    const written = cloud.data;

    await engine.syncNow();

    assert.equal(cloud.writes().length, 1);
    assert.equal(cloud.data, written);
    assert.equal(payload(env.local.library), payload((JSON.parse(written) as { library: Library }).library));
  });
}

test("Reset everything during the first write of a device keeps the state forgotten", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3) });
  const held = gate();
  cloud.holdOn = { type: "write", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  env.stored = null;
  env.local = snapshot(emptyLibrary());
  held.release();
  await running;

  assert.equal(env.stored, null);
});

test("a heart given while the conflict dialog is open survives Merge and is pushed", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: ["merge"] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));
  env.duringAsk = () => {
    env.local = snapshot(setHearts(env.local.library, SONG_C, "overall", 5, 200));
    engine.markDirty();
  };

  await engine.syncNow();

  const expected = { [SONG_A]: { overall: 3 }, [SONG_B]: { overall: 4 }, [SONG_C]: { overall: 5 } };
  assert.deepEqual(env.local.library.ratings, expected);
  assert.deepEqual(cloud.writes().map((call) => (call.type === "write" ? call.data : "")), [payload(env.local.library)]);
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 1 });
});

test("nothing is applied or written before the owner chooses, and Decide later keeps everything and decides again on the next sync", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, answers: [null, "local"] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));
  let seen = { applied: -1, writes: -1 };
  env.duringAsk = () => {
    seen = { applied: env.applied.length, writes: cloud.writes().length };
  };

  await engine.syncNow();

  assert.deepEqual(seen, { applied: 0, writes: 0 });
  assert.equal(env.applied.length, 0);
  assert.equal(cloud.version, 4);
  assert.deepEqual(env.local.library.ratings, { [SONG_A]: { overall: 3 } });
  assert.equal(engine.status(), "Sync paused: choose Sync now to decide");

  await engine.syncNow();

  assert.equal(env.asks.length, 2);
  assert.equal(cloud.data, payload(local));
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 0 });
});

test("a sync asked for while the dialog is open does not open the dialog again after Decide later", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: [null] });
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));
  env.duringAsk = () => {
    void engine.syncNow();
    void engine.syncNow();
  };

  await engine.syncNow();
  await settle();

  assert.equal(env.asks.length, 1);
  assert.equal(cloud.calls.filter((call) => call.type === "status").length, 1);
});

test("a first sync of a device that holds only categories asks instead of replacing them, and pushes them to an empty cloud", async () => {
  const categoriesOnly: Library = { version: 1, categories: ["Workout"], ratings: {} };
  const full = setup({ local: categoriesOnly, answers: [null] });
  full.cloud.version = 3;
  full.cloud.data = payload(library(SONG_B, 4));
  await full.engine.syncNow();
  assert.equal(full.env.asks.length, 1);
  assert.equal(full.env.applied.length, 0);

  const empty = setup({ local: categoriesOnly });
  await empty.engine.syncNow();
  assert.equal(empty.cloud.writes().length, 1);
});

test("after Reset everything (state forgotten, empty library) the next sync pulls and never pushes an empty library", async () => {
  const { cloud, engine, env } = setup({ stored: { base: 6, dirty: false, edit: 0 } });
  cloud.version = 6;
  cloud.data = payload(library(SONG_B, 4));
  await engine.syncNow();
  assert.equal(cloud.writes().length, 0);

  env.stored = null;
  env.local = snapshot(emptyLibrary());
  await engine.syncNow();

  assert.equal(cloud.writes().length, 0);
  assert.deepEqual(env.local.library.ratings, { [SONG_B]: { overall: 4 } });
  assert.deepEqual(env.stored, { base: 6, dirty: false, edit: 0 });
});

test("a heart given while a push is in flight keeps the device dirty and is pushed by the timer", async () => {
  const { cloud, timers, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.version = 2;
  const held = gate();
  cloud.holdOn = { type: "write", gate: held.promise };

  const running = engine.syncNow();
  await settle();
  env.local = snapshot(setHearts(env.local.library, SONG_C, "overall", 5, 200));
  engine.markDirty();
  held.release();
  await running;

  assert.deepEqual(env.stored, { base: 3, dirty: true, edit: 1 });
  assert.equal(timers.pending.size, 1);

  timers.fireAll();
  await settle();

  assert.equal(cloud.writes().length, 2);
  assert.equal(cloud.data, payload(env.local.library));
  assert.deepEqual(env.stored, { base: 4, dirty: false, edit: 1 });
});

test("a pull never marks the device dirty or arms a push, so two engines on shared storage settle and stop", async () => {
  const cloud = new FakeCloud();
  cloud.version = 4;
  cloud.data = payload(library(SONG_B, 4));
  const shared: { state: SyncState | null } = { state: null };
  const make = () => {
    const timers = new FakeTimers();
    const local = { value: snapshot(emptyLibrary()) };
    const engine = createSyncEngine({
      request: (req) => cloud.request(req),
      sendOnClose: () => {},
      getSnapshot: () => local.value,
      applyRemote: (next) => {
        local.value = next;
      },
      askConflict: async () => null,
      canSync: () => true,
      loadState: () => shared.state,
      saveState: (next) => {
        shared.state = next;
      },
      now: () => START_MS,
      onStatus: () => {},
      setTimer: timers.set,
      clearTimer: timers.clear,
    });
    return { engine, timers, local };
  };
  const one = make();
  const two = make();

  await Promise.all([one.engine.syncNow(), two.engine.syncNow()]);
  one.timers.fireAll();
  two.timers.fireAll();
  one.engine.hide();
  two.engine.hide();
  await settle();

  assert.equal(cloud.writes().length, 0);
  assert.equal(one.timers.pending.size + two.timers.pending.size, 0);
  assert.deepEqual(shared.state, { base: 4, dirty: false, edit: 0 });
  assert.deepEqual(two.local.value.library.ratings, { [SONG_B]: { overall: 4 } });
});

test("two engines on shared storage that both push settle with one write and no loop", async () => {
  const cloud = new FakeCloud();
  cloud.version = 2;
  const shared: { state: SyncState | null } = { state: { base: 2, dirty: true, edit: 0 } };
  const lib = library(SONG_A, 3);
  const make = () =>
    createSyncEngine({
      request: (req) => cloud.request(req),
      sendOnClose: () => {},
      getSnapshot: () => snapshot(lib),
      applyRemote: () => {},
      askConflict: async () => null,
      canSync: () => true,
      loadState: () => shared.state,
      saveState: (next) => {
        shared.state = next;
      },
      now: () => START_MS,
      onStatus: () => {},
      setTimer: new FakeTimers().set,
    });
  const one = make();
  const two = make();

  await Promise.all([one.syncNow(), two.syncNow()]);

  assert.equal(cloud.version, 3);
  assert.equal(cloud.writes().filter((call) => call.type === "write" && call.expected === 2).length, 2);
  assert.deepEqual(shared.state, { base: 3, dirty: false, edit: 0 });
});

test("a request that never succeeds leaves one follow-up at most, however many triggers arrive", async () => {
  const { cloud, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 } });
  cloud.failOn = { type: "status", error: "no answer from the extension" };
  const held = gate();
  cloud.holdNext = held.promise;

  const running = engine.syncNow();
  for (let count = 0; count < 200; count += 1) {
    engine.focus();
    void engine.syncNow();
  }
  held.release();
  await running;
  await settle();

  assert.equal(cloud.calls.length, 2);
  assert.equal(engine.status(), `Sync failed: no answer from the extension ${RETRY}`);
});

test("the focus and visibility events of one tab switch start one sync", async () => {
  const { cloud, engine } = setup({ stored: { base: 0, dirty: false, edit: 0 } });
  const held = gate();
  cloud.holdNext = held.promise;

  engine.focus();
  engine.focus();
  held.release();
  await settle();

  assert.equal(cloud.calls.filter((call) => call.type === "status").length, 1);
});

test("a cloud copy in a newer format is neither applied nor overwritten", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: true, edit: 0 }, answers: ["local"] });
  cloud.version = 5;
  cloud.data = JSON.stringify({ format: 2, library: JSON.parse(payload(library(SONG_B, 4))).library });

  await engine.syncNow();

  assert.equal(engine.status(), "Cloud copy is from a newer version: update the extension");
  assert.equal(engine.canReplace(), false);
  assert.equal(env.applied.length, 0);
  assert.equal(cloud.writes().length, 0);

  const clean = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  clean.cloud.version = 5;
  clean.cloud.data = null;
  await clean.engine.syncNow();
  assert.equal(clean.env.applied.length, 0);
  assert.equal(clean.cloud.writes().length, 0);
});

test("an unreadable cloud copy can be replaced: the replace writes this device's copy on the version it read", async () => {
  const local = library(SONG_A, 3);
  const { cloud, engine, env } = setup({ local, stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = "not a payload";
  await engine.syncNow();
  assert.equal(engine.canReplace(), true);

  await engine.replaceCloud();

  assert.deepEqual(
    cloud.writes().map((call) => (call.type === "write" ? call.expected : -1)),
    [5],
  );
  assert.equal(cloud.version, 6);
  assert.equal(cloud.data, payload(local));
  assert.deepEqual(env.stored, { base: 6, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
  assert.equal(engine.canReplace(), false);
});

test("a newer cloud copy cannot be replaced: replaceCloud sends no request at all", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = JSON.stringify({ format: 2, library: {} });
  await engine.syncNow();
  assert.equal(engine.status(), "Cloud copy is from a newer version: update the extension");
  assert.equal(engine.canReplace(), false);

  const calls = cloud.calls.length;
  await engine.replaceCloud();

  assert.equal(cloud.calls.length, calls);
  assert.equal(cloud.writes().length, 0);
  assert.equal(env.applied.length, 0);
  assert.equal(engine.status(), "Cloud copy is from a newer version: update the extension");
});

test("a replace refused by another device says to try again and leaves the copy as the other device wrote it", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = "not a payload";
  await engine.syncNow();
  // Another device writes between the read and the write, so the replace is refused.
  cloud.otherWrite = payload(library(SONG_B, 4));

  await engine.replaceCloud();

  assert.equal(cloud.writes().length, 1);
  assert.equal(cloud.data, payload(library(SONG_B, 4)));
  assert.equal(engine.status(), "Cloud changed again, try Sync now");
  assert.equal(engine.canReplace(), false);
  assert.deepEqual(env.stored, { base: 2, dirty: false, edit: 0 });
});

test("a copy that parses again before the replace is not overwritten: a normal sync runs instead", async () => {
  const { cloud, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 5;
  cloud.data = "not a payload";
  await engine.syncNow();
  assert.equal(engine.canReplace(), true);
  // Another device repairs the copy before the owner replaces it.
  cloud.data = payload(library(SONG_B, 4));

  await engine.replaceCloud();

  assert.equal(cloud.writes().length, 0);
  assert.equal(env.applied.length, 1);
  assert.deepEqual(env.stored, { base: 5, dirty: false, edit: 0 });
  assert.equal(engine.status(), syncedText(START_MS));
  assert.equal(engine.canReplace(), false);
});

test("a failed push is not retried by a timer, and the status says when it is retried", async () => {
  const { cloud, timers, engine, env } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;
  cloud.failOn = { type: "write", error: "HTTP 500" };

  engine.markDirty();
  timers.fireAll();
  await settle();

  assert.equal(engine.status(), `Sync failed: HTTP 500 ${RETRY}`);
  assert.deepEqual(env.stored, { base: 2, dirty: true, edit: 1 });
  assert.equal(timers.pending.size, 0);
  const calls = cloud.calls.length;
  await settle();
  assert.equal(cloud.calls.length, calls);

  cloud.failOn = null;
  await engine.syncNow();
  assert.deepEqual(env.stored, { base: 3, dirty: false, edit: 1 });
});

test("markDirty writes no state while the library cannot be used", () => {
  const { timers, engine, env } = setup({ local: library(SONG_A, 3) });
  env.canSync = false;

  engine.markDirty();

  assert.equal(env.stored, null);
  assert.equal(timers.pending.size, 0);
});

test("the requests of one user action are counted: a burst of hearts sends none until the delay, then three", async () => {
  const { cloud, timers, engine } = setup({ local: library(SONG_A, 3), stored: { base: 2, dirty: false, edit: 0 } });
  cloud.version = 2;

  for (let count = 0; count < 20; count += 1) {
    engine.markDirty();
  }
  assert.equal(cloud.calls.length, 0);
  timers.fireAll();
  await settle();

  assert.deepEqual(cloud.calls.map((call) => call.type), ["status", "version", "write"]);
});
