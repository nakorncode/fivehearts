// The song table dialog. Rows, paging and selection come from songtable.ts; the state lives in table-state.ts.
// This module mounts the framework views over that state.
import { signal } from "@preact/signals";
import { Fragment, h, render, type VNode } from "preact";
import type { Order } from "./play.ts";
import { pageOf, setAll, sortRows, toggle, untitled, type SongRow } from "./songtable.ts";
import { tableBars } from "./table-bars.ts";
import { tableRows } from "./table-rows.ts";
import { applyFilter, applySort, createTableState, type TableFilter } from "./table-state.ts";

export type { TableFilter } from "./table-state.ts";

export type TableHost = {
  rows: (filter: TableFilter) => SongRow[];
  categories: () => string[];
  // The header text of a category column.
  label: (name: string) => string;
  loadDetails: (videoIds: string[]) => Promise<void>;
  // Resolves with the message to show.
  play: (videoIds: string[], order: Order) => Promise<string>;
};

export type TableDialog = {
  open: (filter: TableFilter) => void;
  close: () => void;
  isOpen: () => boolean;
};

const STYLE = `
#fivehearts-table { position: fixed; inset: 2vh 2vw; z-index: 2000; display: flex; flex-direction: column; gap: 8px; padding: 12px;
  background: #181818; color: #eee; border-radius: 10px; font: 13px/1.4 Roboto, sans-serif; }
#fivehearts-table .fivehearts-table-scroll { flex: 1; overflow: auto; }
#fivehearts-table table { width: 100%; border-collapse: collapse; }
#fivehearts-table th, #fivehearts-table td { padding: 4px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid #303030; }
#fivehearts-table .fivehearts-table-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
#fivehearts-table button { font: inherit; color: inherit; background: #303030; border: 0; border-radius: 6px; padding: 4px 10px; }
#fivehearts-table button:disabled { opacity: 0.4; }
#fivehearts-table th button { background: none; padding: 0; font-weight: bold; }
#fivehearts-table select { font: inherit; color: inherit; background: #303030; border: 0; border-radius: 6px; padding: 2px 6px; }
`;

// The three song columns; the category columns follow them.
const SONG_COLUMNS: Array<[string, string]> = [
  ["title", "Song"],
  ["artist", "Artist"],
  ["album", "Album"],
];

export function createTableDialog(host: TableHost): TableDialog {
  const root = document.createElement("div");
  root.id = "fivehearts-table";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Songs");

  let opened = false;
  // Counts every open and close, so a details answer that arrives later is ignored.
  let session = 0;
  // The filter, the sort (which lasts as long as this dialog does), the page and the selection.
  const state = createTableState();
  // The message of the last play; set from the host's answer and cleared on each open.
  const result = signal("");
  let returnTo: HTMLElement | null = null;

  // Clicks and keys in the table must not reach the app's own handlers; Escape closes the table.
  for (const type of ["click", "keydown", "keyup"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") {
        close();
      }
    });
  }

  const onEscape = (event: KeyboardEvent) => event.key === "Escape" && close();

  function pageRows(): SongRow[] {
    return pageOf(state.rows.value, state.page.value).rows;
  }

  // The whole dialog. It reads the state signals while it renders, so a change of any of them draws it again.
  function View(): VNode {
    const rows = state.rows.value;
    const selected = state.selected.value;
    const view = pageOf(rows, state.page.value);
    const categories = host.categories().map((name): [string, string] => [name, host.label(name)]);
    const body = h(
      "div",
      { className: "fivehearts-table-scroll" },
      h(
        "table",
        null,
        tableRows({
          columns: [...SONG_COLUMNS, ...categories],
          sort: state.sort.value,
          rows: view.rows,
          selected,
          allOnPage: view.rows.length > 0 && view.rows.every((row) => selected.has(row.videoId)),
          onSort: (column) => applySort(state, column),
          onToggle: (videoId) => {
            state.selected.value = toggle(state.selected.value, videoId);
          },
          onSelectPage: (on) => {
            state.selected.value = setAll(
              state.selected.value,
              pageRows().map((row) => row.videoId),
              on,
            );
          },
        }),
      ),
    );
    return h(
      Fragment,
      null,
      h("style", null, STYLE),
      tableBars({
        page: view.page,
        pages: view.pages,
        filter: state.filter.value,
        categories,
        selected: rows.filter((row) => selected.has(row.videoId)).map((row) => row.videoId),
        matching: rows.map((row) => row.videoId),
        result: result.value,
        body,
        onClose: () => close(),
        onPrevious: () => move(-1),
        onNext: () => move(1),
        onFilter: (next) => changeFilter(next),
        onPlay: (ids, order) => playIds(ids, order),
      }),
    );
  }

  // A filter change narrows the rows, goes back to page 1 and clears the selection.
  function changeFilter(next: TableFilter): void {
    applyFilter(state, next, (filter) => host.rows(filter));
    loadMissing();
  }

  function move(step: number): void {
    state.page.value = pageOf(state.rows.value, state.page.value + step).page;
    loadMissing();
  }

  // Asks for the details of the untitled rows on the visible page, then reads the rows again.
  function loadMissing(): void {
    const ids = untitled(pageRows());
    if (ids.length === 0) {
      return;
    }
    const run = session;
    host.loadDetails(ids).then(
      () => {
        if (opened && run === session) {
          refreshRows();
        }
      },
      // A failed load leaves the titles empty; the table still works without them.
      () => {},
    );
  }

  // Reads the rows again when details arrive. Unlike applyFilter, this keeps the selection and the page; the
  // rows are sorted by the current sort, as applyFilter does.
  function refreshRows(): void {
    state.rows.value = sortRows(host.rows(state.filter.value), state.sort.value);
    state.page.value = pageOf(state.rows.value, state.page.value).page;
  }

  function playIds(ids: string[], order: Order): void {
    void host.play(ids, order).then((message) => {
      result.value = message;
    });
  }

  function open(next: TableFilter): void {
    if (!opened) {
      // Focus goes back to the element that had it, the button that opened the table.
      returnTo = document.activeElement as HTMLElement | null;
      document.body.append(root);
      document.addEventListener("keydown", onEscape);
    }
    opened = true;
    session += 1;
    result.value = "";
    applyFilter(state, next, (filter) => host.rows(filter));
    render(h(View, null), root);
    (root.querySelector(".fivehearts-table-bar button") as HTMLButtonElement).focus();
    loadMissing();
  }

  function close(): void {
    if (!opened) {
      return;
    }
    opened = false;
    session += 1;
    document.removeEventListener("keydown", onEscape);
    render(null, root);
    root.remove();
    returnTo?.focus();
    returnTo = null;
  }

  return { open, close, isOpen: () => opened };
}
