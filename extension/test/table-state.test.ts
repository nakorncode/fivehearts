import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilter, applySort, createTableState, nextSort, rateRow, refreshRows } from "../src/table-state.ts";
import type { SongRow } from "../src/songtable.ts";
import type { TableFilter } from "../src/table-state.ts";

function row(videoId: string, title: string, artist: string, hearts: Record<string, number> = {}): SongRow {
  return { videoId, title, artist, album: "", plays: 0, lastPlayed: 0, loved: undefined, hearts };
}

const FILTER: TableFilter = { category: "overall", lowest: 2, highest: 4 };

test("nextSort on a new column gives ascending", () => {
  assert.deepEqual(nextSort({ column: "title", direction: "desc" }, "artist"), { column: "artist", direction: "asc" });
  assert.deepEqual(nextSort({ column: "title", direction: "asc" }, "category:overall"), {
    column: "category:overall",
    direction: "asc",
  });
});

test("nextSort on the same column flips the direction", () => {
  assert.deepEqual(nextSort({ column: "title", direction: "asc" }, "title"), { column: "title", direction: "desc" });
  assert.deepEqual(nextSort({ column: "title", direction: "desc" }, "title"), { column: "title", direction: "asc" });
});

test("createTableState holds the signals with the initial filter, sort and a shown count of 100", () => {
  const state = createTableState();
  assert.deepEqual(state.filter.value, { category: null, lowest: 1, highest: 5 });
  assert.deepEqual(state.sort.value, { column: "title", direction: "asc" });
  assert.equal(state.shown.value, 100);
  assert.deepEqual([...state.selected.value], []);
  assert.deepEqual(state.rows.value, []);
});

test("applyFilter sets the filter and the sorted rows, clears the selection and shows 100 rows again", () => {
  const state = createTableState();
  state.shown.value = 300;
  state.selected.value = new Set(["old"]);
  const found = [row("b", "Beta", "x"), row("a", "Alpha", "y")];
  let asked: TableFilter | undefined;
  applyFilter(state, FILTER, (filter) => {
    asked = filter;
    return found;
  });
  assert.deepEqual(asked, FILTER);
  assert.deepEqual(state.filter.value, FILTER);
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["a", "b"],
  );
  assert.deepEqual([...state.selected.value], []);
  assert.equal(state.shown.value, 100);
});

test("applyFilter resets the shown count to 100 when the filter changes", () => {
  const state = createTableState();
  applyFilter(state, FILTER, () => [row("a", "Alpha", "Zed")]);
  state.shown.value = 200;
  applyFilter(state, { category: "fun", lowest: 1, highest: 5 }, () => [row("b", "Beta", "Amy")]);
  assert.equal(state.shown.value, 100);
});

test("applyFilter sorts the new rows by the current sort", () => {
  const state = createTableState();
  applySort(state, "artist");
  applyFilter(state, FILTER, () => [row("a", "Alpha", "Zed"), row("b", "Beta", "Amy")]);
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["b", "a"],
  );
});

test("applySort sorts the rows, keeps the selection and resets the shown count to 100", () => {
  const state = createTableState();
  applyFilter(state, FILTER, () => [row("a", "Alpha", "Zed"), row("b", "Beta", "Amy"), row("c", "Gamma", "Mia")]);
  state.shown.value = 200;
  state.selected.value = new Set(["c"]);
  applySort(state, "artist");
  assert.deepEqual(state.sort.value, { column: "artist", direction: "asc" });
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["b", "c", "a"],
  );
  assert.deepEqual([...state.selected.value], ["c"]);
  assert.equal(state.shown.value, 100);
});

test("applySort on the same column reverses the rows", () => {
  const state = createTableState();
  applyFilter(state, FILTER, () => [row("a", "Alpha", "Zed"), row("b", "Beta", "Amy")]);
  applySort(state, "title");
  assert.deepEqual(state.sort.value, { column: "title", direction: "desc" });
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["b", "a"],
  );
});

test("refreshRows reads the rows again and keeps the selection, the sort and the shown count", () => {
  const state = createTableState();
  const many = Array.from({ length: 120 }, (_, i) => row(`v${i}`, `T${String(i).padStart(3, "0")}`, "A"));
  applyFilter(state, FILTER, () => many);
  applySort(state, "title");
  state.shown.value = 200;
  state.selected.value = new Set(["v7"]);
  refreshRows(state, (filter) => {
    assert.deepEqual(filter, FILTER);
    return many.map((r) => ({ ...r, title: `X${r.title}` }));
  });
  assert.equal(state.rows.value[0].title, "XT119");
  assert.deepEqual([...state.selected.value], ["v7"]);
  assert.deepEqual(state.sort.value, { column: "title", direction: "desc" });
  assert.equal(state.shown.value, 200);
});

test("rateRow sets one category of one row, keeps the other rows in order, and does not change the input", () => {
  const rows = [row("a", "Alpha", "Zed", { overall: 2, fun: 1 }), row("b", "Beta", "Amy", { overall: 3 })];
  const next = rateRow(rows, "a", "overall", 0);
  // The rated row keeps its other category and is still in the list, though 0 is outside the filter 2 to 4.
  assert.deepEqual(
    next.map((r) => r.videoId),
    ["a", "b"],
  );
  assert.deepEqual(next[0].hearts, { overall: 0, fun: 1 });
  assert.equal(next[1], rows[1]);
  assert.deepEqual(rows[0].hearts, { overall: 2, fun: 1 });
});

test("refreshRows keeps the shown count even when fewer rows remain", () => {
  const state = createTableState();
  const many = Array.from({ length: 120 }, (_, i) => row(`v${i}`, `T${i}`, "A"));
  applyFilter(state, FILTER, () => many);
  state.shown.value = 200;
  refreshRows(state, () => [row("a", "Alpha", "Z")]);
  assert.equal(state.rows.value.length, 1);
  assert.equal(state.shown.value, 200);
});

test("applySort sorts the rows by the loved and changed dates, ascending first, with no date last", () => {
  const state = createTableState();
  const dated = [
    { ...row("a", "Alpha", "x"), loved: 300, changed: 30 },
    { ...row("b", "Beta", "x"), loved: undefined, changed: undefined },
    { ...row("c", "Gamma", "x"), loved: 100, changed: 10 },
  ];
  applyFilter(state, FILTER, () => dated);
  applySort(state, "loved");
  assert.deepEqual(state.sort.value, { column: "loved", direction: "asc" });
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["c", "a", "b"],
  );
  applySort(state, "changed");
  assert.deepEqual(state.sort.value, { column: "changed", direction: "asc" });
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["c", "a", "b"],
  );
  applySort(state, "changed");
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["a", "c", "b"],
  );
});
