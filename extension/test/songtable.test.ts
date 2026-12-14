import { test } from "node:test";
import assert from "node:assert/strict";
import { nextShown, PAGE_SIZE, setAll, shownRows, sortRows, tableRows, toggle, untitled, type SongRow } from "../src/songtable.ts";
import { emptyLibrary, setChanged, setHearts, setLoved, type Library } from "../src/library.ts";
import type { DetailsMap } from "../src/details.ts";
import type { PlaysMap } from "../src/plays.ts";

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
  const rows = tableRows(library, {}, "overall", 1, 5, {});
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
  const rows = tableRows(twoCategories(), details, "overall", 1, 5, {});
  assert.deepEqual(rows[0], {
    videoId: "a",
    title: "Song A",
    artist: "Artist A",
    album: "Album A",
    plays: 0,
    lastPlayed: 0,
    loved: undefined,
    changed: undefined,
    hearts: { overall: 2, Sad: 5 },
  });
});

test("tableRows gives empty text for a song without details", () => {
  const rows = tableRows(twoCategories(), {}, "overall", 1, 5, {});
  assert.equal(rows[1]!.title, "");
  assert.equal(rows[1]!.artist, "");
  assert.equal(rows[1]!.album, "");
});

test("tableRows reads the date of the category it filters on", () => {
  let library = twoCategories();
  library = setLoved(library, "b", "overall", 1700000000);
  const rows = tableRows(library, {}, "overall", 1, 5, {});
  assert.equal(rows[1]!.loved, 1700000000);
  assert.equal(rows[0]!.loved, undefined);
});

test("tableRows reads the changed date of the category it filters on", () => {
  let library = twoCategories();
  library = setChanged(library, "b", "overall", 1700000100);
  const rows = tableRows(library, {}, "overall", 1, 5, {});
  assert.equal(rows[1]!.changed, 1700000100);
  assert.equal(rows[0]!.changed, undefined);
});

test("tableRows with All reads the changed dates from Overall", () => {
  let library = twoCategories();
  library = setChanged(library, "b", "overall", 1700000100);
  library = setChanged(library, "a", "Sad", 1600000100);
  const rows = tableRows(library, {}, null, 1, 5, {});
  assert.equal(rows[1]!.changed, 1700000100);
  assert.equal(rows[0]!.changed, undefined);
});

test("tableRows with All keeps a song rated in any category, and drops a song rated 0 everywhere", () => {
  let library = twoCategories();
  library = { ...library, ratings: { ...library.ratings, z: {} } };
  const rows = tableRows(library, {}, null, 1, 5, {});
  assert.deepEqual(
    rows.map((row) => row.videoId),
    ["a", "b", "c", "d"],
  );
  assert.deepEqual(rows[0]!.hearts, { overall: 2, Sad: 5 });
});

test("tableRows with All keeps a song rated 5 in one category and 0 in the others, for the range 5 to 5", () => {
  let library: Library = { ...emptyLibrary(), categories: ["Sad"] };
  library = setHearts(library, "a", "Sad", 5);
  library = setHearts(library, "b", "overall", 4);
  assert.deepEqual(
    tableRows(library, {}, null, 5, 5, {}).map((row) => row.videoId),
    ["a"],
  );
});

test("tableRows with All reads the loved dates from Overall", () => {
  let library = twoCategories();
  library = setLoved(library, "b", "overall", 1700000000);
  library = setLoved(library, "a", "Sad", 1600000000);
  const rows = tableRows(library, {}, null, 1, 5, {});
  assert.equal(rows[1]!.loved, 1700000000);
  assert.equal(rows[0]!.loved, undefined);
});

test("tableRows filters a category named All by that category's own hearts", () => {
  let library: Library = { ...emptyLibrary(), categories: ["All"] };
  library = setHearts(library, "a", "All", 3);
  library = setHearts(library, "b", "overall", 5);
  library = setLoved(library, "a", "All", 1600000000);
  const rows = tableRows(library, {}, "All", 1, 5, {});
  assert.deepEqual(rows.map((row) => row.videoId), ["a"]);
  assert.equal(rows[0]!.loved, 1600000000);
});

