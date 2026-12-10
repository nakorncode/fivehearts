"use strict";

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  load,
  save,
  setHearts,
  getHearts,
  nextHearts,
  currentSongId,
  songIdFromHrefs,
  queueSongId,
  categoryNames,
  addCategory,
  matchesFilter,
  orderSongs,
  exportText,
  parseImport,
  mergeLibrary,
} from "../src/library.ts";
import type { Library, StorageLike } from "../src/library.ts";

const KEY = "fivehearts.library.v1";
const EMPTY = { version: 1, categories: [], ratings: {} };

function fakeStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) {
    data.set(KEY, initial);
  }
  const calls: unknown[][] = [];
  return {
    data,
    calls,
    getItem(key: string) {
      calls.push(["getItem", key]);
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      calls.push(["setItem", key, value]);
      data.set(key, value);
    },
  };
}

test("setHearts and getHearts round trip", () => {
  const library = setHearts(EMPTY, "abc", "overall", 4);
  assert.equal(getHearts(library, "abc", "overall"), 4);
  assert.equal(getHearts(library, "other", "overall"), 0);
});

test("setHearts does not mutate the argument", () => {
  const before = JSON.stringify(EMPTY);
  const library = setHearts(EMPTY, "abc", "overall", 2);
  assert.equal(JSON.stringify(EMPTY), before);
  assert.notEqual(library, EMPTY);
  assert.notEqual(library.ratings, EMPTY.ratings);
});

test("clicking the current level clears it", () => {
  assert.equal(nextHearts(3, 3), 0);
  const rated = setHearts(EMPTY, "abc", "overall", nextHearts(0, 3));
  const cleared = setHearts(rated, "abc", "overall", nextHearts(3, 3));
  assert.equal(getHearts(cleared, "abc", "overall"), 0);
  assert.deepEqual(cleared.ratings, {});
});

test("nextHearts sets a different level and caps at 5", () => {
  assert.equal(nextHearts(2, 4), 4);
  assert.equal(nextHearts(0, 9), 5);
});

test("setHearts clamps 7 to 5", () => {
  const library = setHearts(EMPTY, "abc", "overall", 7);
  assert.equal(getHearts(library, "abc", "overall"), 5);
});

test("a song with all categories cleared is removed from ratings", () => {
  const rated = setHearts(EMPTY, "abc", "overall", 2);
  const cleared = setHearts(rated, "abc", "overall", 0);
  assert.equal(Object.prototype.hasOwnProperty.call(cleared.ratings, "abc"), false);
});

test("load refuses a corrupt stored value and save does not write", () => {
  const storage = fakeStorage("{not json");
  const { library, ok } = load(storage);
  assert.equal(ok, false);
  assert.deepEqual(library, EMPTY);
  const writesBefore = storage.calls.filter((call) => call[0] === "setItem").length;
  const result = save(storage, setHearts(library, "abc", "overall", 3), ok);
  assert.equal(result, false);
  assert.equal(storage.calls.filter((call) => call[0] === "setItem").length, writesBefore);
  assert.equal(storage.data.get(KEY), "{not json");
});

test("load of a missing key gives ok true and an empty library", () => {
  const storage = fakeStorage();
  const { library, ok } = load(storage);
  assert.equal(ok, true);
  assert.deepEqual(library, EMPTY);
});

test("load of version 2 gives ok false", () => {
  const storage = fakeStorage(JSON.stringify({ version: 2, categories: [], ratings: {} }));
  const { ok } = load(storage);
  assert.equal(ok, false);
});

test("load refuses a value without a numeric version or that is not an object", () => {
  for (const text of ['{"ratings":{}}', '{"version":"1"}', "null", "[]", "5"]) {
    const storage = fakeStorage(text);
    const { ok } = load(storage);
    assert.equal(ok, false, text);
    assert.equal(save(storage, EMPTY, ok), false);
    assert.equal(storage.data.get(KEY), text);
  }
});

