// The title, artist and album of each song, kept under their own key outside the library. Pure except for storage calls.
import { isPlainObject } from "./library.ts";

export const DETAILS_KEY = "fivehearts.details.v1";

export type Details = { title: string; artist: string; album: string };
export type DetailsMap = Record<string, Details>;

// A field that is not a string reads as empty.
const text = (value: unknown): string => (typeof value === "string" ? value : "");

// Returns an empty map for a missing, unreadable or wrong-shaped value. Bad entries are dropped.
export function loadDetails(storage: Storage | null): DetailsMap {
  const map: DetailsMap = {};
  if (storage === null) {
    return map;
  }
  let raw: string | null;
  try {
    raw = storage.getItem(DETAILS_KEY);
  } catch (error) {
    return map;
  }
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
    map[videoId] = { title: text(entry.title), artist: text(entry.artist), album: text(entry.album) };
  }
  return map;
}

// Returns false when there is no storage or the write throws; true otherwise.
export function saveDetails(storage: Storage | null, map: DetailsMap): boolean {
  if (storage === null) {
    return false;
  }
  try {
    storage.setItem(DETAILS_KEY, JSON.stringify(map));
  } catch (error) {
    return false;
  }
  return true;
}

// Returns a new map; the arguments are not changed. A fetched field that is empty keeps the stored one.
export function mergeDetails(
  map: DetailsMap,
  items: Array<{ videoId: string; title: string; artist: string; album: string }>,
): DetailsMap {
  const merged: DetailsMap = {};
  for (const videoId of Object.keys(map)) {
    if (videoId !== "__proto__") {
      merged[videoId] = { ...map[videoId]! };
    }
  }
  for (const item of items) {
    if (item.videoId === "" || item.videoId === "__proto__") {
      continue;
    }
    const stored = Object.hasOwn(merged, item.videoId) ? merged[item.videoId]! : { title: "", artist: "", album: "" };
    merged[item.videoId] = {
      title: text(item.title) || stored.title,
      artist: text(item.artist) || stored.artist,
      album: text(item.album) || stored.album,
    };
  }
  return merged;
}
