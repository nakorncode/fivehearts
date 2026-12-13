// Pure functions of the fivehearts library: storage, ratings, categories, and import/export.

export type Library = {
  version: number;
  categories: string[];
  ratings: Record<string, Record<string, number>>;
  // When a song first got hearts in a category, in seconds since 1970. Absent for older ratings.
  loved?: Record<string, Record<string, number>>;
  // When a song's hearts last changed in a category, in seconds since 1970. Absent for older ratings.
  changed?: Record<string, Record<string, number>>;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export const STORAGE_KEY = "fivehearts.library.v1";
export const CATEGORY_KEY = "fivehearts.category.v1";
export const CATEGORY = "overall";
export const CATEGORY_NAME_LIMIT = 30;
export const ROW_TAG = "ytmusic-responsive-list-item-renderer";
export const QUEUE_TAG = "ytmusic-player-queue-item";
export const CONTROL_ID = "fivehearts-hearts";
export const ROW_CLASS = "fivehearts-row";
export const FILLED = "♥";
export const EMPTY = "♡";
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
  if (parsed.loved !== undefined && !isPlainObject(parsed.loved)) {
    return { library: emptyLibrary(), ok: false };
  }
  if (parsed.changed !== undefined && !isPlainObject(parsed.changed)) {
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

// Returns a new library; the argument is not changed. A level change with a time sets the change date.
export function setHearts(library: Library, videoId: string, category: string, hearts: unknown, when?: number): Library {
  const level = clampHearts(hearts);
  const levelChanged = level !== getHearts(library, videoId, category);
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
  const next = Object.assign({}, library, { ratings });
  // Dates go with their hearts.
  if (level === 0) {
    return setChanged(setLoved(next, videoId, category, undefined), videoId, category, undefined);
  }
  if (levelChanged && typeof when === "number" && Number.isFinite(when) && when > 0) {
    return setChanged(next, videoId, category, Math.floor(when));
  }
  return next;
}

export function getLoved(library: Library, videoId: string, category: string): number | undefined {
  const loved = library.loved;
  if (!loved || !Object.hasOwn(loved, videoId) || !isPlainObject(loved[videoId]) || !Object.hasOwn(loved[videoId], category)) {
    return undefined;
  }
  const when = loved[videoId]![category];
  return typeof when === "number" && Number.isFinite(when) && when > 0 ? Math.floor(when) : undefined;
}

// Returns a new library with the date set, or removed when it is undefined.
export function setLoved(library: Library, videoId: string, category: string, when: number | undefined): Library {
  if (when === undefined && getLoved(library, videoId, category) === undefined) {
    return library;
  }
  const loved = Object.assign({}, library.loved);
  const song: Record<string, number> = Object.assign({}, Object.hasOwn(loved, videoId) && isPlainObject(loved[videoId]) ? loved[videoId] : {});
  if (when === undefined) {
    delete song[category];
  } else {
    song[category] = when;
  }
  if (Object.keys(song).length === 0) {
    delete loved[videoId];
  } else {
    loved[videoId] = song;
  }
  const next: Library = Object.assign({}, library, { loved });
  if (Object.keys(loved).length === 0) {
    delete next.loved;
  }
  return next;
}

export function getChanged(library: Library, videoId: string, category: string): number | undefined {
  const changed = library.changed;
  if (!changed || !Object.hasOwn(changed, videoId) || !isPlainObject(changed[videoId]) || !Object.hasOwn(changed[videoId], category)) {
    return undefined;
  }
  const when = changed[videoId]![category];
  return typeof when === "number" && Number.isFinite(when) && when > 0 ? Math.floor(when) : undefined;
}

// Returns a new library with the change date set, or removed when it is undefined.
export function setChanged(library: Library, videoId: string, category: string, when: number | undefined): Library {
  if (when === undefined && getChanged(library, videoId, category) === undefined) {
    return library;
  }
  const changed = Object.assign({}, library.changed);
  const song: Record<string, number> = Object.assign({}, Object.hasOwn(changed, videoId) && isPlainObject(changed[videoId]) ? changed[videoId] : {});
  if (when === undefined) {
    delete song[category];
  } else {
    song[category] = when;
  }
  if (Object.keys(song).length === 0) {
    delete changed[videoId];
  } else {
    changed[videoId] = song;
  }
  const next: Library = Object.assign({}, library, { changed });
  if (Object.keys(changed).length === 0) {
    delete next.changed;
  }
  return next;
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

function nameError(name: string, taken: string[]): string | null {
  if (name === "" || name === "__proto__") {
    return "A category needs a name.";
  }
  if ([...name].length > CATEGORY_NAME_LIMIT) {
    return "A name has at most 30 characters.";
  }
  const key = name.toLowerCase();
  return taken.some((existing) => existing.toLowerCase() === key) ? "There already is a category with this name." : null;
}

// Returns { library, error }; the argument is not changed.
export function addCategory(library: Library, name: unknown): { library: Library; error: string | null } {
  if (typeof name !== "string" || name.trim() === "") {
    return { library, error: "A category needs a name." };
  }
  const trimmed = name.trim();
  const error = nameError(trimmed, categoryNames(library));
  if (error !== null) {
    return { library, error };
  }
  const categories = (Array.isArray(library.categories) ? library.categories : []).concat([trimmed]);
  return { library: Object.assign({}, library, { categories }), error: null };
}

// The songs whose hearts in the category lie within lowest and highest, with their dates.
// A null category is All: a song counts when any known category's hearts lie in range, and its date is Overall's.
export function selectSongs(
  library: Library,
  category: string | null,
  lowest: number,
  highest: number,
): Array<{ videoId: string; loved: number | undefined }> {
  const inRange = (hearts: number) => hearts > 0 && hearts >= lowest && hearts <= highest;
  if (category === null) {
    const names = categoryNames(library);
    return Object.keys(library.ratings)
      .filter((videoId) => names.some((name) => inRange(getHearts(library, videoId, name))))
      .map((videoId) => ({ videoId, loved: getLoved(library, videoId, CATEGORY) }));
  }
  return Object.keys(library.ratings)
    .filter((videoId) => inRange(getHearts(library, videoId, category)))
    .map((videoId) => ({ videoId, loved: getLoved(library, videoId, category) }));
}

// How many songs have hearts in this category.
export function ratedCount(library: Library, category: string): number {
  return Object.keys(library.ratings).filter((songId) => getHearts(library, songId, category) > 0).length;
}

// Moves a category's hearts to a new name, keeping its place. "overall" cannot be renamed.
export function renameCategory(library: Library, from: string, to: unknown): { library: Library; error: string | null } {
  if (from === CATEGORY || !library.categories.includes(from)) {
    return { library, error: "This category cannot be renamed." };
  }
  const name = typeof to === "string" ? to.trim() : "";
  // The old name does not count as taken, so that only the case may change.
  const error = name === from ? null : nameError(name, categoryNames(library).filter((other) => other !== from));
  if (error !== null || name === from) {
    return { library, error };
  }
  // Hearts can be stored under a name that is not listed; moving onto them would overwrite them.
  if (ratedCount(library, name) > 0) {
    return { library, error: "Hidden hearts are stored under this name. Create that category to see them." };
  }
  let next: Library = { ...library, categories: library.categories.map((other) => (other === from ? name : other)) };
  for (const songId of Object.keys(library.ratings)) {
    const hearts = getHearts(library, songId, from);
    if (hearts > 0) {
      const when = getLoved(library, songId, from);
      const changedAt = getChanged(library, songId, from);
      next = setChanged(
        setLoved(setHearts(setHearts(next, songId, from, 0), songId, name, hearts), songId, name, when),
        songId,
        name,
        changedAt,
      );
    }
  }
  return { library: next, error: null };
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

// The stored shape, as JSON text for the export file.
export function exportText(library: Library): string {
  return JSON.stringify(
    {
      version: 1,
      categories: Array.isArray(library.categories) ? library.categories : [],
      ratings: isPlainObject(library.ratings) ? library.ratings : {},
      ...(isPlainObject(library.loved) ? { loved: library.loved } : {}),
      ...(isPlainObject(library.changed) && Object.keys(library.changed).length > 0 ? { changed: library.changed } : {}),
    },
    null,
    2,
  );
}

// The confirm text for clearing a song's hearts in a category.
export function clearMessage(title: string, category: string): string {
  const trimmed = title.trim();
  const name = trimmed === "" ? "this song" : `"${trimmed}"`;
  return `Remove ${name} from ${category}? Its hearts and dates in this category are deleted.`;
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
  if (parsed.loved !== undefined && !isPlainObject(parsed.loved)) {
    return { library: null, error: "The dates are not an object." };
  }
  if (parsed.changed !== undefined && !isPlainObject(parsed.changed)) {
    return { library: null, error: "The dates are not an object." };
  }
  return {
    library: {
      version: 1,
      categories: parsed.categories !== undefined ? parsed.categories : [],
      // Nested values are checked by mergeLibrary, not here.
      ratings: parsed.ratings !== undefined ? (parsed.ratings as Library["ratings"]) : {},
      ...(parsed.loved !== undefined ? { loved: parsed.loved as Library["ratings"] } : {}),
      ...(parsed.changed !== undefined ? { changed: parsed.changed as Library["ratings"] } : {}),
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

  let library: Library = Object.assign({}, local, { categories, ratings });
  // A date fills a gap only, and only for hearts the result holds.
  for (const songId of Object.keys(isPlainObject(imported.loved) ? imported.loved : {})) {
    for (const category of Object.keys(imported.loved![songId] ?? {})) {
      const when = getLoved(imported, songId, category);
      if (when !== undefined && getHearts(library, songId, category) > 0 && getLoved(library, songId, category) === undefined) {
        library = setLoved(library, songId, category, when);
      }
    }
  }
  // A change date fills a gap the same way.
  for (const songId of Object.keys(isPlainObject(imported.changed) ? imported.changed : {})) {
    for (const category of Object.keys(imported.changed![songId] ?? {})) {
      const when = getChanged(imported, songId, category);
      if (when !== undefined && getHearts(library, songId, category) > 0 && getChanged(library, songId, category) === undefined) {
        library = setChanged(library, songId, category, when);
      }
    }
  }
  return { library };
}
