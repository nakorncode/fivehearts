import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
  withAskBeforeClear,
} from "../src/settings.ts";
import type { Settings } from "../src/settings.ts";
import type { StorageLike } from "../src/library.ts";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = Object.assign({}, initial);
  return {
    data,
    getItem: (key: string) => (Object.hasOwn(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
}

test("the settings key is fivehearts.settings.v1", () => {
  assert.equal(SETTINGS_KEY, "fivehearts.settings.v1");
});

test("the default settings ask before clearing hearts", () => {
  assert.deepEqual(DEFAULT_SETTINGS, { askBeforeClear: true });
});

test("loadSettings returns the default when storage is blocked", () => {
  assert.deepEqual(loadSettings(throwingStorage()), { askBeforeClear: true });
});

test("loadSettings returns the default when the key is missing", () => {
  assert.deepEqual(loadSettings(memoryStorage()), { askBeforeClear: true });
});

test("loadSettings returns the default when the JSON is bad", () => {
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: "{not json" })), { askBeforeClear: true });
});

test("loadSettings returns the default when the value is not an object", () => {
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: "[1,2]" })), { askBeforeClear: true });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: "\"text\"" })), { askBeforeClear: true });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: "null" })), { askBeforeClear: true });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: "7" })), { askBeforeClear: true });
});

test("loadSettings returns the default when askBeforeClear is not a boolean", () => {
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: "no" }) })), {
    askBeforeClear: true,
  });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: 0 }) })), {
    askBeforeClear: true,
  });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: null }) })), {
    askBeforeClear: true,
  });
});

test("loadSettings returns the saved boolean, including false", () => {
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: false }) })), {
    askBeforeClear: false,
  });
  assert.deepEqual(loadSettings(memoryStorage({ [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: true }) })), {
    askBeforeClear: true,
  });
});

test("loadSettings ignores unknown fields", () => {
  const storage = memoryStorage({
    [SETTINGS_KEY]: JSON.stringify({ askBeforeClear: false, theme: "dark" }),
  });
  assert.deepEqual(loadSettings(storage), { askBeforeClear: false });
});

test("saveSettings writes the JSON under the settings key and returns true", () => {
  const storage = memoryStorage();
  const settings: Settings = { askBeforeClear: false };
  assert.equal(saveSettings(storage, settings), true);
  assert.deepEqual(JSON.parse(storage.data[SETTINGS_KEY]!), { askBeforeClear: false });
  assert.deepEqual(loadSettings(storage), { askBeforeClear: false });
});

test("saveSettings returns false and does not throw when storage refuses", () => {
  assert.equal(saveSettings(throwingStorage(), { askBeforeClear: true }), false);
});

test("withAskBeforeClear returns a new object with the field set and leaves the argument unchanged", () => {
  const settings: Settings = { askBeforeClear: true };
  const next = withAskBeforeClear(settings, false);
  assert.notEqual(next, settings);
  assert.deepEqual(next, { askBeforeClear: false });
  assert.deepEqual(settings, { askBeforeClear: true });
});
