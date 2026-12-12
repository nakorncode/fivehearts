// The song table dialog. Rows, the shown batch and selection come from songtable.ts; the state lives in table-state.ts.
// This module mounts the framework views over that state.
import { signal } from "@preact/signals";
import { Fragment, h, render, type VNode } from "preact";
import type { Order } from "./play.ts";
import { nextShown, setAll, shownRows, toggle, untitled, type SongRow } from "./songtable.ts";
import { tableBars } from "./table-bars.ts";
import { tableRows } from "./table-rows.ts";
import { applyFilter, applySort, createTableState, rateRow, refreshRows, type TableFilter } from "./table-state.ts";

export type { TableFilter } from "./table-state.ts";

export type TableHost = {
  rows: (filter: TableFilter) => SongRow[];
  categories: () => string[];
  // The header text of a category column.
  label: (name: string) => string;
  loadDetails: (videoIds: string[]) => Promise<void>;
  // Sets one category's hearts of a song; the dialog then updates that row's hearts in place.
  rate: (videoId: string, category: string, level: number) => void;
  // Resolves with the message to show.
  play: (videoIds: string[], order: Order) => Promise<string>;
};

export type TableDialog = {
  open: (filter: TableFilter) => void;
  close: () => void;
  isOpen: () => boolean;
};

// The body asks for the next batch when it is within this many pixels of its end.
const SCROLL_MARGIN = 200;

// True when some rows are still hidden and the body is within SCROLL_MARGIN pixels of its end.
export function needsMoreRows(
  shown: number,
  total: number,
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
): boolean {
  if (shown >= total) {
    return false;
  }
  return scrollHeight - (scrollTop + clientHeight) <= SCROLL_MARGIN;
}

const STYLE = `
#fivehearts-table { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.6); }
#fivehearts-table .fivehearts-table-panel { display: flex; flex-direction: column; gap: 8px; box-sizing: border-box;
  width: 96vw; height: 96vh; padding: 12px; background: #181818; color: #eee; border-radius: 10px;
  font: 13px/1.4 Roboto, sans-serif; }
#fivehearts-table .fivehearts-table-scroll { flex: 1; overflow: auto; }
#fivehearts-table table { width: 100%; border-collapse: collapse; }
#fivehearts-table th, #fivehearts-table td { padding: 4px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid #303030; }
#fivehearts-table .fivehearts-table-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
#fivehearts-table .fivehearts-table-pair { display: flex; gap: 4px; align-items: center; }
#fivehearts-table button { font: inherit; color: inherit; background: #303030; border: 0; border-radius: 6px; padding: 4px 10px; }
#fivehearts-table button:disabled { opacity: 0.4; }
#fivehearts-table th button { background: none; padding: 0; font-weight: bold; }
#fivehearts-table th[aria-sort="ascending"] button::after, #fivehearts-table th[aria-sort="descending"] button::after { content: ""; display: inline-block; margin-left: 6px; vertical-align: middle; border-left: 4px solid transparent; border-right: 4px solid transparent; }
#fivehearts-table th[aria-sort="ascending"] button::after { border-bottom: 5px solid currentColor; }
#fivehearts-table th[aria-sort="descending"] button::after { border-top: 5px solid currentColor; }
#fivehearts-table select { font: inherit; color: inherit; background: #303030; border: 0; border-radius: 6px; padding: 2px 6px; }
#fivehearts-table a { color: inherit; text-decoration: none; } #fivehearts-table a:hover { text-decoration: underline; }
`;

