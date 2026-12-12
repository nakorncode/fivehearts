// Names the storage keys that a Danger reset deletes, and deletes them from a storage.
import { CATEGORY_KEY, STORAGE_KEY } from "./library.ts";
import { DETAILS_KEY } from "./details.ts";
import { PLAYS_KEY } from "./plays.ts";
import { SYNC_BASE_KEY } from "./syncer.ts";

// The five keys hold this device's ratings, categories, song details, sync base and play counts. The sync on or
// off key and the browser's synced copy are not touched.
export const DEVICE_KEYS: readonly string[] = [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, SYNC_BASE_KEY, PLAYS_KEY];

export function clearDevice(storage: { removeItem(key: string): void }): void {
  for (const key of DEVICE_KEYS) {
    storage.removeItem(key);
  }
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
