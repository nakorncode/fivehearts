// This device's play counts: how many times each song was played here, and when it was last played. Pure except for storage calls.
import { isPlainObject } from "./library.ts";

export const PLAYS_KEY = "fivehearts.plays.v1";

export type Play = { total: number; last: number };
export type PlaysMap = Record<string, Play>;

// Returns an empty map for a missing or wrong-shaped text. Bad entries are dropped.
function parsePlays(raw: string | null): PlaysMap {
  const map: PlaysMap = {};
  if (raw === null) {
    return map;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return map;
  }
  if (!isPlainObject(parsed)) {
    return map;
  }
  for (const videoId of Object.keys(parsed)) {
    const entry = parsed[videoId];
    if (videoId === "__proto__" || !isPlainObject(entry)) {
      continue;
    }
    if (typeof entry.total !== "number" || !Number.isFinite(entry.total) || typeof entry.last !== "number" || !Number.isFinite(entry.last)) {
      continue;
    }
    map[videoId] = { total: entry.total, last: entry.last };
  }
  return map;
}

// Returns an empty map for a missing, unreadable or wrong-shaped value. Bad entries are dropped.
export function loadPlays(storage: Storage | null): PlaysMap {
  if (storage === null) {
    return {};
  }
  let raw: string | null;
  try {
    raw = storage.getItem(PLAYS_KEY);
  } catch (error) {
    return {};
  }
  return parsePlays(raw);
}

// Adds one play for the song. The stored map is read again first, so a count written by another tab is kept.
// Returns false, and writes nothing, when there is no storage, the id is unusable, or the read or the write throws.
// A failed read is not treated as an empty map, because the write after it would erase the stored counts.
export function countPlay(storage: Storage | null, videoId: string, now: number): boolean {
  if (storage === null || videoId === "" || videoId === "__proto__") {
    return false;
  }
  let raw: string | null;
  try {
    raw = storage.getItem(PLAYS_KEY);
  } catch (error) {
    return false;
  }
  const map = parsePlays(raw);
  const total = Object.hasOwn(map, videoId) ? map[videoId]!.total : 0;
  map[videoId] = { total: total + 1, last: now };
  try {
    storage.setItem(PLAYS_KEY, JSON.stringify(map));
  } catch (error) {
    return false;
  }
  return true;
}

// Removes every play count. Returns false when there is no storage or the removal throws; true otherwise.
export function resetPlays(storage: Storage | null): boolean {
  if (storage === null) {
    return false;
  }
  try {
    storage.removeItem(PLAYS_KEY);
  } catch (error) {
    return false;
  }
  return true;
}

// The count rule. A play is a change to a different song. The first song seen is not counted, because the page
// does not know when it started.
export function sample(seen: string | undefined, playing: string | null): { seen: string | undefined; play: string | null } {
  if (playing === null) {
    return { seen, play: null };
  }
  if (seen === undefined) {
    return { seen: playing, play: null };
  }
  if (playing === seen) {
    return { seen, play: null };
  }
  return { seen: playing, play: playing };
}

// The local calendar date as YYYY-MM-DD, or "" when there is no last play time.
export function lastPlayedText(last: number): string {
  if (!Number.isFinite(last) || last <= 0) {
    return "";
  }
  const date = new Date(last);
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
