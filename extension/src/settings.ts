// Device settings. Only one setting for now: askBeforeClear, on by default. It lives on this device only;
// it is not part of the library file.

import type { StorageLike } from "./library.ts";

export const SETTINGS_KEY = "fivehearts.settings.v1";

export type Settings = { askBeforeClear: boolean };

export const DEFAULT_SETTINGS: Settings = { askBeforeClear: true };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Reads the device settings. Blocked storage, a missing key, bad JSON and a non-object give the defaults;
// a field that is not a boolean gives its default; unknown fields are ignored.
export function loadSettings(storage: StorageLike): Settings {
  let text: string | null;
  try {
    text = storage.getItem(SETTINGS_KEY);
  } catch (error) {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  if (typeof text !== "string") {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  if (!isRecord(parsed)) {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  const askBeforeClear = parsed.askBeforeClear;
  return {
    askBeforeClear: typeof askBeforeClear === "boolean" ? askBeforeClear : DEFAULT_SETTINGS.askBeforeClear,
  };
}

// Returns false instead of throwing when storage refuses the write.
export function saveSettings(storage: StorageLike, settings: Settings): boolean {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    return false;
  }
}

// Returns a new settings object with askBeforeClear set. The argument is not changed.
export function withAskBeforeClear(settings: Settings, value: boolean): Settings {
  return Object.assign({}, settings, { askBeforeClear: value });
}
