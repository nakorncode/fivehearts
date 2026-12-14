import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categoryColumnKey,
  categoryNameOf,
  columnsFor,
  COLUMNS_KEY,
  isShown,
  loadHidden,
  saveHidden,
  toggleHidden,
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