test("load refuses a stored ratings or categories value of the wrong shape", () => {
  for (const text of ['{"version":1,"ratings":[]}', '{"version":1,"categories":{}}']) {
    const storage = fakeStorage(text);
    const { ok } = load(storage);
    assert.equal(ok, false, text);
    assert.equal(save(storage, EMPTY, ok), false);
    assert.equal(storage.data.get(KEY), text);
  }
});

test("currentSongId prefers the player's id, then the watch URL, else null", () => {
  assert.equal(currentSongId("player1", "https://music.youtube.com/"), "player1");
  assert.equal(
    currentSongId("", "https://music.youtube.com/watch?v=abc123&list=RD"),
    "abc123",
  );
  assert.equal(currentSongId(null, "https://music.youtube.com/browse"), null);
  assert.equal(currentSongId(undefined, "https://music.youtube.com/"), null);
});

test("save writes JSON under the key and load reads it back equal", () => {
  const storage = fakeStorage();
  const { library, ok } = load(storage);
  const updated = setHearts(library, "abc", "overall", 5);
  assert.equal(save(storage, updated, ok), true);
  assert.equal(storage.data.get(KEY), JSON.stringify(updated));
  const reloaded = load(storage);
  assert.equal(reloaded.ok, true);
  assert.deepEqual(reloaded.library, updated);
});

test("songIdFromHrefs takes the v of the first watch link", () => {
  assert.equal(
    songIdFromHrefs(["/browse/x", "https://music.youtube.com/watch?v=abc123&list=RD"]),
    "abc123",
  );
  assert.equal(songIdFromHrefs(["https://music.youtube.com/watch?v=abc123"]), "abc123");
  assert.equal(songIdFromHrefs(["https://music.youtube.com/watch?list=RD"]), null);
  assert.equal(songIdFromHrefs([]), null);
  assert.equal(songIdFromHrefs("x"), null);
});

test("queueSongId reads a non-empty string videoId, else null", () => {
  assert.equal(queueSongId({ videoId: "abc123" }), "abc123");
  assert.equal(queueSongId({ videoId: "" }), null);
  assert.equal(queueSongId({}), null);
  assert.equal(queueSongId(null), null);
  assert.equal(queueSongId({ videoId: 5 }), null);
});

test("addCategory trims, appends and reports errors", () => {
  const added = addCategory(EMPTY, "  Calm  ");
  assert.equal(added.error, null);
  assert.deepEqual(added.library.categories, ["Calm"]);

  assert.equal(addCategory(EMPTY, "   ").error, "A category needs a name.");

  assert.equal(addCategory(EMPTY, "a".repeat(31)).error, "A name has at most 30 characters.");
  const thirty = addCategory(EMPTY, "a".repeat(30));
  assert.equal(thirty.error, null);
  assert.deepEqual(thirty.library.categories, ["a".repeat(30)]);

  assert.equal(addCategory(EMPTY, "overall").error, "There already is a category with this name.");
  assert.equal(addCategory(EMPTY, "OVERALL").error, "There already is a category with this name.");

  const calm = addCategory(EMPTY, "Calm").library;
  assert.equal(addCategory(calm, "calm").error, "There already is a category with this name.");
});

test("addCategory does not mutate the argument library", () => {
  const library = addCategory(EMPTY, "Calm").library;
  const rated = setHearts(library, "abc", "Calm", 3);
  const before = JSON.stringify(rated);
  const result = addCategory(rated, "Workout");
  assert.equal(result.error, null);
  assert.deepEqual(result.library?.categories, ["Calm", "Workout"]);
  assert.equal(JSON.stringify(rated), before);
});

test("categoryNames lists overall first, then names once each", () => {
  assert.deepEqual(categoryNames(EMPTY), ["overall"]);
  assert.deepEqual(categoryNames({ version: 1, categories: ["Calm"], ratings: {} }), ["overall", "Calm"]);
  assert.deepEqual(categoryNames({ version: 1, categories: ["overall", "Calm"], ratings: {} }), ["overall", "Calm"]);
  assert.deepEqual(categoryNames({ version: 1, categories: ["Calm", "Calm"], ratings: {} }), ["overall", "Calm"]);
});

