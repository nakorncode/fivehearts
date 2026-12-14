// Pure rows, paging and selection for the song table. No storage or DOM calls.
import { CATEGORY, categoryNames, getChanged, getHearts, getLoved, selectSongs, type Library } from "./library.ts";
import type { DetailsMap } from "./details.ts";
import type { PlaysMap } from "./plays.ts";
import { categoryNameOf } from "./table-columns.ts";

export type SongRow = {
  videoId: string;
  title: string;
  artist: string;
  album: string;
  // Plays on this device; 0 when the song was never played here.
  plays: number;
  // The time of the last play on this device; 0 when the song was never played here.
  lastPlayed: number;
  loved: number | undefined;
  // The time the hearts last changed, in seconds; undefined when it is not known.
  changed?: number;
  hearts: Record<string, number>;
};

export const PAGE_SIZE = 100;

// The songs the filter selects, in selectSongs order. A song without details has empty text.
// A song without a play entry has 0 plays and 0 as its last play time. A null category is All, and its
// loved dates are Overall's.
export function tableRows(
  library: Library,
  details: DetailsMap,
  category: string | null,
  lowest: number,
  highest: number,
  plays: PlaysMap,
): SongRow[] {
  const names = categoryNames(library);
  return selectSongs(library, category, lowest, highest).map((song) => {
    // Own-property lookup, so that an id such as "constructor" does not read the prototype.
    const known = Object.hasOwn(details, song.videoId) ? details[song.videoId] : undefined;
    const played = Object.hasOwn(plays, song.videoId) ? plays[song.videoId] : undefined;
    const hearts: Record<string, number> = {};
    for (const name of names) {
      hearts[name] = getHearts(library, song.videoId, name);
    }
    return {
      videoId: song.videoId,
      title: known?.title ?? "",
      artist: known?.artist ?? "",
      album: known?.album ?? "",
      plays: played?.total ?? 0,
      lastPlayed: played?.last ?? 0,
      loved: getLoved(library, song.videoId, category ?? CATEGORY),
      changed: getChanged(library, song.videoId, category ?? CATEGORY),
      hearts,
    };
  });
}

// The first rows for a shown count. A count past the end gives every row; a count below one gives none.
export function shownRows<T>(rows: T[], shown: number): T[] {
  const count = Number.isFinite(shown) ? Math.max(0, Math.floor(shown)) : 0;
  return rows.slice(0, count);
}

// The shown count after one more batch of PAGE_SIZE rows, never more than the total.
export function nextShown(shown: number, total: number): number {
  return Math.min(shown + PAGE_SIZE, total);
}

// Returns a new set; the argument is not changed.
export function toggle(selected: Set<string>, videoId: string): Set<string> {
  const next = new Set(selected);
  if (next.has(videoId)) {
    next.delete(videoId);
  } else {
    next.add(videoId);
  }
  return next;
}

// Returns a new set; the argument is not changed.
export function setAll(selected: Set<string>, videoIds: string[], on: boolean): Set<string> {
  const next = new Set(selected);
  for (const videoId of videoIds) {
    if (on) {
      next.add(videoId);
    } else {
      next.delete(videoId);
    }
  }
  return next;
}

export type TableSort = { column: string; direction: "asc" | "desc" };

const TEXT_COLUMNS = new Set(["title", "artist", "album"]);

function textOf(row: SongRow, column: string): string {
  if (column === "title") return row.title;
  if (column === "artist") return row.artist;
  return row.album;
}

// Compares one column. Empty text sorts last in both directions; a missing category value counts as 0.
// The plays and lastPlayed columns compare their numbers, never their text and never the hearts.
// A missing loved or changed date sorts last in both directions.
function compareColumn(a: SongRow, b: SongRow, column: string, sign: number): number {
  if (TEXT_COLUMNS.has(column)) {
    const x = textOf(a, column);
    const y = textOf(b, column);
    if (x === "" || y === "") {
      if (x === y) return 0;
      return x === "" ? 1 : -1;
    }
    return sign * x.localeCompare(y);
  }
  if (column === "plays") {
    return sign * (a.plays - b.plays);
  }
  if (column === "lastPlayed") {
    return sign * (a.lastPlayed - b.lastPlayed);
  }
  if (column === "loved" || column === "changed") {
    const x = column === "loved" ? a.loved : a.changed;
    const y = column === "loved" ? b.loved : b.changed;
    if (x === undefined || y === undefined) {
      if (x === y) return 0;
      return x === undefined ? 1 : -1;
    }
    return sign * (x - y);
  }
  // A category column is keyed category:<name>; its hearts are keyed by the name.
  const name = categoryNameOf(column) ?? column;
  const x = Object.hasOwn(a.hearts, name) ? a.hearts[name] : undefined;
  const y = Object.hasOwn(b.hearts, name) ? b.hearts[name] : undefined;
  return sign * ((x ?? 0) - (y ?? 0));
}

// Returns a new array sorted by the column and direction; the argument is not changed.
// Ties fall back to title ascending, then video id ascending, whatever the direction.
export function sortRows(rows: SongRow[], sort: TableSort): SongRow[] {
  const sign = sort.direction === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const byColumn = compareColumn(a, b, sort.column, sign);
    if (byColumn !== 0) return byColumn;
    const byTitle = a.title.localeCompare(b.title);
    if (byTitle !== 0) return byTitle;
    return a.videoId < b.videoId ? -1 : a.videoId > b.videoId ? 1 : 0;
  });
}

// The rows whose title is missing, so that the page can ask for their details.
export function untitled(rows: SongRow[]): string[] {
  return rows.filter((row) => row.title === "").map((row) => row.videoId);
}
