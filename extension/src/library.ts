// Pure functions of the fivehearts library: storage, ratings, categories, filters, and import/export.

export type Library = {
  version: number;
  categories: string[];
  ratings: Record<string, Record<string, number>>;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

type SongRow = { index: number; hearts: number; title?: unknown; artist?: unknown };

export const STORAGE_KEY = "fivehearts.library.v1";
export const CATEGORY_KEY = "fivehearts.category.v1";
export const CATEGORY = "overall";
export const CATEGORY_NAME_LIMIT = 30;
export const BAR_TAG = "ytmusic-player-bar";
export const ROW_TAG = "ytmusic-responsive-list-item-renderer";
export const QUEUE_TAG = "ytmusic-player-queue-item";
export const CONTROL_ID = "fivehearts-hearts";
export const ROW_CLASS = "fivehearts-row";
export const FILLED = "♥";
export const EMPTY = "♡";
export const SORT_CHOICES: ReadonlyArray<readonly [string, string]> = [
  ["playlist", "Playlist order"],
  ["hearts-high", "Hearts, high first"],
  ["hearts-low", "Hearts, low first"],
  ["title", "Title A to Z"],
  ["artist", "Artist A to Z"],
];
export const FILTER_CHOICES: ReadonlyArray<readonly [string, string]> = [
  ["all", "All songs"],
  ["unrated", "Not rated"],
  ["rated", "Rated"],
  ["three", "3 hearts or more"],
  ["five", "5 hearts only"],
];

export function emptyLibrary(): Library {
  return { version: 1, categories: [], ratings: {} };
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isCategoryList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((name) => typeof name === "string" && name !== "");
}

// Returns { library, ok }. ok is false when the stored text cannot be read safely.
export function load(storage: StorageLike): { library: Library; ok: boolean } {
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch (error) {
    return { library: emptyLibrary(), ok: false };
  }
  if (text === null || text === undefined) {
    return { library: emptyLibrary(), ok: true };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { library: emptyLibrary(), ok: false };
  }
  if (!isPlainObject(parsed) || typeof parsed.version !== "number" || parsed.version > 1) {
    return { library: emptyLibrary(), ok: false };
  }
  // A wrong shape is refused rather than repaired, so that a later save cannot overwrite it.
  if (parsed.categories !== undefined && !isCategoryList(parsed.categories)) {
    return { library: emptyLibrary(), ok: false };
  }
  if (parsed.ratings !== undefined && !isPlainObject(parsed.ratings)) {
    return { library: emptyLibrary(), ok: false };
  }
  const library = Object.assign(emptyLibrary(), parsed);
  library.version = 1;
  return { library, ok: true };
}

// Refuses to write unless the library was loaded without error.
export function save(storage: StorageLike, library: Library, ok: boolean): boolean {
  if (ok !== true) {
    return false;
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(library));
  return true;
}

export function clampHearts(value: unknown): number {
  const whole = Math.floor(Number(value));
  if (!Number.isFinite(whole)) {
    return 0;
  }
  return Math.min(5, Math.max(0, whole));
}

// Returns a new library; the argument is not changed.
export function setHearts(library: Library, videoId: string, category: string, hearts: unknown): Library {
  const level = clampHearts(hearts);
  const ratings = Object.assign({}, library.ratings);
  const song: Record<string, number> = Object.assign({}, isPlainObject(ratings[videoId]) ? ratings[videoId] : ({} as Record<string, number>));
  if (level === 0) {
    delete song[category];
  } else {
    song[category] = level;
  }
  if (Object.keys(song).length === 0) {
    delete ratings[videoId];
  } else {
    ratings[videoId] = song;
  }
  return Object.assign({}, library, { ratings });
}

export function getHearts(library: Library, videoId: string, category: string): number {
  const ratings = library && library.ratings;
  if (!isPlainObject(ratings) || !Object.prototype.hasOwnProperty.call(ratings, videoId)) {
    return 0;
  }
  const song = ratings[videoId];
  if (!isPlainObject(song)) {
    return 0;
  }
  return clampHearts(song[category]);
}

// Clicking the current level clears the rating; any other level sets it.
export function nextHearts(current: unknown, clicked: unknown): number {
  const target = clampHearts(clicked);
  return clampHearts(current) === target ? 0 : target;
}

export function videoIdFrom(href: unknown): string | null {
  if (typeof href !== "string" || href === "") {
    return null;
  }
  let url: URL;
  try {
    url = new URL(href, "https://music.youtube.com/");
  } catch (error) {
    return null;
  }
  return url.searchParams.get("v") || null;
}

// The player's own id wins; the watch URL is the fallback.
export function currentSongId(playerVideoId: unknown, href: unknown): string | null {
  if (typeof playerVideoId === "string" && playerVideoId !== "") {
    return playerVideoId;
  }
  return videoIdFrom(href);
}

// The first watch link that names a song gives the row's song id.
export function songIdFromHrefs(hrefs: unknown): string | null {
  if (!Array.isArray(hrefs)) {
    return null;
  }
  const items: unknown[] = hrefs;
  for (const href of items) {
    if (typeof href === "string" && href.includes("watch")) {
      const id = videoIdFrom(href);
      if (id !== null) {
        return id;
      }
    }
  }
  return null;
}

// A queue item's song id is the videoId in its component data.
export function queueSongId(data: unknown): string | null {
  if (data && typeof data === "object" && "videoId" in data && typeof data.videoId === "string" && data.videoId !== "") {
    return data.videoId;
  }
  return null;
}

// "overall" first, then the stored names in order, without repeats.
export function categoryNames(library: Partial<Library> | null | undefined): string[] {
  const names: string[] = [CATEGORY];
  const list = library && Array.isArray(library.categories) ? library.categories : [];
  for (const name of list) {
    if (typeof name === "string" && name !== CATEGORY && !names.includes(name)) {
      names.push(name);
    }
  }
  return names;
}

// Returns { library, error }; the argument is not changed.
export function addCategory(library: Library, name: unknown): { library: Library; error: string | null } {
  if (typeof name !== "string" || name.trim() === "") {
    return { library, error: "A category needs a name." };
  }
  const trimmed = name.trim();
  if ([...trimmed].length > CATEGORY_NAME_LIMIT) {
    return { library, error: "A name has at most 30 characters." };
  }
  const key = trimmed.toLowerCase();
  if (categoryNames(library).some((existing) => existing.toLowerCase() === key)) {
    return { library, error: "There already is a category with this name." };
  }
  const categories = (Array.isArray(library.categories) ? library.categories : []).concat([trimmed]);
  return { library: Object.assign({}, library, { categories }), error: null };
}

// How many songs have hearts in this category.
export function ratedCount(library: Library, category: string): number {
  return Object.keys(library.ratings).filter((songId) => getHearts(library, songId, category) > 0).length;
}

// Returns a new library without the category and its ratings. "overall" stays.
export function removeCategory(library: Library, name: string): Library {
  if (name === CATEGORY) {
    return library;
  }
  let next = library;
  for (const songId of Object.keys(library.ratings)) {
    if (getHearts(next, songId, name) > 0) {
      next = setHearts(next, songId, name, 0);
    }
  }
  return Object.assign({}, next, { categories: next.categories.filter((category) => category !== name) });
}

// Hearts are 0 to 5, and 0 means not rated. An unknown key keeps every row.
export function matchesFilter(hearts: number, key: string): boolean {
  if (key === "unrated") {
    return hearts === 0;
  }
  if (key === "rated") {
    return hearts >= 1;
  }
  if (key === "three") {
    return hearts >= 3;
  }
  if (key === "five") {
    return hearts === 5;
  }
  return true;
}

export function textOf(value: unknown): string {
  return String(value ?? "");
}

export function byPlaylist(a: SongRow, b: SongRow): number {
  return a.index - b.index;
}

export function byText(field: "title" | "artist"): (a: SongRow, b: SongRow) => number {
  return (a, b) => textOf(a[field]).localeCompare(textOf(b[field]), undefined, { sensitivity: "base" }) || byPlaylist(a, b);
}

// Returns a new array; the argument and its items are not changed. Ties keep the playlist order.
export function orderSongs<T extends SongRow>(items: T[], key: string): T[] {
  let compare: (a: SongRow, b: SongRow) => number = byPlaylist;
  if (key === "hearts-high") {
    compare = (a, b) => b.hearts - a.hearts || byPlaylist(a, b);
  } else if (key === "hearts-low") {
    compare = (a, b) => a.hearts - b.hearts || byPlaylist(a, b);
  } else if (key === "title") {
    compare = byText("title");
  } else if (key === "artist") {
    compare = byText("artist");
  }
  return items.slice().sort(compare);
}

// The stored shape, as JSON text for the export file.
export function exportText(library: Library): string {
  return JSON.stringify(
    {
      version: 1,
      categories: Array.isArray(library.categories) ? library.categories : [],
      ratings: isPlainObject(library.ratings) ? library.ratings : {},
    },
    null,
    2,
  );
}

// Returns { library, error }; error is a string when the text is not a fivehearts ratings file.
export function parseImport(text: unknown): { library: Library | null; error: string | null } {
  if (typeof text !== "string") {
    return { library: null, error: "The file is not text." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { library: null, error: "The file is not valid JSON." };
  }
  if (!isPlainObject(parsed)) {
    return { library: null, error: "The file does not hold an object." };
  }
  if (typeof parsed.version !== "number" || parsed.version > 1) {
    return { library: null, error: "The file has an unknown version." };
  }
  if (parsed.categories !== undefined && !isCategoryList(parsed.categories)) {
    return { library: null, error: "The categories are not a list of names." };
  }
  if (parsed.ratings !== undefined && !isPlainObject(parsed.ratings)) {
    return { library: null, error: "The ratings are not an object." };
  }
  return {
    library: {
      version: 1,
      categories: parsed.categories !== undefined ? parsed.categories : [],
      // Nested values are checked by mergeLibrary, not here.
      ratings: parsed.ratings !== undefined ? (parsed.ratings as Library["ratings"]) : {},
    },
    error: null,
  };
}

// Returns { library }; neither argument is changed. A rating already set in local is kept.
export function mergeLibrary(local: Library, imported: Library): { library: Library } {
  const categories: string[] = (Array.isArray(local.categories) ? local.categories : []).slice();
  const known = new Set(categoryNames({ categories }).map((name) => name.toLowerCase()));
  for (const name of Array.isArray(imported.categories) ? imported.categories : []) {
    if (typeof name !== "string") {
      continue;
    }
    const trimmed = name.trim();
    if (trimmed === "" || [...trimmed].length > CATEGORY_NAME_LIMIT) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (known.has(key)) {
      continue;
    }
    known.add(key);
    categories.push(trimmed);
  }

  const ratings: Library["ratings"] = {};
  const localRatings: Library["ratings"] = isPlainObject(local.ratings) ? local.ratings : {};
  for (const songId of Object.keys(localRatings)) {
    const song = localRatings[songId];
    ratings[songId] = isPlainObject(song) ? Object.assign({}, song) : song;
  }
  const importedRatings: Record<string, unknown> = isPlainObject(imported.ratings) ? imported.ratings : {};
  for (const songId of Object.keys(importedRatings)) {
    const song = importedRatings[songId];
    if (!isPlainObject(song)) {
      continue;
    }
    for (const category of Object.keys(song)) {
      const value = song[category];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        continue;
      }
      const level = Math.floor(value);
      if (level < 1 || level > 5 || getHearts(local, songId, category) !== 0) {
        continue;
      }
      const target: Record<string, number> = isPlainObject(ratings[songId]) ? ratings[songId] : {};
      ratings[songId] = Object.assign({}, target, { [category]: level });
    }
  }

  return { library: Object.assign({}, local, { categories, ratings }) };
}
