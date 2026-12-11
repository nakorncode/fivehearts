// Merging two libraries and storing one in the browser's sync store. Pure.
import { emptyLibrary, getHearts, getLoved, parseImport, setHearts, setLoved, type Library } from "./library.ts";

// chrome.storage.sync: 102400 bytes in all, 8192 per item.
const TOTAL_LIMIT = 102_400;
const CHUNK_BYTES = 7500;
export const META_KEY = "fh:meta";

// A removal is recorded, because something merely missing from a copy proves nothing:
// the copy may be new, reset, from another account or overwritten by another device.
// Each entry is [songId, category]; an empty songId stands for the category itself.
export type Removal = [string, string];
export type Synced = { library: Library; removed: Removal[] };
export type Items = Record<string, unknown>;
export type Remote = { state: "absent" } | { state: "broken" } | ({ state: "ok" } & Synced);

const REMOVALS_KEPT = 500;
const entry = (songId: string, name: string) => JSON.stringify([songId, name]);

function ratingKeys(library: Library): string[] {
  return Object.keys(library.ratings)
    .filter((songId) => songId !== "__proto__")
    .flatMap((songId) => Object.keys(library.ratings[songId] ?? {}).map((name) => entry(songId, name)));
}

// Three-way merge with base, the last copy both sides agreed on. A change made here wins.
// Otherwise the other side's value or recorded removal applies.
export function mergeSync(base: Library, local: Library, remote: Library, removed: Removal[]): Synced {
  const gone = new Set(removed.map(([songId, name]) => entry(songId, name)));
  let merged: Library = emptyLibrary();
  for (const name of new Set([...local.categories, ...remote.categories, ...base.categories])) {
    const here = local.categories.includes(name);
    const changed = here !== base.categories.includes(name);
    const kept = changed ? here : remote.categories.includes(name) || (here && !gone.has(entry("", name)));
    if (kept) {
      merged.categories.push(name);
      gone.delete(entry("", name));
    } else {
      gone.add(entry("", name));
    }
  }
  for (const key of new Set([...ratingKeys(local), ...ratingKeys(remote), ...ratingKeys(base)])) {
    const [songId, name] = JSON.parse(key) as Removal;
    const here = getHearts(local, songId, name);
    const there = getHearts(remote, songId, name);
    const mine = getLoved(local, songId, name);
    const was = getLoved(base, songId, name);
    // A new date over an old one means the hearts were cleared and given again, even at the same number.
    // A date only filled in or missing is no change.
    const changed = here !== getHearts(base, songId, name) || (mine !== undefined && was !== undefined && mine !== was);
    const hearts = changed ? here : there > 0 ? there : gone.has(key) ? 0 : here;
    if (hearts > 0) {
      const theirs = getLoved(remote, songId, name);
      const when = changed ? (mine ?? theirs) : (theirs ?? mine);
      merged = setLoved(setHearts(merged, songId, name, hearts), songId, name, when);
      gone.delete(key);
    } else {
      gone.add(key);
    }
  }
  return { library: merged, removed: [...gone].slice(-REMOVALS_KEPT).map((key) => JSON.parse(key) as Removal) };
}

// The same ratings and categories, whatever the order of keys.
export function sameLibrary(a: Library, b: Library): boolean {
  const key = (library: Library) => JSON.stringify([library.categories.slice().sort(), ratingKeys(library).sort().map((id) => {
    const [songId, name] = JSON.parse(id) as Removal;
    return [id, getHearts(library, songId, name), getLoved(library, songId, name)];
  })]);
  return key(a) === key(b);
}

// FNV-1a over the text, so that a half-arrived copy is noticed.
function checksum(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return hash;
}

const size = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

// Throws when the library does not fit.
export function toItems(library: Library, removed: Removal[] = []): Items {
  const text = JSON.stringify({ version: 1, categories: library.categories, ratings: library.ratings, loved: library.loved, removed });
  const chunks: string[] = [];
  let chunk = "";
  let bytes = 0;
  for (const character of text) {
    const cost = size(character) - 2;
    if (bytes + cost > CHUNK_BYTES) {
      chunks.push(chunk);
      chunk = "";
      bytes = 0;
    }
    chunk += character;
    bytes += cost;
  }
  chunks.push(chunk);
  const items: Items = { [META_KEY]: { chunks: chunks.length, check: checksum(text) } };
  chunks.forEach((part, index) => {
    items[`fh:${index}`] = part;
  });
  const total = Object.entries(items).reduce((sum, [key, value]) => sum + key.length + size(value), 0);
  if (total > TOTAL_LIMIT) {
    throw new Error("The ratings are too large to sync. Use Export ratings instead.");
  }
  return items;
}

export function fromItems(items: Items): Remote {
  const meta = items[META_KEY] as { chunks?: unknown; check?: unknown } | undefined;
  if (meta === undefined) {
    return { state: "absent" };
  }
  const count = meta?.chunks;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > 100) {
    return { state: "broken" };
  }
  let text = "";
  for (let index = 0; index < count; index += 1) {
    const part = items[`fh:${index}`];
    if (typeof part !== "string") {
      return { state: "broken" };
    }
    text += part;
  }
  const parsed = parseImport(text);
  if (checksum(text) !== meta.check || !parsed.library) {
    return { state: "broken" };
  }
  const { removed } = JSON.parse(text) as { removed?: unknown };
  const pairs = (Array.isArray(removed) ? removed : []).filter(
    (pair): pair is Removal => Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1] === "string",
  );
  return { state: "ok", library: parsed.library, removed: pairs };
}