test("tableRows gives the count and the last play time of a played song", () => {
  const plays: PlaysMap = { a: { total: 3, last: 1700000000000 } };
  const rows = tableRows(twoCategories(), {}, "overall", 1, 5, plays);
  assert.equal(rows[0]!.plays, 3);
  assert.equal(rows[0]!.lastPlayed, 1700000000000);
});

test("tableRows gives zero for a song that was never played", () => {
  const plays: PlaysMap = { a: { total: 3, last: 1700000000000 } };
  const rows = tableRows(twoCategories(), {}, "overall", 1, 5, plays);
  assert.equal(rows[1]!.videoId, "b");
  assert.equal(rows[1]!.plays, 0);
  assert.equal(rows[1]!.lastPlayed, 0);
});

test("tableRows ignores an entry for a song that is not in the rows", () => {
  const plays: PlaysMap = { z: { total: 9, last: 5 } };
  const rows = tableRows(twoCategories(), {}, "overall", 1, 5, plays);
  assert.deepEqual(
    rows.map((row) => [row.videoId, row.plays, row.lastPlayed]),
    [
      ["a", 0, 0],
      ["b", 0, 0],
      ["d", 0, 0],
    ],
  );
});

function numbered(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

test("the batch size is 100", () => {
  assert.equal(PAGE_SIZE, 100);
});

test("shownRows cuts the first rows for a shown count", () => {
  const rows = numbered(250);
  const first = shownRows(rows, 100);
  assert.equal(first.length, 100);
  assert.equal(first[0], 0);
  assert.equal(first[99], 99);
  const more = shownRows(rows, 200);
  assert.equal(more.length, 200);
  assert.equal(more[199], 199);
});

test("shownRows gives every row when the shown count is larger than the total", () => {
  assert.deepEqual(shownRows(numbered(3), 100), [0, 1, 2]);
  assert.deepEqual(shownRows(numbered(250), 1000).length, 250);
});

test("shownRows gives no rows for an empty list or a count below one", () => {
  assert.deepEqual(shownRows([], 100), []);
  assert.deepEqual(shownRows(numbered(3), 0), []);
  assert.deepEqual(shownRows(numbered(3), -4), []);
  assert.deepEqual(shownRows(numbered(3), Number.NaN), []);
});

test("nextShown adds 100 to the shown count", () => {
  assert.equal(nextShown(0, 250), 100);
  assert.equal(nextShown(100, 250), 200);
});

test("nextShown never gives more than the total", () => {
  assert.equal(nextShown(200, 250), 250);
  assert.equal(nextShown(250, 250), 250);
  assert.equal(nextShown(100, 3), 3);
});

test("nextShown gives zero for an empty list", () => {
  assert.equal(nextShown(100, 0), 0);
  assert.equal(nextShown(0, 0), 0);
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
    { videoId: "a", title: "Song A", artist: "", album: "", plays: 0, lastPlayed: 0, loved: undefined, hearts: {} },
    { videoId: "b", title: "", artist: "Artist B", album: "", plays: 0, lastPlayed: 0, loved: undefined, hearts: {} },
    { videoId: "c", title: "", artist: "", album: "", plays: 0, lastPlayed: 0, loved: undefined, hearts: {} },
  ];
  assert.deepEqual(untitled(rows), ["b", "c"]);
  assert.deepEqual(untitled([]), []);
});

function sortRow(videoId: string, title: string, artist: string, album: string, hearts: Record<string, number> = {}): SongRow {
  return { videoId, title, artist, album, plays: 0, lastPlayed: 0, loved: undefined, hearts };
}

function idsOf(rows: SongRow[]): string[] {
  return rows.map((row) => row.videoId);
}

test("sortRows sorts the text columns ascending and descending", () => {
  const rows = [
    sortRow("a", "Beta", "Zed", "Mid"),
    sortRow("b", "Alpha", "Mid", "Zed"),
    sortRow("c", "Gamma", "Ann", "Ann"),
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "title", direction: "asc" })), ["b", "a", "c"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "title", direction: "desc" })), ["c", "a", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "artist", direction: "asc" })), ["c", "b", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "artist", direction: "desc" })), ["a", "b", "c"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "album", direction: "asc" })), ["c", "a", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "album", direction: "desc" })), ["b", "a", "c"]);
});

