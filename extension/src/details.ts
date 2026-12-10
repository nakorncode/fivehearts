// What is known about songs beside their ratings: loading, merging and saving. Pure.
import { isPlainObject, type StorageLike } from "./library.ts";
import type { Song } from "./songs.ts";

export const DETAILS_KEY = "fivehearts.songs.v1";

export type Details = Omit<Song, "videoId">;
export type DetailsById = Record<string, Details>;

export function emptyDetails(): Details {
  return { title: "", artist: "", album: null, duration: null, year: null, plays: null };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function figure(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

// Keeps only values of the right type; stored text is untrusted.
export function cleanDetails(value: unknown): Details {
  const record = isPlainObject(value) ? value : {};
  const album = isPlainObject(record.album) ? record.album : {};
  return {
    title: text(record.title),
    artist: text(record.artist),
    album: text(album.browseId) !== "" ? { name: text(album.name), browseId: text(album.browseId) } : null,
    duration: figure(record.duration),
    year: figure(record.year),
    plays: figure(record.plays),
  };
}

// A newer value wins; an empty newer value keeps what was known.
export function mergeDetails(known: Details | undefined, next: Details): Details {
  const old = known ?? emptyDetails();
  return {
    title: next.title || old.title,
    artist: next.artist || old.artist,
    album: next.album ?? old.album,
    duration: next.duration ?? old.duration,
    year: next.year ?? old.year,
    plays: next.plays ?? old.plays,
  };
}

// ok is false when the stored text cannot be read; it must then not be overwritten.
export function loadDetails(storage: StorageLike): { songs: DetailsById; ok: boolean } {
  try {
    const text = storage.getItem(DETAILS_KEY);
    if (text === null) {
      return { songs: {}, ok: true };
    }
    const parsed: unknown = JSON.parse(text);
    if (!isPlainObject(parsed)) {
      return { songs: {}, ok: false };
    }
    return { songs: Object.fromEntries(Object.entries(parsed).map(([id, value]) => [id, cleanDetails(value)])), ok: true };
  } catch {
    return { songs: {}, ok: false };
  }
}

// Writes the details of the rated songs: what is stored, updated by what this page has seen.
// The storage is read again first, so that another tab's additions are kept.
export function saveDetails(storage: StorageLike, ratedIds: string[], seen: ReadonlyMap<string, Details>): DetailsById {
  const stored = loadDetails(storage);
  const songs: DetailsById = {};
  for (const id of ratedIds) {
    const page = seen.get(id);
    const known = Object.hasOwn(stored.songs, id) ? stored.songs[id] : undefined;
    if (page) {
      songs[id] = mergeDetails(known, page);
    } else if (known) {
      songs[id] = known;
    }
  }
  const next = JSON.stringify(songs);
  try {
    if (stored.ok && next !== (storage.getItem(DETAILS_KEY) ?? "{}")) {
      storage.setItem(DETAILS_KEY, next);
    }
  } catch {
    // Storage was blocked or full; the details still show on this page.
  }
  return songs;
}
