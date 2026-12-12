// Names the storage keys that a Danger reset deletes, and deletes them from a storage.
import { CATEGORY_KEY, STORAGE_KEY } from "./library.ts";
import { DETAILS_KEY } from "./details.ts";
import { SYNC_BASE_KEY } from "./syncer.ts";

// The four keys hold this device's ratings, categories, song details and sync base. The sync on or off key
// and the browser's synced copy are not touched.
export const DEVICE_KEYS: readonly string[] = [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, SYNC_BASE_KEY];

export function clearDevice(storage: { removeItem(key: string): void }): void {
  for (const key of DEVICE_KEYS) {
    storage.removeItem(key);
  }
}
