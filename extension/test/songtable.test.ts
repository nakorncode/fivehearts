import { test } from "node:test";
import assert from "node:assert/strict";
import { pageOf, setAll, tableRows, toggle, untitled, type SongRow } from "../src/songtable.ts";
import { emptyLibrary, setHearts, setLoved, type Library } from "../src/library.ts";
import type { DetailsMap } from "../src/details.ts";

function twoCategories(): Library {
  let library: Library = { ...emptyLibrary(), categories: ["Sad"] };
  library = setHearts(library, "a", "overall", 2);
  library = setHearts(library, "a", "Sad", 5);
  library = setHearts(library, "b", "overall", 4);
  library = setHearts(library, "c", "Sad", 1);
  library = setHearts(library, "d", "overall", 3);
  return library;
}

test("tableRows keeps the selectSongs order and gives one hearts column per category", () => {
  const library = twoCategories();
  const rows = tableRows(library, {}, "overall", 1, 5);
  assert.deepEqual(
    rows.map((row) => row.videoId),
    ["a", "b", "d"],
  );
  assert.deepEqual(rows[0]!.hearts, { overall: 2, Sad: 5 });
  assert.deepEqual(rows[1]!.hearts, { overall: 4, Sad: 0 });
  assert.deepEqual(Object.keys(rows[2]!.hearts), ["overall", "Sad"]);
});

test("tableRows fills title, artist and album from details", () => {
  const details: DetailsMap = { a: { title: "Song A", artist: "Artist A", album: "Album A" } };
  const rows = tableRows(twoCategories(), details, "overall", 1, 5);
  assert.deepEqual(rows[0], {
    videoId: "a",
    title: "Song A",
    artist: "Artist A",
    album: "Album A",
    loved: undefined,
    hearts: { overall: 2, Sad: 5 },
  });
});

test("tableRows gives empty text for a song without details", () => {
  const rows = tableRows(twoCategories(), {}, "overall", 1, 5);
  assert.equal(rows[1]!.title, "");
  assert.equal(rows[1]!.artist, "");
  assert.equal(rows[1]!.album, "");
});

test("tableRows reads the date of the category it filters on", () => {
  let library = twoCategories();
  library = setLoved(library, "b", "overall", 1700000000);
  const rows = tableRows(library, {}, "overall", 1, 5);
  assert.equal(rows[1]!.loved, 1700000000);
  assert.equal(rows[0]!.loved, undefined);
});

function numbered(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

test("pageOf cuts 250 rows into pages of 100, 100 and 50", () => {
  const rows = numbered(250);
  const first = pageOf(rows, 0);
  const second = pageOf(rows, 1);
  const third = pageOf(rows, 2);
  assert.equal(first.pages, 3);
  assert.equal(first.rows.length, 100);
  assert.equal(second.rows.length, 100);
  assert.equal(second.rows[0], 100);
  assert.equal(third.rows.length, 50);
  assert.equal(third.rows[0], 200);
  assert.equal(third.page, 2);
});

test("pageOf clamps a page past the end and a negative page", () => {
  const rows = numbered(250);
  const past = pageOf(rows, 9);
  assert.equal(past.page, 2);
  assert.equal(past.rows.length, 50);
  const before = pageOf(rows, -4);
  assert.equal(before.page, 0);
  assert.equal(before.rows[0], 0);
});

test("pageOf gives one empty page for an empty list", () => {
  const result = pageOf([], 3);
  assert.deepEqual(result, { rows: [], page: 0, pages: 1 });
});

test("toggle and setAll return new sets and leave the input unchanged", () => {
  const selected = new Set(["a"]);

  const added = toggle(selected, "b");
  assert.notEqual(added, selected);
  assert.deepEqual([...added].sort(), ["a", "b"]);
  assert.deepEqual([...selected], ["a"]);

  const removed = toggle(selected, "a");
  assert.notEqual(removed, selected);
  assert.deepEqual([...removed], []);
  assert.deepEqual([...selected], ["a"]);

  const on = setAll(selected, ["b", "c"], true);
  assert.notEqual(on, selected);
  assert.deepEqual([...on].sort(), ["a", "b", "c"]);
  assert.deepEqual([...selected], ["a"]);

  const off = setAll(on, ["a", "c"], false);
  assert.notEqual(off, on);
  assert.deepEqual([...off], ["b"]);
  assert.deepEqual([...on].sort(), ["a", "b", "c"]);
});

test("untitled lists only the rows with an empty title", () => {
  const rows: SongRow[] = [
    { videoId: "a", title: "Song A", artist: "", album: "", loved: undefined, hearts: {} },
    { videoId: "b", title: "", artist: "Artist B", album: "", loved: undefined, hearts: {} },
    { videoId: "c", title: "", artist: "", album: "", loved: undefined, hearts: {} },
  ];
  assert.deepEqual(untitled(rows), ["b", "c"]);
  assert.deepEqual(untitled([]), []);
});
