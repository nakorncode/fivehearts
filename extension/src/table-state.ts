// The song table's state as framework signals. The row rules come from songtable.ts; this module only holds and changes them.
import { signal, type Signal } from "@preact/signals";
import { PAGE_SIZE, sortRows, type SongRow, type TableSort } from "./songtable.ts";

// The filter of the song table; the dialog module re-exports it. A null category is All.
export type TableFilter = { category: string | null; lowest: number; highest: number };

export type TableState = {
  filter: Signal<TableFilter>;
  sort: Signal<TableSort>;
  // How many rows of the sorted list are shown; it grows by a batch as the owner scrolls.
  shown: Signal<number>;
  selected: Signal<Set<string>>;
  rows: Signal<SongRow[]>;
};

// A new column sorts ascending; the same column flips between ascending and descending.
export function nextSort(current: TableSort, column: string): TableSort {
  if (column !== current.column) {
    return { column, direction: "asc" };
  }
  return { column, direction: current.direction === "asc" ? "desc" : "asc" };
}

export function createTableState(): TableState {
  return {
    filter: signal<TableFilter>({ category: null, lowest: 1, highest: 5 }),
    sort: signal<TableSort>({ column: "title", direction: "asc" }),
    shown: signal(PAGE_SIZE),
    selected: signal(new Set<string>()),
    rows: signal<SongRow[]>([]),
  };
}

// A filter change narrows the rows, clears the selection and shows the first batch again.
export function applyFilter(state: TableState, next: TableFilter, rowsFor: (filter: TableFilter) => SongRow[]): void {
  state.filter.value = next;
  state.rows.value = sortRows(rowsFor(next), state.sort.value);
  state.selected.value = new Set();
  state.shown.value = PAGE_SIZE;
}

// A sort change re-sorts the rows, keeps the selection and shows the first batch again. The column may be any
// column of the song table, including loved and changed.
export function applySort(state: TableState, column: string): void {
  state.sort.value = nextSort(state.sort.value, column);
  state.rows.value = sortRows(state.rows.value, state.sort.value);
  state.shown.value = PAGE_SIZE;
}

// Returns the rows with one category's hearts of one song set to the level. Every other row is kept as it is, and
// the rows are neither filtered nor sorted, so a rated row stays in place even when it leaves the filter.
export function rateRow(rows: SongRow[], videoId: string, category: string, level: number): SongRow[] {
  return rows.map((row) =>
    row.videoId === videoId ? { ...row, hearts: { ...row.hearts, [category]: level } } : row,
  );
}

// Reads the rows again for the current filter, for example when song details arrive. It keeps the selection, the
// sort and the shown count.
export function refreshRows(state: TableState, rowsFor: (filter: TableFilter) => SongRow[]): void {
  state.rows.value = sortRows(rowsFor(state.filter.value), state.sort.value);
}