test("sortRows sorts a category column by hearts ascending and descending", () => {
  const rows = [
    sortRow("a", "A", "", "", { overall: 4, Sad: 1 }),
    sortRow("b", "B", "", "", { overall: 2, Sad: 5 }),
    sortRow("c", "C", "", "", { overall: 3, Sad: 5 }),
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:overall", direction: "asc" })), ["b", "c", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:overall", direction: "desc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:Sad", direction: "asc" })), ["a", "b", "c"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:Sad", direction: "desc" })), ["b", "c", "a"]);
});

test("sortRows sorts a category named like a song column by its own hearts", () => {
  const rows = [
    { ...sortRow("a", "A", "", "", { loved: 1, plays: 4, title: 2 }), loved: 900, plays: 0 },
    { ...sortRow("b", "B", "", "", { loved: 5, plays: 2, title: 3 }), loved: 100, plays: 9 },
    { ...sortRow("c", "C", "", "", { loved: 3, plays: 1, title: 1 }), loved: 500, plays: 5 },
  ];
  // The hearts of the category loved: a 1, b 5, c 3.
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:loved", direction: "asc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:loved", direction: "desc" })), ["b", "c", "a"]);
  // The hearts of the category plays, not the play count.
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:plays", direction: "asc" })), ["c", "b", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:plays", direction: "desc" })), ["a", "b", "c"]);
  // The hearts of the category title, not the title text: a 2, b 3, c 1.
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:title", direction: "asc" })), ["c", "a", "b"]);
});

test("sortRows keeps the song column loved on the date, not on a category named loved", () => {
  const rows = [
    { ...sortRow("a", "A", "", "", { loved: 1 }), loved: 900 },
    { ...sortRow("b", "B", "", "", { loved: 5 }), loved: 100 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "asc" })), ["b", "a"]);
});

test("sortRows sorts a category key by hearts, with ties falling back to title and video id", () => {
  const rows = [
    sortRow("b", "Two", "", "", { loved: 2 }),
    sortRow("c", "One", "", "", { loved: 2 }),
    sortRow("a", "One", "", "", { loved: 2 }),
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:loved", direction: "asc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:loved", direction: "desc" })), ["a", "c", "b"]);
});

test("sortRows sorts the plays column as numbers, ascending and descending", () => {
  const rows = [
    { ...sortRow("a", "A", "", ""), plays: 10 },
    { ...sortRow("b", "B", "", ""), plays: 2 },
    { ...sortRow("c", "C", "", ""), plays: 0 },
  ];
  // As text "10" sorts before "2"; the numbers must give 0, 2, 10.
  assert.deepEqual(idsOf(sortRows(rows, { column: "plays", direction: "asc" })), ["c", "b", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "plays", direction: "desc" })), ["a", "b", "c"]);
});

test("sortRows sorts the lastPlayed column as numbers, ascending and descending", () => {
  const rows = [
    { ...sortRow("a", "A", "", ""), lastPlayed: 5 },
    { ...sortRow("b", "B", "", ""), lastPlayed: 100 },
    { ...sortRow("c", "C", "", ""), lastPlayed: 0 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "lastPlayed", direction: "asc" })), ["c", "a", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "lastPlayed", direction: "desc" })), ["b", "a", "c"]);
});

test("sortRows reads the plays field, not a hearts entry with the same name", () => {
  const rows = [
    { ...sortRow("x", "X", "", "", { plays: 9 }), plays: 1 },
    { ...sortRow("y", "Y", "", "", { plays: 0 }), plays: 5 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "plays", direction: "asc" })), ["x", "y"]);
});

test("sortRows puts empty text last in both directions", () => {
  const rows = [
    sortRow("x", "", "", ""),
    sortRow("y", "Beta", "", ""),
    sortRow("z", "Alpha", "", ""),
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "title", direction: "asc" })), ["z", "y", "x"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "title", direction: "desc" })), ["y", "z", "x"]);
});

