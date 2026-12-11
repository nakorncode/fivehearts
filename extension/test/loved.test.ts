import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyLibrary,
  exportText,
  getLoved,
  mergeLibrary,
  parseImport,
  removeCategory,
  renameCategory,
  setHearts,
  setLoved,
  type Library,
} from "../src/library.ts";
import { fromItems, mergeSync, sameLibrary, toItems } from "../src/sync.ts";

const dated = (): Library => setLoved(setHearts({ ...emptyLibrary(), categories: ["fun"] }, "a", "fun", 3), "a", "fun", 100);

test("a date stays through a change of hearts and goes when they are cleared", () => {
  assert.equal(getLoved(setHearts(dated(), "a", "fun", 5), "a", "fun"), 100);
  assert.equal(setHearts(dated(), "a", "fun", 0).loved, undefined);
});

test("rename moves dates and delete drops them", () => {
  assert.equal(getLoved(renameCategory(dated(), "fun", "party").library, "a", "party"), 100);
  assert.equal(removeCategory(dated(), "fun").loved, undefined);
});

test("export and import carry dates, and an import only fills gaps", () => {
  const read = parseImport(exportText(dated())).library!;
  assert.equal(getLoved(read, "a", "fun"), 100);
  assert.equal(getLoved(mergeLibrary(emptyLibrary(), read).library, "a", "fun"), 100);
  assert.equal(getLoved(mergeLibrary(setLoved(dated(), "a", "fun", 50), read).library, "a", "fun"), 50);
});

test("sync carries dates and merges them with the hearts", () => {
  const stored = fromItems(toItems(dated()));
  assert.equal(stored.state === "ok" && getLoved(stored.library, "a", "fun"), 100);
  const added = mergeSync(emptyLibrary(), emptyLibrary(), dated(), []).library;
  assert.equal(getLoved(added, "a", "fun"), 100);
  const older = setHearts(setHearts({ ...emptyLibrary(), categories: ["fun"] }, "a", "fun", 3), "b", "fun", 1);
  const merged = mergeSync(older, older, dated(), []).library;
  assert.equal(getLoved(merged, "a", "fun"), 100);
  assert.equal(getLoved(merged, "b", "fun"), undefined);
  assert.equal(sameLibrary(dated(), setLoved(dated(), "a", "fun", 101)), false);
});

test("a library without dates is unchanged by export and sync", () => {
  const plain = setHearts(emptyLibrary(), "a", "overall", 2);
  assert.equal(exportText(plain).includes("loved"), false);
  const stored = fromItems(toItems(plain));
  assert.deepEqual(stored.state === "ok" && stored.library, plain);
});

test("hearts cleared and given again before a sync keep their new date", () => {
  const again = setLoved(dated(), "a", "fun", 300);
  assert.equal(getLoved(mergeSync(dated(), again, dated(), []).library, "a", "fun"), 300);
  const removed = mergeSync(dated(), again, { ...emptyLibrary(), categories: ["fun"] }, [["a", "fun"]]);
  assert.equal(getLoved(removed.library, "a", "fun"), 300);
  assert.deepEqual(removed.removed, []);
  // The other device then takes the new date, and nothing is left to send.
  const other = mergeSync(dated(), dated(), again, []).library;
  assert.equal(sameLibrary(other, again), true);
});
