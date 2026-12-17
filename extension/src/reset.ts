// Names the storage keys that a Danger reset deletes, and deletes them from a storage.
import { CATEGORY_KEY, STORAGE_KEY } from "./library.ts";
import { DETAILS_KEY } from "./details.ts";
import { PLAYS_KEY } from "./plays.ts";
import { ICONS_KEY } from "./icons.ts";
import { COLUMNS_KEY, ORDER_KEY, WIDTHS_KEY } from "./table-columns.ts";
import { SETTINGS_KEY } from "./settings.ts";
import { SYNC_STATE_KEY } from "./sync-engine.ts";

// The ten keys hold this device's ratings, categories, song details, play counts, category icons, column choice,
// column order, column widths, settings and sync state. The sync state is forgotten too, so the next sync pulls the
// cloud copy instead of pushing an empty library.
export const DEVICE_KEYS: readonly string[] = [
  STORAGE_KEY,
  CATEGORY_KEY,
  DETAILS_KEY,
  PLAYS_KEY,
  ICONS_KEY,
  COLUMNS_KEY,
  ORDER_KEY,
  WIDTHS_KEY,
  SETTINGS_KEY,
  SYNC_STATE_KEY,
];

// The two keys the removed browser sync left on this device: its on or off flag and its merge base.
export const SYNC_FLAG_LEFTOVER_KEY = "fivehearts.sync.v1";
export const SYNC_BASE_LEFTOVER_KEY = "fivehearts.syncbase.v1";

export function clearDevice(storage: { removeItem(key: string): void }): void {
  for (const key of DEVICE_KEYS) {
    storage.removeItem(key);
  }
}

// Removes the two leftover sync keys and nothing else. A null storage does nothing.
export function clearSyncLeftovers(storage: { removeItem(key: string): void } | null): void {
  if (storage === null) {
    return;
  }
  storage.removeItem(SYNC_FLAG_LEFTOVER_KEY);
  storage.removeItem(SYNC_BASE_LEFTOVER_KEY);
}

// The text the owner types to confirm each reset. The match is exact and case-sensitive.
export const EVERYTHING_PHRASE = "delete everything";
export const VIEWS_PHRASE = "delete views";

// True only when the typed answer equals the phrase exactly: same letters, lowercase, no extra spaces. A null answer
// means Cancel.
export function typedMatches(answer: string | null, phrase: string): boolean {
  if (answer === null) {
    return false;
  }
  return answer === phrase;
}
