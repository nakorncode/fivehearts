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

test("a library without dates is unchanged by export", () => {
  const plain = setHearts(emptyLibrary(), "a", "overall", 2);
  assert.equal(exportText(plain).includes("loved"), false);
});