// The three song columns and the two play columns; the category columns follow them.
const SONG_COLUMNS: Array<[string, string]> = [
  ["title", "Song"],
  ["artist", "Artist"],
  ["album", "Album"],
  ["plays", "Plays here"],
  ["lastPlayed", "Last played here"],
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
  // The filter, the sort (which lasts as long as this dialog does), the shown count and the selection.
  const state = createTableState();
  // The message of the last play; set from the host's answer and cleared on each open.
  const result = signal("");
  let returnTo: HTMLElement | null = null;
  // The scroll area of the open table; the scroll listener is on it while the table is open.
  let scrollArea: HTMLElement | null = null;

  // Clicks and keys in the table must not reach the app's own handlers; Escape closes the table.
  for (const type of ["click", "keydown", "keyup"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") {
        close();
      }
    });
  }

  // A click closes the table only when the press also began on the backdrop, so a drag that starts
  // inside the panel and ends on the backdrop does not close it.
  let pressedOnBackdrop = false;
  root.addEventListener("mousedown", (event) => {
    pressedOnBackdrop = event.target === root;
  });
  root.addEventListener("click", (event) => {
    if (event.target === root && pressedOnBackdrop) {
      close();
    }
    pressedOnBackdrop = false;
  });

  const onEscape = (event: KeyboardEvent) => event.key === "Escape" && close();

  // Adds the next batch of rows when the owner scrolls near the end of the shown rows.
  const onScroll = () => {
    const area = scrollArea;
    if (area === null) {
      return;
    }
    const total = state.rows.value.length;
    if (needsMoreRows(state.shown.value, total, area.scrollTop, area.clientHeight, area.scrollHeight)) {
      state.shown.value = nextShown(state.shown.value, total);
      loadMissing();
    }
  };

  // A body too short to scroll gets no scroll event, so its batches are added here, one per turn, until
  // it overflows or every row is shown. It runs after open and after a filter change.
  function fillShort(): void {
    const area = scrollArea;
    if (!opened || area === null || area.clientHeight <= 0) {
      return;
    }
    const total = state.rows.value.length;
    if (state.shown.value < total && area.scrollHeight <= area.clientHeight) {
      state.shown.value = nextShown(state.shown.value, total);
      loadMissing();
      // The new rows are drawn after this turn, so the body is measured again then.
      setTimeout(fillShort, 0);
    }
  }

  // The rows drawn now: the first shown rows of the sorted rows.
  function visibleRows(): SongRow[] {
    return shownRows(state.rows.value, state.shown.value);
  }

  // The whole dialog. It reads the state signals while it renders, so a change of any of them draws it again.
  function View(): VNode {
    const rows = state.rows.value;
    const selected = state.selected.value;
    const visible = visibleRows();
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
          rows: visible,
          selected,
          allOnPage: visible.length > 0 && visible.every((row) => selected.has(row.videoId)),
          onSort: (column) => applySort(state, column),
          onToggle: (videoId) => {
            state.selected.value = toggle(state.selected.value, videoId);
          },
          onRate: (videoId, category, level) => {
            host.rate(videoId, category, level);
            state.rows.value = rateRow(state.rows.value, videoId, category, level);
          },
          onSelectPage: (on) => {
            state.selected.value = setAll(
              state.selected.value,
              visibleRows().map((row) => row.videoId),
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
      h(
        "div",
        { className: "fivehearts-table-panel" },
        tableBars({
          shown: visible.length,
          filter: state.filter.value,
          categories,
          selected: rows.filter((row) => selected.has(row.videoId)).map((row) => row.videoId),
          matching: rows.map((row) => row.videoId),
          result: result.value,
          body,
          onClose: () => close(),
          onFilter: (next) => changeFilter(next),
          onPlay: (ids, order) => playIds(ids, order),
        }),
      ),
    );
  }

  // A filter change narrows the rows, shows the first batch again and clears the selection.
  function changeFilter(next: TableFilter): void {
    applyFilter(state, next, (filter) => host.rows(filter));
    loadMissing();
    setTimeout(fillShort, 0);
  }

  // Asks for the details of the untitled rows that are shown, then reads the rows again.
  function loadMissing(): void {
    const ids = untitled(visibleRows());
    if (ids.length === 0) {
      return;
    }
    const run = session;
    host.loadDetails(ids).then(
      () => {
        if (opened && run === session) {
          refreshRows(state, (filter) => host.rows(filter));
        }
      },
      // A failed load leaves the titles empty; the table still works without them.
      () => {},
    );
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
    scrollArea = root.querySelector<HTMLElement>(".fivehearts-table-scroll");
    scrollArea?.addEventListener("scroll", onScroll);
    (root.querySelector(".fivehearts-table-bar button") as HTMLButtonElement).focus();
    loadMissing();
    setTimeout(fillShort, 0);
  }

  function close(): void {
    if (!opened) {
      return;
    }
    opened = false;
    session += 1;
    document.removeEventListener("keydown", onEscape);
    scrollArea?.removeEventListener("scroll", onScroll);
    scrollArea = null;
    render(null, root);
    root.remove();
    returnTo?.focus();
    returnTo = null;
  }

  return { open, close, isOpen: () => opened };
}
