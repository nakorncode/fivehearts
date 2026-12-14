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

// The prefix of every category column key. It keeps a category name apart from the song column keys.
export const CATEGORY_PREFIX = "category:";

// The key of a category column, for sorting, its cells and its header.
export function categoryColumnKey(name: string): string {
  return `${CATEGORY_PREFIX}${name}`;
}

// The category name of a category column key, or null when the key is not a category column key.
export function categoryNameOf(key: string): string | null {
  return key.startsWith(CATEGORY_PREFIX) ? key.slice(CATEGORY_PREFIX.length) : null;
}

// The fixed columns, then one column per category in the order given.
export function columnsFor(categories: string[]): ColumnDef[] {
  const categoryColumns = categories.map((name) => ({
    id: categoryColumnKey(name),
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

export const ORDER_KEY = "fivehearts.columnorder.v1";

// Returns the columns in the saved order. The columns that cannot be hidden come first, in their default order. Then the
// hideable columns follow their index in saved; a hideable column missing from saved goes after them, in default order.
// Ids in saved that match no column are ignored. The arguments are not changed.
export function orderedColumns(defs: ColumnDef[], saved: string[]): ColumnDef[] {
  const savedRank = new Map<string, number>();
  saved.forEach((id, index) => {
    if (!savedRank.has(id)) {
      savedRank.set(id, index);
    }
  });
  const fixed = defs.filter((column) => !column.hideable);
  const rank = (id: string) => savedRank.get(id) ?? Number.MAX_SAFE_INTEGER;
  const hideable = defs
    .map((column, index) => ({ column, index }))
    .filter((entry) => entry.column.hideable)
    .sort((a, b) => rank(a.column.id) - rank(b.column.id) || a.index - b.index)
    .map((entry) => entry.column);
  return [...fixed, ...hideable];
}

// Returns a new array with id moved to index to, with to clamped to the array's bounds. It returns a copy when id is
// not in order. The argument is not changed.
export function moveColumn(order: string[], id: string, to: number): string[] {
  const copy = [...order];
  const from = copy.indexOf(id);
  if (from === -1) {
    return copy;
  }
  copy.splice(from, 1);
  const target = Math.min(Math.max(to, 0), order.length - 1);
  copy.splice(target, 0, id);
  return copy;
}

// Reads the saved column order. Blocked storage, bad JSON and a value that is not a list give []; non-string entries are
// dropped and repeated ids keep their first place.
export function loadOrder(storage: StorageLike): string[] {
  let text: string | null;
  try {
    text = storage.getItem(ORDER_KEY);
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
  const strings = parsed.filter((entry): entry is string => typeof entry === "string");
  return [...new Set(strings)];
}

// Returns false instead of throwing when storage refuses the write.
export function saveOrder(storage: StorageLike, order: string[]): boolean {
  try {
    storage.setItem(ORDER_KEY, JSON.stringify(order));
    return true;
  } catch (error) {
    return false;
  }
}
