// Sorting and filtering of the compact table. Pure.
import { matchesFilter } from "./library.ts";
import type { Song } from "./songs.ts";

export type Row = Song & { index: number; hearts: number };

export type SortKey = "index" | "title" | "artist" | "album" | "duration" | "year" | "plays" | "hearts";

export type Sort = { key: SortKey; descending: boolean };

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base" });
}

// The value to order by; null means "no data" and always goes last.
function valueOf(row: Row, key: SortKey): string | number | null {
  if (key === "album") {
    return row.album?.name ?? null;
  }
  const value = row[key];
  return value === "" ? null : value;
}

export function sortRows<T extends Row>(rows: T[], sort: Sort): T[] {
  const direction = sort.descending ? -1 : 1;
  return rows.slice().sort((a, b) => {
    const left = valueOf(a, sort.key);
    const right = valueOf(b, sort.key);
    if (left === null || right === null) {
      return left === right ? a.index - b.index : left === null ? 1 : -1;
    }
    const order = typeof left === "number" ? left - (right as number) : compareText(left, right as string);
    return order * direction || a.index - b.index;
  });
}

export function filterRows<T extends Row>(rows: T[], query: string, heartFilter: string): T[] {
  const needle = query.trim().toLocaleLowerCase();
  return rows.filter(
    (row) =>
      matchesFilter(row.hearts, heartFilter) &&
      (needle === "" || [row.title, row.artist, row.album?.name ?? ""].some((value) => value.toLocaleLowerCase().includes(needle))),
  );
}

// A click on a new header sorts upwards (hearts and plays downwards); a second click turns it round.
export function nextSort(current: Sort, key: SortKey): Sort {
  if (current.key === key) {
    return { key, descending: !current.descending };
  }
  return { key, descending: key === "hearts" || key === "plays" };
}
