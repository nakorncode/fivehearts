import { test } from "node:test";
import assert from "node:assert/strict";
import { DETAILS_KEY, loadDetails, mergeDetails, saveDetails, type DetailsMap } from "../src/details.ts";
import { CATEGORY_KEY, STORAGE_KEY, emptyLibrary, setHearts } from "../src/library.ts";
import { toItems } from "../src/sync.ts";

class MemoryStorage {
  items = new Map<string, string>();
  readFails = false;
  writeFails = false;

  getItem(key: string): string | null {
    if (this.readFails) {
      throw new Error("blocked");
    }
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.writeFails) {
      throw new Error("full");
    }
    this.items.set(key, value);
  }
}

const asStorage = (storage: MemoryStorage) => storage as unknown as Storage;

const storedWith = (text: string): Storage => {
  const storage = new MemoryStorage();
  storage.items.set(DETAILS_KEY, text);
  return asStorage(storage);
};

test("the details key is its own, not the library key", () => {
  assert.equal(DETAILS_KEY, "fivehearts.details.v1");
  assert.notEqual(DETAILS_KEY, STORAGE_KEY);
  assert.notEqual(DETAILS_KEY, CATEGORY_KEY);
});

test("sync output does not carry the details", () => {
  const library = setHearts(emptyLibrary(), "a", "overall", 3);
  const text = JSON.stringify(toItems(library));
  assert.equal(text.includes("title"), false);
});

test("a null storage loads as an empty map", () => {
  assert.deepEqual(loadDetails(null), {});
});

test("a missing value loads as an empty map", () => {
  assert.deepEqual(loadDetails(asStorage(new MemoryStorage())), {});
});

test("unreadable storage loads as an empty map", () => {
  const storage = new MemoryStorage();
  storage.readFails = true;
  assert.deepEqual(loadDetails(asStorage(storage)), {});
});

test("invalid JSON loads as an empty map", () => {
  assert.deepEqual(loadDetails(storedWith("{not json")), {});
});

test("a value that is not a plain object loads as an empty map", () => {
  for (const text of ["[]", "42", "null", '"text"', "true"]) {
    assert.deepEqual(loadDetails(storedWith(text)), {}, text);
  }
});

test("only entries that are plain objects are kept", () => {
  const text = JSON.stringify({ a: { title: "A", artist: "B", album: "C" }, b: "text", c: [1], d: null });
  assert.deepEqual(loadDetails(storedWith(text)), { a: { title: "A", artist: "B", album: "C" } });
});

test("a field that is not a string reads as empty", () => {
  const text = JSON.stringify({ a: { title: 5, artist: null, album: { name: "x" } } });
  assert.deepEqual(loadDetails(storedWith(text)), { a: { title: "", artist: "", album: "" } });
});

test("a missing field reads as empty", () => {
  assert.deepEqual(loadDetails(storedWith('{"a":{"title":"T"}}')), { a: { title: "T", artist: "", album: "" } });
});

test("saved details load back unchanged", () => {
  const storage = new MemoryStorage();
  const map: DetailsMap = { a: { title: "T", artist: "R", album: "L" } };
  assert.equal(saveDetails(asStorage(storage), map), true);
  assert.equal(storage.items.get(DETAILS_KEY) !== undefined, true);
  assert.deepEqual(loadDetails(asStorage(storage)), map);
});

test("saving without storage returns false", () => {
  assert.equal(saveDetails(null, {}), false);
});

test("a failed write returns false", () => {
  const storage = new MemoryStorage();
  storage.writeFails = true;
  assert.equal(saveDetails(asStorage(storage), { a: { title: "T", artist: "", album: "" } }), false);
});

test("a merge fills in a song that is not stored yet", () => {
  const merged = mergeDetails({}, [{ videoId: "a", title: "T", artist: "R", album: "L" }]);
  assert.deepEqual(merged, { a: { title: "T", artist: "R", album: "L" } });
});

test("a merge replaces stored fields with non-empty fetched ones", () => {
  const map: DetailsMap = { a: { title: "Old", artist: "Old", album: "Old" } };
  const merged = mergeDetails(map, [{ videoId: "a", title: "New", artist: "New", album: "New" }]);
  assert.deepEqual(merged.a, { title: "New", artist: "New", album: "New" });
});

test("a merge keeps the stored value where the fetched field is empty", () => {
  const map: DetailsMap = { a: { title: "Keep", artist: "Keep", album: "Keep" } };
  const merged = mergeDetails(map, [{ videoId: "a", title: "", artist: "New", album: "" }]);
  assert.deepEqual(merged.a, { title: "Keep", artist: "New", album: "Keep" });
});

test("a merge gives empty text where there is neither a fetched nor a stored value", () => {
  const merged = mergeDetails({}, [{ videoId: "a", title: "", artist: "", album: "" }]);
  assert.deepEqual(merged, { a: { title: "", artist: "", album: "" } });
});

test("a merge skips an item with an empty videoId", () => {
  const merged = mergeDetails({}, [{ videoId: "", title: "T", artist: "R", album: "L" }]);
  assert.deepEqual(merged, {});
});

test("a merge returns a new object and does not change its input", () => {
  const map: DetailsMap = { a: { title: "Old", artist: "R", album: "L" } };
  const before = JSON.stringify(map);
  const merged = mergeDetails(map, [{ videoId: "a", title: "New", artist: "", album: "" }, { videoId: "b", title: "B", artist: "", album: "" }]);
  assert.notEqual(merged, map);
  assert.notEqual(merged.a, map.a);
  assert.equal(JSON.stringify(map), before);
  assert.deepEqual(merged.a, { title: "New", artist: "R", album: "L" });
});

test("a merge treats an id that names an inherited property as a new song", () => {
  const merged = mergeDetails({}, [{ videoId: "constructor", title: "", artist: "A", album: "" }]);
  assert.deepEqual(merged["constructor"], { title: "", artist: "A", album: "" });
});
