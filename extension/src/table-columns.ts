// The song table's columns and the columns hidden on this device. The hidden list lives on this device only; it is
// not part of the library file.
import type { StorageLike } from "./library.ts";

export type ColumnDef = { id: string; label: string; hideable: boolean };

export const COLUMNS_KEY = "fivehearts.columns.v1";

// The name of the all-songs category; it is labelled Overall. Same value as CATEGORY in library.ts.
const OVERALL = "overall";

// The column that is always shown. Same id as the title sort column.
const TITLE = "title";

// The fixed columns, before the category columns.
const FIXED_COLUMNS: ColumnDef[] = [
  { id: TITLE, label: "Song", hideable: false },
  { id: "artist", label: "Artist", hideable: true },
  { id: "album", label: "Album", hideable: true },
  { id: "plays", label: "Total played", hideable: true },
  { id: "lastPlayed", label: "Last played", hideable: true },
  { id: "loved", label: "Date loved", hideable: true },
  { id: "changed", label: "Last changed", hideable: true },
];

// The fixed columns, then one column per category in the order given.
export function columnsFor(categories: string[]): ColumnDef[] {
  const categoryColumns = categories.map((name) => ({
    id: `category:${name}`,
    label: name === OVERALL ? "Overall" : name,
    hideable: true,
  }));
  return [...FIXED_COLUMNS, ...categoryColumns];
}

// Returns a new sorted list without duplicates, with the column added when it was not hidden and removed when it was.
// The title column can never be hidden, so the list comes back unchanged for it. The argument is not changed.
export function toggleHidden(hidden: string[], id: string): string[] {
  if (id === TITLE) {
    return [...hidden];
  }
  const set = new Set(hidden);
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  return [...set].sort();
}

export function isShown(hidden: string[], id: string): boolean {
  return !hidden.includes(id);
}

// Reads the device list. Blocked storage, bad JSON and a value that is not a list give []; non-string entries are dropped.
export function loadHidden(storage: StorageLike): string[] {
  let text: string | null;
  try {
    text = storage.getItem(COLUMNS_KEY);
  } catch (error) {
    return [];
  }
  if (typeof text !== "string") {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter((entry): entry is string => typeof entry === "string");
}

// Returns false instead of throwing when storage refuses the write.
export function saveHidden(storage: StorageLike, hidden: string[]): boolean {
  try {
    storage.setItem(COLUMNS_KEY, JSON.stringify(hidden));
    return true;
  } catch (error) {
    return false;
  }
}
