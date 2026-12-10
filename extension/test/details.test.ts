import { test } from "node:test";
import assert from "node:assert/strict";
import { DETAILS_KEY, emptyDetails, loadDetails, mergeDetails, saveDetails } from "../src/details.ts";

function storage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) {
    data.set(DETAILS_KEY, initial);
  }
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const song = { ...emptyDetails(), title: "First", artist: "A", plays: 5 };

test("details are kept for rated songs only", () => {
  const store = storage();
  const seen = new Map([["one", song], ["two", song]]);
  assert.deepEqual(Object.keys(saveDetails(store, ["one"], seen)), ["one"]);
  assert.deepEqual(Object.keys(loadDetails(store).songs), ["one"]);
  saveDetails(store, [], seen);
  assert.deepEqual(loadDetails(store).songs, {});
});

test("a sighting without a value keeps the known one", () => {
  const merged = mergeDetails(song, { ...emptyDetails(), year: 2016 });
  assert.equal(merged.title, "First");
  assert.equal(merged.plays, 5);
  assert.equal(merged.year, 2016);
});

test("unreadable details are not overwritten", () => {
  const store = storage("{broken");
  saveDetails(store, ["one"], new Map([["one", song]]));
  assert.equal(store.data.get(DETAILS_KEY), "{broken");
});

test("stored values of the wrong type are dropped", () => {
  const { songs } = loadDetails(storage('{"one":{"title":7,"plays":"many","album":{"name":"x"}}}'));
  assert.deepEqual(songs.one, emptyDetails());
});
