// The song table's state as framework signals. The row rules come from songtable.ts; this module only holds and changes them.
import { signal, type Signal } from "@preact/signals";
import { pageOf, sortRows, type SongRow, type TableSort } from "./songtable.ts";

// The filter of the song table; the dialog module re-exports it.
export type TableFilter = { category: string; lowest: number; highest: number };

export type TableState = {
  filter: Signal<TableFilter>;
  sort: Signal<TableSort>;
  page: Signal<number>;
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
    filter: signal<TableFilter>({ category: "", lowest: 1, highest: 5 }),
    sort: signal<TableSort>({ column: "title", direction: "asc" }),
    page: signal(0),
    selected: signal(new Set<string>()),
    rows: signal<SongRow[]>([]),
  };
}

// A filter change narrows the rows, clears the selection and goes back to page 0.
export function applyFilter(state: TableState, next: TableFilter, rowsFor: (filter: TableFilter) => SongRow[]): void {
  state.filter.value = next;
  state.rows.value = sortRows(rowsFor(next), state.sort.value);
  state.selected.value = new Set();
  state.page.value = 0;
}

// A sort change re-sorts the rows and keeps the selection and the page.
export function applySort(state: TableState, column: string): void {
  state.sort.value = nextSort(state.sort.value, column);
  state.rows.value = sortRows(state.rows.value, state.sort.value);
}

// Reads the rows again for the current filter, for example when song details arrive. It keeps the selection and
// the sort, and keeps the page unless the page no longer exists.
export function refreshRows(state: TableState, rowsFor: (filter: TableFilter) => SongRow[]): void {
  state.rows.value = sortRows(rowsFor(state.filter.value), state.sort.value);
  state.page.value = pageOf(state.rows.value, state.page.value).page;
}
