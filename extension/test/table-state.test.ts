import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilter, applySort, createTableState, nextSort, refreshRows } from "../src/table-state.ts";
import type { SongRow } from "../src/songtable.ts";
import type { TableFilter } from "../src/table-state.ts";

function row(videoId: string, title: string, artist: string, hearts: Record<string, number> = {}): SongRow {
  return { videoId, title, artist, album: "", plays: 0, lastPlayed: 0, loved: undefined, hearts };
}

const FILTER: TableFilter = { category: "overall", lowest: 2, highest: 4 };

test("nextSort on a new column gives ascending", () => {
  assert.deepEqual(nextSort({ column: "title", direction: "desc" }, "artist"), { column: "artist", direction: "asc" });
  assert.deepEqual(nextSort({ column: "title", direction: "asc" }, "overall"), { column: "overall", direction: "asc" });
});

test("nextSort on the same column flips the direction", () => {
  assert.deepEqual(nextSort({ column: "title", direction: "asc" }, "title"), { column: "title", direction: "desc" });
  assert.deepEqual(nextSort({ column: "title", direction: "desc" }, "title"), { column: "title", direction: "asc" });
});

test("createTableState holds the five signals with the initial filter and sort", () => {
  const state = createTableState();
  assert.deepEqual(state.filter.value, { category: "", lowest: 1, highest: 5 });
  assert.deepEqual(state.sort.value, { column: "title", direction: "asc" });
  assert.equal(state.page.value, 0);
  assert.deepEqual([...state.selected.value], []);
  assert.deepEqual(state.rows.value, []);
});

test("applyFilter sets the filter, the sorted rows, clears the selection and returns to page 0", () => {
  const state = createTableState();
  state.page.value = 3;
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
  assert.equal(state.page.value, 0);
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

test("applySort sorts the rows and keeps the selection and the page", () => {
  const state = createTableState();
  applyFilter(state, FILTER, () => [row("a", "Alpha", "Zed"), row("b", "Beta", "Amy"), row("c", "Gamma", "Mia")]);
  state.page.value = 2;
  state.selected.value = new Set(["c"]);
  applySort(state, "artist");
  assert.deepEqual(state.sort.value, { column: "artist", direction: "asc" });
  assert.deepEqual(
    state.rows.value.map((r) => r.videoId),
    ["b", "c", "a"],
  );
  assert.deepEqual([...state.selected.value], ["c"]);
  assert.equal(state.page.value, 2);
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

test("refreshRows reads the rows again and keeps the selection, the sort and the page", () => {
  const state = createTableState();
  const many = Array.from({ length: 120 }, (_, i) => row(`v${i}`, `T${String(i).padStart(3, "0")}`, "A"));
  applyFilter(state, FILTER, () => many);
  applySort(state, "title");
  state.page.value = 1;
  state.selected.value = new Set(["v7"]);
  refreshRows(state, (filter) => {
    assert.deepEqual(filter, FILTER);
    return many.map((r) => ({ ...r, title: `X${r.title}` }));
  });
  assert.equal(state.rows.value[0].title, "XT119");
  assert.deepEqual([...state.selected.value], ["v7"]);
  assert.deepEqual(state.sort.value, { column: "title", direction: "desc" });
  assert.equal(state.page.value, 1);
});

test("refreshRows pulls the page back when fewer rows remain", () => {
  const state = createTableState();
  const many = Array.from({ length: 120 }, (_, i) => row(`v${i}`, `T${i}`, "A"));
  applyFilter(state, FILTER, () => many);
  state.page.value = 2;
  refreshRows(state, () => [row("a", "Alpha", "Z")]);
  assert.equal(state.page.value, 0);
});
