// The sync engine: decides when a sync runs and performs it. Each sync asks the service worker for the cloud
// state (through the bridge), applies the pure rules from sync-rules.ts, and writes the result. The page wires
// the device state in through the dependencies below; the engine never touches the page or the token.
import type { ReadReply, Reply, Request, StatusReply, VersionReply, WriteReply } from "./sync-protocol.ts";
import {
  createPushScheduler,
  decide,
  dueForFocusPull,
  makePayload,
  parsePayload,
  resolveConflict,
  type Choice,
  type Snapshot,
} from "./sync-rules.ts";
import { songCount, type ConflictInfo } from "./sync-dialog.ts";

// The device's sync state: the cloud version this device last synced (its base) and whether it has changes since.
export const SYNC_STATE_KEY = "fivehearts.syncstate.v1";
// `edit` counts the changes saved to the storage by any tab, so that a change made by another tab during a write is seen.
export type SyncState = { base: number; dirty: boolean; edit: number };

// A stored state that is not an object with a whole-number base and a boolean dirty flag is treated as absent.
export function parseSyncState(value: unknown): SyncState | null {
  if (typeof value !== "string") {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    return null;
  }
  if (parsed === null || typeof parsed !== "object") {
    return null;
  }
  const { base, dirty, edit } = parsed as { base?: unknown; dirty?: unknown; edit?: unknown };
  if (typeof base !== "number" || !Number.isSafeInteger(base) || base < 0 || typeof dirty !== "boolean") {
    return null;
  }
  // A state saved before the counter existed, or with a counter that is not usable, counts from 0.
  const counted = typeof edit === "number" && Number.isSafeInteger(edit) && edit >= 0 ? edit : 0;
  return { base, dirty, edit: counted };
}

export type SyncEngineDeps = {
  request(req: Request): Promise<Reply>;
  getSnapshot(): Snapshot;
  // Replaces the page's library and settings and saves them. It does not mark the engine dirty.
  applyRemote(snapshot: Snapshot): void;
  askConflict(info: ConflictInfo): Promise<Choice | null>;
  // False while the library could not be loaded: the engine then does nothing and sends nothing.
  canSync(): boolean;
  // Read fresh on every sync, because other tabs of the browser share the stored state.
  loadState(): SyncState | null;
  saveState(state: SyncState): void;
  now(): number;
  // Called only when the status text changes.
  onStatus(): void;
  // Scheduler overrides, for tests. The defaults are the browser's timers and PUSH_DELAY_MS.
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  delayMs?: number;
};

export type SyncEngine = {
  markDirty(): void;
  start(): void;
  focus(): void;
  hide(): void;
  syncNow(): Promise<void>;
  status(): string;
};

const NOT_STARTED = "Sync not started";
const SYNCING = "Syncing...";
const OFF = "Sync is off";
const UNREADABLE = "Cloud copy is unreadable or from a newer version";
const BLOCKED = "Sync stopped: the saved ratings could not be read";
// Said after every failure, because a failed sync is not retried by a timer: only a trigger starts the next one.
const RETRY = "retries on the next change or Sync now";
const PAUSED = "Sync paused: choose Sync now to decide";
const AGAIN = "Cloud changed again, try Sync now";
// A push that another device beats is decided again, at most twice more.
const MAX_ATTEMPTS = 3;

function failureText(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `Sync failed: ${message} (${RETRY})`;
}

