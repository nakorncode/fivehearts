import { test } from "node:test";
import assert from "node:assert/strict";
import { DEVICE_KEYS, clearDevice } from "../src/reset.ts";
import { CATEGORY_KEY, STORAGE_KEY } from "../src/library.ts";
import { DETAILS_KEY } from "../src/details.ts";
import { PLAYS_KEY } from "../src/plays.ts";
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

test("clearDevice removes the five device keys and keeps the sync on key and other keys", () => {
  const storage = new MemoryStorage();
  for (const key of [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, SYNC_BASE_KEY, PLAYS_KEY]) {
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

test("clearDevice removes the play counts", () => {
  const storage = new MemoryStorage();
  storage.setItem(PLAYS_KEY, "{}");

  clearDevice(storage);

  assert.equal(storage.getItem(PLAYS_KEY), null);
});

test("clearDevice on empty storage does not throw and leaves it empty", () => {
  const storage = new MemoryStorage();

  assert.doesNotThrow(() => clearDevice(storage));

  assert.equal(storage.items.size, 0);
});

test("DEVICE_KEYS lists the library, category, details, sync base and plays keys by value", () => {
  assert.deepEqual(DEVICE_KEYS, [
    "fivehearts.library.v1",
    "fivehearts.category.v1",
    "fivehearts.details.v1",
    "fivehearts.syncbase.v1",
    "fivehearts.plays.v1",
  ]);
});