test("sortRows breaks ties by title, then video id, and the direction does not reverse them", () => {
  const rows = [
    sortRow("b", "Two", "", ""),
    sortRow("c", "One", "", ""),
    sortRow("a", "One", "", ""),
  ];
  // All hearts are equal, so the category order is a tie.
  const tied = rows.map((row) => ({ ...row, hearts: { overall: 1 } }));
  assert.deepEqual(idsOf(sortRows(tied, { column: "category:overall", direction: "asc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(tied, { column: "category:overall", direction: "desc" })), ["a", "c", "b"]);
  // Equal titles fall back to video id ascending, in both directions.
  const same = [sortRow("c", "Same", "", ""), sortRow("a", "Same", "", ""), sortRow("b", "Same", "", "")];
  assert.deepEqual(idsOf(sortRows(same, { column: "title", direction: "asc" })), ["a", "b", "c"]);
  assert.deepEqual(idsOf(sortRows(same, { column: "title", direction: "desc" })), ["a", "b", "c"]);
});

test("sortRows counts a missing category value as zero", () => {
  const rows = [
    sortRow("a", "A", "", "", { overall: 2 }),
    sortRow("b", "B", "", "", {}),
    sortRow("c", "C", "", "", { Sad: 1 }),
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:Sad", direction: "asc" })), ["a", "b", "c"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "category:Sad", direction: "desc" })), ["c", "a", "b"]);
});

test("sortRows returns a new array and leaves the input unchanged", () => {
  const rows = [sortRow("b", "Beta", "", ""), sortRow("a", "Alpha", "", "")];
  const result = sortRows(rows, { column: "title", direction: "asc" });
  assert.notEqual(result, rows);
  assert.deepEqual(idsOf(result), ["a", "b"]);
  assert.deepEqual(idsOf(rows), ["b", "a"]);
});

test("sortRows sorts the loved column as numbers, ascending and descending", () => {
  const rows = [
    { ...sortRow("a", "A", "", ""), loved: 300 },
    { ...sortRow("b", "B", "", ""), loved: 100 },
    { ...sortRow("c", "C", "", ""), loved: 200 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "asc" })), ["b", "c", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "desc" })), ["a", "c", "b"]);
});

test("sortRows puts rows without a loved date last in both directions", () => {
  const rows = [
    { ...sortRow("x", "X", "", ""), loved: undefined },
    { ...sortRow("y", "Y", "", ""), loved: 200 },
    { ...sortRow("z", "Z", "", ""), loved: 100 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "asc" })), ["z", "y", "x"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "desc" })), ["y", "z", "x"]);
});

test("sortRows breaks loved ties by title, then video id, in both directions", () => {
  const rows = [
    { ...sortRow("b", "Two", "", ""), loved: 5 },
    { ...sortRow("c", "One", "", ""), loved: 5 },
    { ...sortRow("a", "One", "", ""), loved: 5 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "asc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "loved", direction: "desc" })), ["a", "c", "b"]);
});

test("sortRows sorts the changed column as numbers, ascending and descending", () => {
  const rows = [
    { ...sortRow("a", "A", "", ""), changed: 300 },
    { ...sortRow("b", "B", "", ""), changed: 100 },
    { ...sortRow("c", "C", "", ""), changed: 200 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "asc" })), ["b", "c", "a"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "desc" })), ["a", "c", "b"]);
});

test("sortRows puts rows without a changed date last in both directions", () => {
  const rows = [
    { ...sortRow("x", "X", "", ""), changed: undefined },
    { ...sortRow("y", "Y", "", ""), changed: 200 },
    { ...sortRow("z", "Z", "", ""), changed: 100 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "asc" })), ["z", "y", "x"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "desc" })), ["y", "z", "x"]);
});

test("sortRows breaks changed ties by title, then video id, in both directions", () => {
  const rows = [
    { ...sortRow("b", "Two", "", ""), changed: 5 },
    { ...sortRow("c", "One", "", ""), changed: 5 },
    { ...sortRow("a", "One", "", ""), changed: 5 },
  ];
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "asc" })), ["a", "c", "b"]);
  assert.deepEqual(idsOf(sortRows(rows, { column: "changed", direction: "desc" })), ["a", "c", "b"]);
});
