// Merging two libraries and storing one in the browser's sync store. Pure.
import { CATEGORY, categoryNames, emptyLibrary, getHearts, parseImport, setHearts, type Library } from "./library.ts";

// chrome.storage.sync: 102400 bytes in all, 8192 per item.
const TOTAL_LIMIT = 102_400;
const CHUNK_BYTES = 7500;
export const META_KEY = "fh:meta";

export type Items = Record<string, unknown>;
export type Remote = { state: "absent" } | { state: "broken" } | { state: "ok"; library: Library };

// Three-way merge: a side that differs from base changed it; when both did, local wins.
export function mergeSync(base: Library, local: Library, remote: Library): Library {
  const names = [...new Set([...categoryNames(local), ...categoryNames(remote)])].filter((name) => {
    const had = categoryNames(base).includes(name);
    const here = categoryNames(local).includes(name);
    return here !== had ? here : categoryNames(remote).includes(name);
  });
  let merged: Library = { ...emptyLibrary(), categories: names.filter((name) => name !== CATEGORY) };
  const songs = new Set([...Object.keys(local.ratings), ...Object.keys(remote.ratings)]);
  songs.delete("__proto__");
  for (const songId of songs) {
    for (const name of names) {
      const before = getHearts(base, songId, name);
      const here = getHearts(local, songId, name);
      const hearts = here !== before ? here : getHearts(remote, songId, name);
      if (hearts > 0) {
        merged = setHearts(merged, songId, name, hearts);
      }
    }
  }
  return merged;
}

// The same ratings and categories, whatever the order of keys.
export function sameLibrary(a: Library, b: Library): boolean {
  const key = (library: Library) =>
    JSON.stringify([
      categoryNames(library).slice().sort(),
      Object.keys(library.ratings)
        .sort()
        .map((id) => [id, Object.entries(library.ratings[id]!).sort()]),
    ]);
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
export function toItems(library: Library): Items {
  const text = JSON.stringify({ version: 1, categories: library.categories, ratings: library.ratings });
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
  return checksum(text) === meta.check && parsed.library ? { state: "ok", library: parsed.library } : { state: "broken" };
}
