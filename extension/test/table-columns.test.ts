import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categoryColumnKey,
  categoryNameOf,
  columnsFor,
  COLUMNS_KEY,
  isShown,
  loadHidden,
  loadOrder,
  moveColumn,
  ORDER_KEY,
  orderedColumns,
  saveHidden,
  saveOrder,
  toggleHidden,
  type ColumnDef,
} from "../src/table-columns.ts";
import type { StorageLike } from "../src/library.ts";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = Object.assign({}, initial);
  return {
    data,
    getItem: (key: string) => (Object.hasOwn(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

function blockedStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
}

test("columnsFor lists the fixed columns, then one column per category, in order", () => {
  const labels = columnsFor(["overall", "slow"]).map((column) => column.label);
  assert.deepEqual(labels, [
    "Song",
    "Artist",
    "Album",
    "Total played",
    "Last played",
    "Date loved",
    "Last changed",
    "Overall",
    "slow",
  ]);
});

test("columnsFor gives the fixed columns their ids and each category the id category:<name>", () => {
  const ids = columnsFor(["overall", "slow"]).map((column) => column.id);
  assert.deepEqual(ids, [
    "title",
    "artist",
    "album",
    "plays",
    "lastPlayed",
    "loved",
    "changed",
    "category:overall",
    "category:slow",
  ]);
});

test("categoryColumnKey prefixes the name, so a category named like a song column gets its own key", () => {
  assert.equal(categoryColumnKey("loved"), "category:loved");
  assert.equal(categoryColumnKey("overall"), "category:overall");
  assert.equal(categoryColumnKey("plays"), "category:plays");
});

test("categoryNameOf gives the name back from a category key, and null for a song column key", () => {
  assert.equal(categoryNameOf("category:loved"), "loved");
  assert.equal(categoryNameOf(categoryColumnKey("Sad")), "Sad");
  assert.equal(categoryNameOf("loved"), null);
  assert.equal(categoryNameOf("title"), null);
  assert.equal(categoryNameOf("lastPlayed"), null);
});

test("columnsFor builds each category id with categoryColumnKey", () => {
  const columns = columnsFor(["loved", "plays"]);
  assert.deepEqual(
    columns.slice(7).map((column) => column.id),
    [categoryColumnKey("loved"), categoryColumnKey("plays")],
  );
  assert.deepEqual(
    columns.slice(7).map((column) => categoryNameOf(column.id)),
    ["loved", "plays"],
  );
});

test("columnsFor gives only the Song column hideable: false", () => {
  const columns = columnsFor(["overall", "slow"]);
  const notHideable = columns.filter((column) => !column.hideable).map((column) => column.id);
  assert.deepEqual(notHideable, ["title"]);
});

test("columnsFor with no categories gives only the fixed columns", () => {
  assert.equal(columnsFor([]).length, 7);
});

test("toggleHidden on the title column returns the list unchanged", () => {
  const hidden = ["album"];
  assert.deepEqual(toggleHidden(hidden, "title"), ["album"]);
  assert.deepEqual(toggleHidden([], "title"), []);
});

test("toggleHidden twice returns the original list", () => {
  const original = ["album", "plays"];
  const once = toggleHidden(original, "loved");
  assert.deepEqual(once, ["album", "loved", "plays"]);
  assert.deepEqual(toggleHidden(once, "loved"), original);
});

test("toggleHidden gives a sorted list with no duplicates", () => {
  assert.deepEqual(toggleHidden(["plays", "album"], "artist"), ["album", "artist", "plays"]);
  assert.deepEqual(toggleHidden(["album", "album"], "loved"), ["album", "loved"]);
  assert.deepEqual(toggleHidden(["album", "album", "plays"], "album"), ["plays"]);
});

test("toggleHidden does not change its input", () => {
  const hidden = ["plays", "album"];
  toggleHidden(hidden, "artist");
  assert.deepEqual(hidden, ["plays", "album"]);
});

test("isShown is false only for a column in the hidden list", () => {
  assert.equal(isShown(["album"], "album"), false);
  assert.equal(isShown(["album"], "artist"), true);
  assert.equal(isShown([], "title"), true);
});

test("loadHidden reads the saved list", () => {
  const storage = memoryStorage({ [COLUMNS_KEY]: JSON.stringify(["album", "loved"]) });
  assert.deepEqual(loadHidden(storage), ["album", "loved"]);
});

test("loadHidden drops non-string entries", () => {
  const storage = memoryStorage({ [COLUMNS_KEY]: JSON.stringify(["album", 3, null, { id: "x" }, "loved", true]) });
  assert.deepEqual(loadHidden(storage), ["album", "loved"]);
});

test("loadHidden returns an empty list when nothing is saved", () => {
  assert.deepEqual(loadHidden(memoryStorage()), []);
});

test("loadHidden returns an empty list for bad JSON or a value that is not a list", () => {
  assert.deepEqual(loadHidden(memoryStorage({ [COLUMNS_KEY]: "{not json" })), []);
  assert.deepEqual(loadHidden(memoryStorage({ [COLUMNS_KEY]: JSON.stringify({ album: true }) })), []);
  assert.deepEqual(loadHidden(memoryStorage({ [COLUMNS_KEY]: JSON.stringify("album") })), []);
});

test("loadHidden returns an empty list when storage throws", () => {
  assert.deepEqual(loadHidden(blockedStorage()), []);
});

test("saveHidden writes the list under COLUMNS_KEY and returns true", () => {
  const storage = memoryStorage();
  assert.equal(saveHidden(storage, ["album", "loved"]), true);
  assert.equal(storage.data[COLUMNS_KEY], JSON.stringify(["album", "loved"]));
  assert.deepEqual(loadHidden(storage), ["album", "loved"]);
});

test("saveHidden returns false and does not throw when setItem throws", () => {
  assert.equal(saveHidden(blockedStorage(), ["album"]), false);
});

test("COLUMNS_KEY is fivehearts.columns.v1", () => {
  assert.equal(COLUMNS_KEY, "fivehearts.columns.v1");
});

test("ORDER_KEY is fivehearts.columnorder.v1", () => {
  assert.equal(ORDER_KEY, "fivehearts.columnorder.v1");
});

const sampleDefs: ColumnDef[] = [
  { id: "title", label: "Song", hideable: false },
  { id: "artist", label: "Artist", hideable: true },
  { id: "album", label: "Album", hideable: true },
  { id: "category:overall", label: "Overall", hideable: true },
];

test("orderedColumns with no saved order gives the default order", () => {
  assert.deepEqual(
    orderedColumns(sampleDefs, []).map((column) => column.id),
    ["title", "artist", "album", "category:overall"],
  );
});

test("orderedColumns puts the saved order first, then the rest in default order, with Song always first", () => {
  assert.deepEqual(
    orderedColumns(sampleDefs, ["category:overall", "album"]).map((column) => column.id),
    ["title", "category:overall", "album", "artist"],
  );
});

test("orderedColumns keeps Song first even when the saved order puts it later", () => {
  assert.deepEqual(
    orderedColumns(sampleDefs, ["album", "title", "artist"]).map((column) => column.id),
    ["title", "album", "artist", "category:overall"],
  );
});

test("orderedColumns ignores saved ids that match no column", () => {
  assert.deepEqual(
    orderedColumns(sampleDefs, ["nope", "album", "category:gone", "artist"]).map((column) => column.id),
    ["title", "album", "artist", "category:overall"],
  );
});

test("orderedColumns returns the same column objects it was given", () => {
  const ordered = orderedColumns(sampleDefs, ["album"]);
  assert.equal(ordered.length, sampleDefs.length);
  for (const column of ordered) {
    assert.ok(sampleDefs.includes(column));
  }
});

test("orderedColumns does not change its defs or saved arguments", () => {
  const saved = ["category:overall", "album"];
  const before = sampleDefs.map((column) => column.id);
  orderedColumns(sampleDefs, saved);
  assert.deepEqual(sampleDefs.map((column) => column.id), before);
  assert.deepEqual(saved, ["category:overall", "album"]);
});

test("moveColumn moves an id to the index given and returns a new array", () => {
  const order = ["a", "b", "c", "d"];
  assert.deepEqual(moveColumn(order, "a", 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveColumn(order, "d", 0), ["d", "a", "b", "c"]);
  assert.deepEqual(moveColumn(order, "b", 1), ["a", "b", "c", "d"]);
  assert.notEqual(moveColumn(order, "b", 1), order);
});

test("moveColumn clamps the index to the bounds of the array", () => {
  const order = ["a", "b", "c"];
  assert.deepEqual(moveColumn(order, "a", 99), ["b", "c", "a"]);
  assert.deepEqual(moveColumn(order, "c", -5), ["c", "a", "b"]);
});

test("moveColumn returns a copy when the id is not in the order", () => {
  const order = ["a", "b"];
  const moved = moveColumn(order, "zzz", 0);
  assert.deepEqual(moved, ["a", "b"]);
  assert.notEqual(moved, order);
});

test("moveColumn does not change its argument", () => {
  const order = ["a", "b", "c"];
  moveColumn(order, "a", 2);
  assert.deepEqual(order, ["a", "b", "c"]);
});

test("loadOrder reads the saved array", () => {
  const storage = memoryStorage({ [ORDER_KEY]: JSON.stringify(["album", "artist"]) });
  assert.deepEqual(loadOrder(storage), ["album", "artist"]);
});

test("loadOrder removes duplicates and keeps the first occurrence", () => {
  const storage = memoryStorage({ [ORDER_KEY]: JSON.stringify(["album", "artist", "album"]) });
  assert.deepEqual(loadOrder(storage), ["album", "artist"]);
});

test("loadOrder drops non-string entries", () => {
  const storage = memoryStorage({ [ORDER_KEY]: JSON.stringify(["album", 3, null, { id: "x" }, "artist", true]) });
  assert.deepEqual(loadOrder(storage), ["album", "artist"]);
});

test("loadOrder returns an empty array when nothing is saved", () => {
  assert.deepEqual(loadOrder(memoryStorage()), []);
});

test("loadOrder returns an empty array for bad JSON or a value that is not an array", () => {
  assert.deepEqual(loadOrder(memoryStorage({ [ORDER_KEY]: "{not json" })), []);
  assert.deepEqual(loadOrder(memoryStorage({ [ORDER_KEY]: JSON.stringify({ album: true }) })), []);
  assert.deepEqual(loadOrder(memoryStorage({ [ORDER_KEY]: JSON.stringify("album") })), []);
});

test("loadOrder returns an empty array when storage throws", () => {
  assert.deepEqual(loadOrder(blockedStorage()), []);
});

test("saveOrder writes the array under ORDER_KEY and returns true", () => {
  const storage = memoryStorage();
  assert.equal(saveOrder(storage, ["album", "artist"]), true);
  assert.equal(storage.data[ORDER_KEY], JSON.stringify(["album", "artist"]));
  assert.deepEqual(loadOrder(storage), ["album", "artist"]);
});

test("saveOrder returns false and does not throw when setItem throws", () => {
  assert.equal(saveOrder(blockedStorage(), ["album"]), false);
});