test("a rating in one category leaves the other categories unchanged", () => {
  const library = addCategory(EMPTY, "Calm").library;
  const inCalm = setHearts(library, "abc", "Calm", 3);
  assert.equal(getHearts(inCalm, "abc", "Calm"), 3);
  assert.equal(getHearts(inCalm, "abc", "overall"), 0);

  const inOverall = setHearts(inCalm, "abc", "overall", 2);
  assert.equal(getHearts(inOverall, "abc", "overall"), 2);
  assert.equal(getHearts(inOverall, "abc", "Calm"), 3);
});

test("load refuses categories that hold a non-string or an empty entry", () => {
  for (const text of ['{"version":1,"categories":["Calm",3]}', '{"version":1,"categories":[""]}']) {
    const storage = fakeStorage(text);
    const { library, ok } = load(storage);
    assert.equal(ok, false, text);
    assert.deepEqual(library, EMPTY);
    assert.equal(save(storage, EMPTY, ok), false);
    assert.equal(storage.data.get(KEY), text);
  }
});

function song(songId: string, title: string, artist: string, hearts: number, index: number) {
  return { songId, title, artist, hearts, index };
}

function idsOf(items: { songId: string }[]) {
  return items.map((item) => item.songId);
}

test("matchesFilter keeps the rows that each filter key names", () => {
  assert.equal(matchesFilter(0, "all"), true);
  assert.equal(matchesFilter(5, "all"), true);
  assert.equal(matchesFilter(0, "unrated"), true);
  assert.equal(matchesFilter(1, "unrated"), false);
  assert.equal(matchesFilter(1, "rated"), true);
  assert.equal(matchesFilter(0, "rated"), false);
  assert.equal(matchesFilter(3, "three"), true);
  assert.equal(matchesFilter(5, "three"), true);
  assert.equal(matchesFilter(2, "three"), false);
  assert.equal(matchesFilter(5, "five"), true);
  assert.equal(matchesFilter(4, "five"), false);
  assert.equal(matchesFilter(0, "unknown"), true);
});

test("orderSongs playlist order sorts by index", () => {
  const items = [song("a", "A", "x", 0, 2), song("b", "B", "x", 5, 0), song("c", "C", "x", 1, 1)];
  assert.deepEqual(idsOf(orderSongs(items, "playlist")), ["b", "c", "a"]);
});

test("orderSongs hearts-high puts higher hearts first and keeps playlist order on ties", () => {
  const items = [
    song("a", "A", "x", 2, 0),
    song("b", "B", "x", 3, 2),
    song("c", "C", "x", 5, 3),
    song("d", "D", "x", 3, 1),
  ];
  assert.deepEqual(idsOf(orderSongs(items, "hearts-high")), ["c", "d", "b", "a"]);
});

test("orderSongs hearts-low puts unrated first and keeps playlist order on ties", () => {
  const items = [song("a", "A", "x", 2, 0), song("b", "B", "x", 0, 1), song("c", "C", "x", 5, 2), song("d", "D", "x", 0, 3)];
  assert.deepEqual(idsOf(orderSongs(items, "hearts-low")), ["b", "d", "a", "c"]);
});

test("orderSongs title ignores case", () => {
  const items = [song("b", "Banana", "x", 0, 0), song("a", "apple", "x", 0, 1), song("c", "Cherry", "x", 0, 2)];
  assert.deepEqual(idsOf(orderSongs(items, "title")), ["a", "b", "c"]);
});

test("orderSongs artist sorts by artist text", () => {
  const items = [song("a", "A", "Mika", 0, 0), song("b", "B", "adele", 0, 1), song("c", "C", "Zed", 0, 2)];
  assert.deepEqual(idsOf(orderSongs(items, "artist")), ["b", "a", "c"]);
});

test("orderSongs does not change the argument or its items", () => {
  const items = [song("a", "Beta", "x", 2, 0), song("b", "Alpha", "y", 5, 1)];
  const before = JSON.stringify(items);
  for (const key of ["playlist", "hearts-high", "hearts-low", "title", "artist"]) {
    const result = orderSongs(items, key);
    assert.notEqual(result, items);
    assert.equal(JSON.stringify(items), before, key);
  }
});

