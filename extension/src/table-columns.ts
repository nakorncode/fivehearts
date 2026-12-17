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

export const WIDTHS_KEY = "fivehearts.columnwidths.v1";

// The narrowest and widest a column can be, in pixels, and how far one arrow key press moves a resize handle.
export const MIN_WIDTH = 60;
export const MAX_WIDTH = 1000;
export const RESIZE_STEP = 10;

// The default width of each fixed column, in pixels. Every category column takes CATEGORY_WIDTH.
const CATEGORY_WIDTH = 130;
const DEFAULT_WIDTHS: Record<string, number> = {
  title: 280,
  artist: 180,
  album: 180,
  plays: 110,
  lastPlayed: 160,
  loved: 170,
  changed: 170,
};

// The width a column has when no width is saved for it.
export function defaultWidth(id: string): number {
  if (categoryNameOf(id) !== null || !Object.hasOwn(DEFAULT_WIDTHS, id)) {
    return CATEGORY_WIDTH;
  }
  return DEFAULT_WIDTHS[id]!;
}

// The width of a column from a widths map, or its default when the map has no width for it.
export function widthFor(widths: Record<string, number>, id: string): number {
  return Object.hasOwn(widths, id) ? widths[id]! : defaultWidth(id);
}

// Rounds a width to whole pixels and keeps it between MIN_WIDTH and MAX_WIDTH. The argument must be a finite number.
export function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)));
}

// Reads the saved column widths. Blocked storage, bad JSON and a value that is not an object give {}; entries that are
// not finite numbers and the key "__proto__" are dropped, and the rest are clamped.
export function loadWidths(storage: StorageLike): Record<string, number> {
  let text: string | null;
  try {
    text = storage.getItem(WIDTHS_KEY);
  } catch (error) {
    return {};
  }
  if (typeof text !== "string") {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const widths: Record<string, number> = {};
  for (const [id, value] of Object.entries(parsed)) {
    if (id === "__proto__" || typeof value !== "number" || !Number.isFinite(value)) {
      continue;
    }
    widths[id] = clampWidth(value);
  }
  return widths;
}

// Carries the saved width, place and hidden state of a category column over to its new name, or forgets them when the
// category is deleted (to is null), so a later category of the same name starts with the defaults.
export function moveCategoryColumn(storage: StorageLike, from: string, to: string | null): void {
  if (from === to) {
    return;
  }
  const id = categoryColumnKey(from);
  const next = to === null ? null : categoryColumnKey(to);
  // Puts the new id where the old one was; an entry left under the new name by an earlier category is dropped.
  const move = (ids: string[]) =>
    ids.filter((entry) => entry !== next).flatMap((entry) => (entry !== id ? [entry] : next === null ? [] : [next]));

  const widths = loadWidths(storage);
  if (Object.hasOwn(widths, id)) {
    const { [id]: width, ...rest } = widths;
    saveWidths(storage, next === null ? rest : { ...rest, [next]: width! });
  }
  const hidden = loadHidden(storage);
  if (hidden.includes(id) || (next !== null && hidden.includes(next))) {
    saveHidden(storage, move(hidden).sort());
  }
  const order = loadOrder(storage);
  if (order.includes(id) || (next !== null && order.includes(next))) {
    saveOrder(storage, move(order));
  }
}

// Returns false instead of throwing when storage refuses the write.
export function saveWidths(storage: StorageLike, widths: Record<string, number>): boolean {
  try {
    storage.setItem(WIDTHS_KEY, JSON.stringify(widths));
    return true;
  } catch (error) {
    return false;
  }
}