// The local time of an instant as HH:MM, zero padded.
function clockText(ms: number): string {
  const when = new Date(ms);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${pad(when.getHours())}:${pad(when.getMinutes())}`;
}

export function createSyncEngine(deps: SyncEngineDeps): SyncEngine {
  let text = NOT_STARTED;
  let busy = false;
  // Set by a call made while a sync runs: one more sync runs after the current one ends.
  let again = false;
  // Set when the owner chose Decide later: a call made while the dialog was open must not ask again at once.
  let declined = false;
  let lastPullAt: number | null = null;

  function setStatus(next: string): void {
    if (next !== text) {
      text = next;
      deps.onStatus();
    }
  }

  function syncedText(): string {
    return `Synced ${clockText(deps.now())}`;
  }

  // The stored state, or for a device with none: base 0, and dirty when it already holds hearts or categories,
  // so that a first sync never replaces them silently.
  function readState(): SyncState {
    const saved = deps.loadState();
    if (saved !== null) {
      return saved;
    }
    const library = deps.getSnapshot().library;
    return { base: 0, dirty: songCount(library) > 0 || library.categories.length > 0, edit: 0 };
  }

  // Records a finished write; before is the stored state when the write began. A state that was stored then and is
  // gone now was forgotten by Reset everything: it stays forgotten, so that the next sync pulls the cloud copy
  // instead of pushing the emptied library.
  function saveWritten(base: number, before: SyncState | null): void {
    const current = deps.loadState();
    if (before !== null && current === null) {
      return;
    }
    const edit = current?.edit ?? 0;
    deps.saveState({ base, dirty: edit !== (before?.edit ?? 0), edit });
  }

  // Asks the service worker. A failure reply sets the failure status and returns null.
  async function ask<T extends Reply>(req: Request): Promise<T | null> {
    const reply = await deps.request(req);
    if (reply.ok === false) {
      setStatus(`Sync failed: ${reply.error} (${RETRY})`);
      return null;
    }
    return reply as T;
  }

  // Returns true when this device changed while the cloud copy was read, so the decision must run again.
  async function pull(): Promise<boolean> {
    const mark = readState().edit;
    const read = await ask<ReadReply>({ type: "read" });
    if (read === null) {
      return false;
    }
    const cloud = parsePayload(read.data);
    if (cloud === null) {
      setStatus(UNREADABLE);
      return false;
    }
    // A change made here or in another tab during the read must not be replaced by the cloud copy.
    const current = readState();
    if (current.edit !== mark || current.dirty) {
      return true;
    }
    deps.applyRemote(cloud);
    deps.saveState({ base: read.version, dirty: false, edit: current.edit });
    setStatus(syncedText());
    return false;
  }

  // Returns true when another device wrote first, so the decision must run again.
  async function push(version: number): Promise<boolean> {
    const before = deps.loadState();
    const write = await ask<WriteReply>({ type: "write", expected: version, data: makePayload(deps.getSnapshot()) });
    if (write === null) {
      return false;
    }
    if (!write.written) {
      return true;
    }
    saveWritten(version + 1, before);
    setStatus(syncedText());
    return false;
  }

  async function conflict(): Promise<void> {
    const read = await ask<ReadReply>({ type: "read" });
    if (read === null) {
      return;
    }
    const cloud = parsePayload(read.data);
    if (cloud === null) {
      setStatus(UNREADABLE);
      return;
    }
    const shown = deps.getSnapshot();
    const choice = await deps.askConflict({
      localSongs: songCount(shown.library),
      cloudSongs: songCount(cloud.library),
      cloudTime: read.time,
      cloudBy: read.by,
    });
    if (choice === null) {
      declined = true;
      setStatus(PAUSED);
      return;
    }
    // The library is read again, because a change made while the dialog was open must not be lost by Merge or Keep.
    const before = deps.loadState();
    const local = deps.getSnapshot();
    const result = resolveConflict(choice, local, cloud);
    deps.applyRemote(result.snapshot);
    if (!result.push) {
      deps.saveState({ base: read.version, dirty: false, edit: readState().edit });
      setStatus(syncedText());
      return;
    }
    const write = await ask<WriteReply>({
      type: "write",
      expected: read.version,
      data: makePayload(result.snapshot),
    });
    if (write === null) {
      return;
    }
    if (!write.written) {
      // The device stays dirty, so the next sync decides again.
      setStatus(AGAIN);
      return;
    }
    saveWritten(read.version + 1, before);
    setStatus(syncedText());
  }

  // One read of the cloud version and the decision it leads to. Returns true when the decision must run again.
  async function decideOnce(): Promise<boolean> {
    const version = await ask<VersionReply>({ type: "version" });
    if (version === null) {
      return false;
    }
    lastPullAt = deps.now();
    const state = readState();
    const decision = decide(state.base, state.dirty, version.version);
    if (decision === "none") {
      setStatus(syncedText());
      return false;
    }
    if (decision === "pull") {
      return pull();
    }
    if (decision === "push") {
      return push(version.version);
    }
    await conflict();
    return false;
  }

  async function runOnce(): Promise<void> {
    if (!deps.canSync()) {
      setStatus(BLOCKED);
      return;
    }
    setStatus(SYNCING);
    const status = await ask<StatusReply>({ type: "status" });
    if (status === null) {
      return;
    }
    if (!status.configured) {
      setStatus(OFF);
      return;
    }
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      if (!(await decideOnce())) {
        return;
      }
    }
    setStatus(AGAIN);
  }

  async function syncNow(): Promise<void> {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      do {
        again = false;
        declined = false;
        await runOnce();
      } while (again && !declined);
    } catch (error) {
      setStatus(failureText(error));
    } finally {
      busy = false;
    }
  }

  // Each change restarts the delay; the run after the delay is a sync.
  const scheduler = createPushScheduler({
    delayMs: deps.delayMs,
    run: () => {
      void syncNow();
    },
    setTimer: deps.setTimer,
    clearTimer: deps.clearTimer,
  });

  return {
    markDirty() {
      try {
        if (!deps.canSync()) {
          return;
        }
        const current = readState();
        deps.saveState({ base: current.base, dirty: true, edit: current.edit + 1 });
        scheduler.touch();
      } catch (error) {
        setStatus(failureText(error));
      }
    },
    start() {
      void syncNow();
    },
    focus() {
      if (dueForFocusPull(lastPullAt, deps.now())) {
        // Taken now, so that the focus and visibility events of one tab switch start one sync, not two.
        lastPullAt = deps.now();
        void syncNow();
      }
    },
    hide() {
      scheduler.flush();
    },
    syncNow,
    status() {
      return text;
    },
  };
}