test("orderSongs treats a missing title as an empty string", () => {
  const items = [song("b", "B", "x", 0, 1), { songId: "n", artist: "x", hearts: 0, index: 2 }];
  assert.deepEqual(idsOf(orderSongs(items, "title")), ["n", "b"]);
});

test("exportText writes version, categories and ratings, and parseImport reads them back", () => {
  const library = { version: 1, categories: ["Calm"], ratings: { abc: { overall: 3, Calm: 5 } } };
  const text = exportText(library);
  assert.deepEqual(JSON.parse(text), library);
  const result = parseImport(text);
  assert.equal(result.error, null);
  assert.deepEqual(result.library?.categories, ["Calm"]);
  assert.deepEqual(result.library?.ratings, library.ratings);
});

test("exportText fills in missing categories and ratings", () => {
  assert.deepEqual(JSON.parse(exportText({} as Library)), { version: 1, categories: [], ratings: {} });
});

test("parseImport refuses text that is not a ratings file", () => {
  const texts = [
    "{not json",
    "null",
    "[]",
    "5",
    '{"version":2,"categories":[],"ratings":{}}',
    '{"categories":[],"ratings":{}}',
    '{"version":1,"categories":["Calm",3]}',
    '{"version":1,"categories":"Calm"}',
    '{"version":1,"ratings":[]}',
    '{"version":1,"ratings":"abc"}',
  ];
  for (const text of texts) {
    const result = parseImport(text);
    assert.equal(typeof result.error, "string", text);
    assert.equal(result.library, null, text);
  }
  assert.equal(typeof parseImport(42).error, "string");
});

test("parseImport accepts a minimal version 1 file", () => {
  const result = parseImport('{"version":1}');
  assert.equal(result.error, null);
  assert.deepEqual(result.library, EMPTY);
});

test("mergeLibrary keeps a rating already set and takes an unrated one", () => {
  const local = { version: 1, categories: [], ratings: { a: { overall: 2 }, b: { overall: 4 } } };
  const imported = { version: 1, categories: [], ratings: { a: { overall: 5, Calm: 3 }, c: { overall: 1 } } };
  const merged = mergeLibrary(local, imported).library;
  assert.equal(getHearts(merged, "a", "overall"), 2);
  assert.equal(getHearts(merged, "a", "Calm"), 3);
  assert.equal(getHearts(merged, "b", "overall"), 4);
  assert.equal(getHearts(merged, "c", "overall"), 1);
});

test("mergeLibrary ignores imported values that are not whole hearts from 1 to 5", () => {
  const local = { version: 1, categories: [], ratings: {} };
  const imported = { version: 1, ratings: { a: { overall: 9, Calm: 0, Mood: 2.7, Work: "3" } } } as unknown as Library;
  const merged = mergeLibrary(local, imported).library;
  assert.deepEqual(merged.ratings, { a: { Mood: 2 } });
});

test("mergeLibrary adds new categories and skips duplicates, blanks and long names", () => {
  const local = { version: 1, categories: ["Calm"], ratings: {} };
  const imported = {
    version: 1,
    categories: ["calm", "Workout", "overall", "OVERALL", "  Mood  ", "", "   ", "x".repeat(31), "Workout"],
    ratings: {},
  };
  const merged = mergeLibrary(local, imported).library;
  assert.deepEqual(merged.categories, ["Calm", "Workout", "Mood"]);
});

test("mergeLibrary does not change its arguments", () => {
  const local = { version: 1, categories: ["Calm"], ratings: { a: { overall: 2 } } };
  const imported = { version: 1, categories: ["Mood"], ratings: { a: { Calm: 3 }, b: { overall: 1 } } };
  const localBefore = JSON.stringify(local);
  const importedBefore = JSON.stringify(imported);
  const merged = mergeLibrary(local, imported).library;
  assert.equal(JSON.stringify(local), localBefore);
  assert.equal(JSON.stringify(imported), importedBefore);
  assert.notEqual(merged, local);
  assert.notEqual(merged.ratings, local.ratings);
  assert.deepEqual(merged.ratings, { a: { overall: 2, Calm: 3 }, b: { overall: 1 } });
});
