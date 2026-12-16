// Pure sync rules: which way to sync, how a conflict is resolved, the payload shape, and the push delay.

import { exportText, isPlainObject, mergeLibrary, parseImport } from "./library.ts";
import type { Library } from "./library.ts";
import { DEFAULT_SETTINGS } from "./settings.ts";
import type { Settings } from "./settings.ts";

export type Decision = "none" | "push" | "pull" | "conflict";

// base is the cloud version this device last synced; dirty means this device has changes since then.
export function decide(base: number, dirty: boolean, cloudVersion: number): Decision {
  // An unreadable version never leads to a write.
  if (!Number.isFinite(base) || !Number.isFinite(cloudVersion)) {
    return "none";
  }
  // The cloud is still at the base: only this device may have changed.
  if (cloudVersion === base) {
    return dirty ? "push" : "none";
  }
  // The cloud moved on: take it, unless this device also has changes.
  if (cloudVersion > base) {
    return dirty ? "conflict" : "pull";
  }
  // The cloud is behind the base. Emptied: this device's copy is written back. Reset and then written by
  // another device: that copy is not overwritten before the owner chooses.
  return cloudVersion === 0 ? "push" : "conflict";
}

export type Choice = "merge" | "cloud" | "local";

export type Snapshot = { library: Library; settings: Settings };

// Returns a new snapshot and whether to push it; neither argument is changed.
export function resolveConflict(choice: Choice, local: Snapshot, cloud: Snapshot): { snapshot: Snapshot; push: boolean } {
  if (choice === "merge") {
    // Keeps this device's hearts and adds what only the cloud has; the settings stay this device's.
    return {
      snapshot: copy({ library: mergeLibrary(local.library, cloud.library).library, settings: local.settings }),
      push: true,
    };
  }
  if (choice === "cloud") {
    return { snapshot: copy(cloud), push: false };
  }
  return { snapshot: copy(local), push: true };
}

// A deep copy, so that a caller can change the result without changing the inputs.
function copy(snapshot: Snapshot): Snapshot {
  return structuredClone({ library: snapshot.library, settings: snapshot.settings });
}

// The text stored in the cloud: the library in its export shape, and the synced settings.
export function makePayload(snapshot: Snapshot): string {
  return JSON.stringify({
    format: 1,
    library: JSON.parse(exportText(snapshot.library)),
    settings: { askBeforeClear: snapshot.settings.askBeforeClear },
  });
}

// Keeps only well-formed entries, so that later code never meets an odd nested value.
function cleanDates(value: unknown): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  if (!isPlainObject(value)) {
    return out;
  }
  for (const songId of Object.keys(value)) {
    const song = value[songId];
    if (songId === "__proto__" || !isPlainObject(song)) {
      continue;
    }
    const kept: Record<string, number> = {};
    for (const category of Object.keys(song)) {
      const when = song[category];
      if (category !== "__proto__" && typeof when === "number" && Number.isFinite(when) && when >= 1) {
        kept[category] = Math.floor(when);
      }
    }
    if (Object.keys(kept).length > 0) {
      out[songId] = kept;
    }
  }
  return out;
}

function cleanLibrary(library: Library): Library {
  const ratings: Library["ratings"] = {};
  for (const [songId, song] of Object.entries(cleanDates(library.ratings))) {
    const kept: Record<string, number> = {};
    for (const [category, level] of Object.entries(song)) {
      if (level <= 5) {
        kept[category] = level;
      }
    }
    if (Object.keys(kept).length > 0) {
      ratings[songId] = kept;
    }
  }
  const loved = cleanDates(library.loved);
  const changed = cleanDates(library.changed);
  return {
    version: 1,
    categories: library.categories.slice(),
    ratings,
    ...(Object.keys(loved).length > 0 ? { loved } : {}),
    ...(Object.keys(changed).length > 0 ? { changed } : {}),
  };
}

// Returns null for anything that is not a payload from makePayload; bad settings fall back to the defaults.
export function parsePayload(text: unknown): Snapshot | null {
  if (typeof text !== "string") {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return null;
  }
  if (!isPlainObject(parsed) || parsed.format !== 1) {
    return null;
  }
  const imported = parseImport(JSON.stringify(parsed.library));
  if (imported.error !== null || imported.library === null) {
    return null;
  }
  const library = cleanLibrary(imported.library);
  const rawSettings = parsed.settings;
  const askBeforeClear =
    isPlainObject(rawSettings) && typeof rawSettings.askBeforeClear === "boolean"
      ? rawSettings.askBeforeClear
      : DEFAULT_SETTINGS.askBeforeClear;
  return { library, settings: { askBeforeClear } };
}

// True only for a copy that a newer version of the extension wrote: its format, or the version of its library, is a
// number above 1.
export function isNewerPayload(text: unknown): boolean {
  if (typeof text !== "string") {
    return false;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return false;
  }
  if (!isPlainObject(parsed)) {
    return false;
  }
  const newer = (value: unknown): boolean => typeof value === "number" && value > 1;
  return newer(parsed.format) || (isPlainObject(parsed.library) && newer(parsed.library.version));
}

// A change is pushed this long after the last change of a burst.
export const PUSH_DELAY_MS = 30000;
// The tab pulls again on focus when the last pull is at least this old.
export const FOCUS_PULL_MS = 5 * 60 * 1000;

export function dueForFocusPull(lastPullAt: number | null, now: number): boolean {
  return lastPullAt === null || now - lastPullAt >= FOCUS_PULL_MS;
}

export type PushScheduler = {
  touch(): void;
  flush(): void;
  cancel(): void;
  pending(): boolean;
};

// Each touch restarts the timer, so a burst of changes becomes one run. flush runs a pending run now.
export function createPushScheduler(options: {
  delayMs?: number;
  run: () => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}): PushScheduler {
  const delayMs = options.delayMs ?? PUSH_DELAY_MS;
  const setTimer = options.setTimer ?? ((fn: () => void, ms: number) => globalThis.setTimeout(fn, ms));
  const clearTimer = options.clearTimer ?? ((handle: unknown) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>));
  let armed = false;
  let handle: unknown;
  // A timer from an earlier touch is ignored even if its clear did not stop it.
  let generation = 0;

  function disarm(): void {
    generation += 1;
    if (armed) {
      clearTimer(handle);
    }
    armed = false;
  }

  return {
    touch() {
      disarm();
      const mine = generation;
      armed = true;
      handle = setTimer(() => {
        if (mine !== generation) {
          return;
        }
        armed = false;
        options.run();
      }, delayMs);
    },
    flush() {
      if (!armed) {
        return;
      }
      disarm();
      options.run();
    },
    cancel() {
      disarm();
    },
    pending() {
      return armed;
    },
  };
}
