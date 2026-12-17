import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEVICE_KEYS,
  EVERYTHING_PHRASE,
  SYNC_BASE_LEFTOVER_KEY,
  SYNC_FLAG_LEFTOVER_KEY,
  VIEWS_PHRASE,
  clearDevice,
  clearSyncLeftovers,
  typedMatches,
} from "../src/reset.ts";
import { CATEGORY_KEY, STORAGE_KEY } from "../src/library.ts";
import { DETAILS_KEY } from "../src/details.ts";
import { PLAYS_KEY } from "../src/plays.ts";
import { ICONS_KEY } from "../src/icons.ts";
import { COLUMNS_KEY, ORDER_KEY, WIDTHS_KEY } from "../src/table-columns.ts";
import { SETTINGS_KEY } from "../src/settings.ts";
import { SYNC_STATE_KEY } from "../src/sync-engine.ts";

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

test("clearDevice removes the ten device keys and keeps other keys", () => {
  const storage = new MemoryStorage();
  for (const key of [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, PLAYS_KEY, ICONS_KEY, COLUMNS_KEY, ORDER_KEY, WIDTHS_KEY, SETTINGS_KEY, SYNC_STATE_KEY]) {
    storage.setItem(key, "{}");
  }
  storage.setItem("unrelated.key", "keep");

  clearDevice(storage);

  for (const key of [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, PLAYS_KEY, ICONS_KEY, COLUMNS_KEY, ORDER_KEY, WIDTHS_KEY, SETTINGS_KEY, SYNC_STATE_KEY]) {
    assert.equal(storage.getItem(key), null);
  }
  assert.equal(storage.getItem("unrelated.key"), "keep");
  assert.equal(storage.items.size, 1);
});

test("clearDevice removes the column order key, the column widths key and the settings key", () => {
  const storage = new MemoryStorage();
  storage.setItem(ORDER_KEY, JSON.stringify(["artist", "song"]));
  storage.setItem(WIDTHS_KEY, JSON.stringify({ title: 300 }));
  storage.setItem(SETTINGS_KEY, JSON.stringify({ askBeforeClearing: true }));

  clearDevice(storage);

  assert.equal(storage.getItem(ORDER_KEY), null);
  assert.equal(storage.getItem(WIDTHS_KEY), null);
  assert.equal(storage.getItem(SETTINGS_KEY), null);
});

test("clearDevice removes the category icon key and the column choice key", () => {
  const storage = new MemoryStorage();
  storage.setItem(ICONS_KEY, JSON.stringify({ Calm: "bolt" }));
  storage.setItem(COLUMNS_KEY, JSON.stringify(["artist"]));

  clearDevice(storage);

  assert.equal(storage.getItem(ICONS_KEY), null);
  assert.equal(storage.getItem(COLUMNS_KEY), null);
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

test("DEVICE_KEYS lists the library, category, details, plays, icon, column, column order, column width, settings and sync state keys by value", () => {
  assert.deepEqual(DEVICE_KEYS, [
    "fivehearts.library.v1",
    "fivehearts.category.v1",
    "fivehearts.details.v1",
    "fivehearts.plays.v1",
    "fivehearts.icons.v1",
    "fivehearts.columns.v1",
    "fivehearts.columnorder.v1",
    "fivehearts.columnwidths.v1",
    "fivehearts.settings.v1",
    "fivehearts.syncstate.v1",
  ]);
});

test("the sync state key holds the exact string, so Reset everything forgets the sync base", () => {
  assert.equal(SYNC_STATE_KEY, "fivehearts.syncstate.v1");
  assert.equal(DEVICE_KEYS.includes(SYNC_STATE_KEY), true);
});

test("the leftover sync keys hold the exact strings the removed sync used", () => {
  assert.equal(SYNC_FLAG_LEFTOVER_KEY, "fivehearts.sync.v1");
  assert.equal(SYNC_BASE_LEFTOVER_KEY, "fivehearts.syncbase.v1");
});

test("clearSyncLeftovers removes both leftover sync keys and keeps the device keys", () => {
  const storage = new MemoryStorage();
  storage.setItem(SYNC_FLAG_LEFTOVER_KEY, "1");
  storage.setItem(SYNC_BASE_LEFTOVER_KEY, "{}");
  for (const key of DEVICE_KEYS) {
    storage.setItem(key, "{}");
  }
  storage.setItem("unrelated.key", "keep");

  clearSyncLeftovers(storage);

  assert.equal(storage.getItem(SYNC_FLAG_LEFTOVER_KEY), null);
  assert.equal(storage.getItem(SYNC_BASE_LEFTOVER_KEY), null);
  for (const key of DEVICE_KEYS) {
    assert.equal(storage.getItem(key), "{}");
  }
  assert.equal(storage.getItem("unrelated.key"), "keep");
  assert.equal(storage.items.size, DEVICE_KEYS.length + 1);
});

test("clearSyncLeftovers on empty storage does not throw and leaves it empty", () => {
  const storage = new MemoryStorage();

  assert.doesNotThrow(() => clearSyncLeftovers(storage));

  assert.equal(storage.items.size, 0);
});

test("clearSyncLeftovers with null storage does nothing and does not throw", () => {
  assert.doesNotThrow(() => clearSyncLeftovers(null));
});

test("typedMatches returns false when the answer is null, as after Cancel", () => {
  assert.equal(typedMatches(null, EVERYTHING_PHRASE), false);
  assert.equal(typedMatches(null, VIEWS_PHRASE), false);
});

test("typedMatches returns false for an empty answer", () => {
  assert.equal(typedMatches("", EVERYTHING_PHRASE), false);
  assert.equal(typedMatches("   ", VIEWS_PHRASE), false);
});

test("typedMatches returns false for a different text", () => {
  assert.equal(typedMatches("yes", EVERYTHING_PHRASE), false);
  assert.equal(typedMatches("delete", VIEWS_PHRASE), false);
});

test("typedMatches is case-sensitive and returns false for the phrase in upper case", () => {
  assert.equal(typedMatches("DELETE EVERYTHING", EVERYTHING_PHRASE), false);
  assert.equal(typedMatches("DELETE VIEWS", VIEWS_PHRASE), false);
});

test("typedMatches returns true for the exact phrase", () => {
  assert.equal(typedMatches("delete everything", EVERYTHING_PHRASE), true);
  assert.equal(typedMatches("delete views", VIEWS_PHRASE), true);
});

test("typedMatches refuses the phrase with spaces around it", () => {
  assert.equal(typedMatches("  delete everything  ", EVERYTHING_PHRASE), false);
  assert.equal(typedMatches("\tdelete views ", VIEWS_PHRASE), false);
});

test("typedMatches returns false for each phrase typed against the other one", () => {
  assert.equal(typedMatches("delete views", EVERYTHING_PHRASE), false);
  assert.equal(typedMatches("delete everything", VIEWS_PHRASE), false);
});

test("the phrase constants hold the exact English text", () => {
  assert.equal(EVERYTHING_PHRASE, "delete everything");
  assert.equal(VIEWS_PHRASE, "delete views");
});
