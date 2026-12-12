import { test } from "node:test";
import assert from "node:assert/strict";
import { DEVICE_KEYS, clearDevice } from "../src/reset.ts";
import { CATEGORY_KEY, STORAGE_KEY } from "../src/library.ts";
import { DETAILS_KEY } from "../src/details.ts";
import { SYNC_BASE_KEY, SYNC_ON_KEY } from "../src/syncer.ts";

class MemoryStorage {
  items = new Map<string, string>();

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }
}

test("clearDevice removes the four device keys and keeps the sync on key and other keys", () => {
  const storage = new MemoryStorage();
  for (const key of [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, SYNC_BASE_KEY]) {
    storage.setItem(key, "{}");
  }
  storage.setItem(SYNC_ON_KEY, "1");
  storage.setItem("unrelated.key", "keep");

  clearDevice(storage);

  for (const key of DEVICE_KEYS) {
    assert.equal(storage.getItem(key), null);
  }
  assert.equal(storage.getItem(SYNC_ON_KEY), "1");
  assert.equal(storage.getItem("unrelated.key"), "keep");
  assert.equal(storage.items.size, 2);
});

test("clearDevice on empty storage does not throw and leaves it empty", () => {
  const storage = new MemoryStorage();

  assert.doesNotThrow(() => clearDevice(storage));

  assert.equal(storage.items.size, 0);
});

test("DEVICE_KEYS lists the library, category, details and sync base keys by value", () => {
  assert.deepEqual(DEVICE_KEYS, [
    "fivehearts.library.v1",
    "fivehearts.category.v1",
    "fivehearts.details.v1",
    "fivehearts.syncbase.v1",
  ]);
});
