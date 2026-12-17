// The song table dialog. Rows, the shown batch and selection come from songtable.ts; the state lives in table-state.ts.
// This module mounts the framework views over that state.
import { signal } from "@preact/signals";
import { Fragment, h, render, type ComponentChild, type VNode } from "preact";
import type { StorageLike } from "./library.ts";
import type { IconPreset } from "./icons.ts";
import type { Order } from "./play.ts";
import { nextShown, PAGE_SIZE, setAll, shownRows, toggle, untitled, type SongRow } from "./songtable.ts";
import { tableBars } from "./table-bars.ts";
import { SELECT_WIDTH, tableRows } from "./table-rows.ts";
import { applyFilter, applySort, createTableState, rateRow, refreshRows, type TableFilter } from "./table-state.ts";
import { categoryNameOf, clampWidth, columnsFor, isShown, loadHidden, loadOrder, loadWidths, moveColumn, orderedColumns, saveHidden, saveOrder, saveWidths, toggleHidden, WIDTHS_KEY, widthFor, type ColumnDef } from "./table-columns.ts";
import { CONTROL_CSS } from "./hearts-control.ts";
import { BASE_CSS, POPOVER_CLASS, UI_CLASS } from "./style.ts";

export type { TableFilter } from "./table-state.ts";

export type TableHost = {
  rows: (filter: TableFilter) => SongRow[];
  categories: () => string[];
  // The header text of a category column.
  label: (name: string) => string;
  // The icon preset of each category, read each time the rows are drawn.
  // Until the page supplies it, every category draws the default heart.
  icons?: () => Record<string, IconPreset>;
  // Fills in the details of the songs; it rejects when they cannot be asked for. A forced load asks again
  // for songs that already have details or were given none.
  loadDetails: (videoIds: string[], force?: boolean) => Promise<void>;
  // Sets one category's hearts of a song; the dialog then updates that row's hearts in place.
  // It may return the hearts the song holds afterwards (a cancelled clear keeps them); without it the clicked level shows.
  rate: (videoId: string, category: string, level: number) => number | void;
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

// The index a dragged column drops to: the index of the first row whose midpoint is below the pointer, or the row
// count when every midpoint is above it.
export function dropIndex(rectsMidY: number[], pointerY: number): number {
  const index = rectsMidY.findIndex((midY) => midY > pointerY);
  return index === -1 ? rectsMidY.length : index;
}

// The six-dot grip icon of a Columns row, drawn with h.
function gripIcon(): VNode {
  const dots: Array<[number, number]> = [
    [9, 6],
    [15, 6],
    [9, 12],
    [15, 12],
    [9, 18],
    [15, 18],
  ];
  return h(
    "svg",
    { viewBox: "0 0 24 24", width: "1em", height: "1em", "aria-hidden": "true" },
    dots.map(([cx, cy]) => h("circle", { key: `${cx},${cy}`, cx, cy, r: "1.5", fill: "currentColor", stroke: "none" })),
  );
}

// The table's own rules come after BASE_CSS, which gives the buttons, selects, checkboxes and the popover their look.
// CONTROL_CSS gives the rating groups their size; the rating rule below drops the table's own button padding and border.
const STYLE = `${BASE_CSS}
${CONTROL_CSS}
#fivehearts-table { position: fixed; inset: 0 0 var(--fh-bar, 0px) 0; z-index: 2000; display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.6); font-size: 13px; line-height: 1.4; }
#fivehearts-table .fivehearts-table-panel { display: flex; flex-direction: column; gap: 8px; box-sizing: border-box;
  width: 96vw; height: 96%; padding: 12px; background: var(--fh-ink); border-radius: 12px; }
#fivehearts-table .fh-rating button { padding: 0; border: 0; background: none; }
#fivehearts-table .fh-title-play { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0; border: 0; background: none; color: inherit; }
#fivehearts-table .fivehearts-table-row { display: flex; gap: 6px; align-items: center; }
#fivehearts-table .fh-grip { padding: 0; border: 0; background: none; color: var(--fh-muted); cursor: grab; touch-action: none; }
#fivehearts-table .fivehearts-table-scroll { flex: 1; overflow: auto; }
#fivehearts-table table { border-collapse: collapse; table-layout: fixed; }
#fivehearts-table th, #fivehearts-table td { box-sizing: border-box; padding: 4px 8px; text-align: left; white-space: nowrap; border-bottom: 1px solid var(--fh-line); }
#fivehearts-table td { overflow: hidden; text-overflow: ellipsis; }
#fivehearts-table th { position: relative; }
#fivehearts-table .fivehearts-table-resize { position: absolute; top: 0; right: -3px; bottom: 0; width: 6px; cursor: col-resize; user-select: none; touch-action: none; z-index: 1; }
#fivehearts-table .fivehearts-table-resize::after { content: ""; position: absolute; top: 0; bottom: 0; left: 2px; width: 2px; background: transparent; }
#fivehearts-table .fivehearts-table-resize:hover::after, #fivehearts-table .fivehearts-table-resize:focus-visible::after, #fivehearts-table.fivehearts-table-resizing .fivehearts-table-resize::after { background: var(--fh-muted); }
#fivehearts-table.fivehearts-table-resizing { user-select: none; }
#fivehearts-table.fivehearts-table-resizing, #fivehearts-table.fivehearts-table-resizing * { cursor: col-resize !important; }
#fivehearts-table .fivehearts-table-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
#fivehearts-table .fivehearts-table-pair { display: flex; gap: 4px; align-items: center; }
#fivehearts-table .fivehearts-table-columns { position: relative; }
#fivehearts-table .fivehearts-table-menu { position: absolute; top: 100%; left: 0; z-index: 2; display: flex; flex-direction: column;
  gap: 6px; margin-top: 4px; padding: 8px 12px; }
#fivehearts-table .fivehearts-table-menu label { display: flex; gap: 8px; align-items: center; white-space: nowrap; }
#fivehearts-table button { padding: 4px 10px; border: 1px solid var(--fh-line); color: var(--fh-muted); }
#fivehearts-table button.fivehearts-table-primary { background: var(--fh-text); border-color: var(--fh-text); color: var(--fh-ink); }
#fivehearts-table th button { display: flex; align-items: center; max-width: 100%; border: 0; padding: 0; font-weight: bold; color: inherit; }
#fivehearts-table th button::after { flex: none; }
#fivehearts-table th .fivehearts-table-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#fivehearts-table th[aria-sort="ascending"] button::after, #fivehearts-table th[aria-sort="descending"] button::after { content: ""; display: inline-block; margin-left: 6px; vertical-align: middle; border-left: 4px solid transparent; border-right: 4px solid transparent; }
#fivehearts-table th[aria-sort="ascending"] button::after { border-bottom: 5px solid currentColor; }
#fivehearts-table th[aria-sort="descending"] button::after { border-top: 5px solid currentColor; }
#fivehearts-table a { color: inherit; text-decoration: none; } #fivehearts-table a:hover { text-decoration: underline; }
#fivehearts-table td a { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

// The sort key of a column: its id, which is category:<name> for a category column and the word for a song column.
function columnKey(column: ColumnDef): string {
  return column.id;
}

// True when the storage can be read. loadWidths gives {} both for an unreadable storage and for nothing saved, so the
// caller checks this first to keep the widths of the page when the storage is blocked.
function storageReadable(storage: StorageLike): boolean {
  try {
    storage.getItem(WIDTHS_KEY);
    return true;
  } catch (error) {
    return false;
  }
}

// The storage that holds the column choice on this device, or null when the page blocks storage.
function deviceStorage(): StorageLike | null {
  try {
    const storage: StorageLike | null | undefined = localStorage;
    return storage ?? null;
  } catch (error) {
    return null;
  }
}

export function createTableDialog(host: TableHost): TableDialog {
  const root = document.createElement("div");
  root.id = "fivehearts-table";
  root.classList.add(UI_CLASS);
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
  // The progress note of a details load, such as "Loading details: 100 of 250"; empty when none is under way.
  const loading = signal("");
  // Counts the loads, so that only the latest one writes the note.
  let loadId = 0;
  // True while Refresh details is under way.
  const refreshing = signal(false);
  // The columns the owner hid on this device, read on each open and saved when a checkbox changes.
  const hidden = signal<string[]>([]);
  // The saved column order of this device, read on each open. It lists the hideable columns; Song is always first.
  const order = signal<string[]>([]);
  // The saved column widths of this device, read on each open. A column with no width here takes its default.
  const widths = signal<Record<string, number>>({});
  // The column a pointer drag is moving, or null when no drag is under way.
  let dragging: string | null = null;
  // The column whose resize handle is being dragged, with the pointer's x position and the width when the drag began.
  let resizing: { column: string; startX: number; startWidth: number } | null = null;
  // True while the Columns menu is open.
  const columnsOpen = signal(false);
  let returnTo: HTMLElement | null = null;
  // The scroll area of the open table; the scroll listener is on it while the table is open.
  let scrollArea: HTMLElement | null = null;

  // Clicks and keys in the table must not reach the app's own handlers; Escape closes the menu or the table.
  for (const type of ["click", "keydown", "keyup"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") {
        onEscapeKey();
      }
    });
  }

  // A click closes the table only when the press also began on the backdrop, so a drag that starts
  // inside the panel and ends on the backdrop does not close it. A click outside the Columns control shuts its menu.
  let pressedOnBackdrop = false;
  root.addEventListener("mousedown", (event) => {
    pressedOnBackdrop = event.target === root;
  });
  root.addEventListener("click", (event) => {
    if (event.target === root && pressedOnBackdrop) {
      close();
    }
    pressedOnBackdrop = false;
    const target = event.target as HTMLElement | null;
    if (columnsOpen.value && target?.closest(".fivehearts-table-columns") == null) {
      columnsOpen.value = false;
    }
  });

  // A drag moves the dragged column to the row under the pointer; the saved order is written on release.
  root.addEventListener("pointermove", (event) => {
    if (resizing !== null) {
      // A release the table never heard of, such as one taken by another window, ends the drag here.
      if (event.buttons === 0) {
        endResize();
        return;
      }
      // The width follows the pointer, clamped; it is saved on release.
      const next = clampWidth(resizing.startWidth + event.clientX - resizing.startX);
      widths.value = { ...widths.value, [resizing.column]: next };
      return;
    }
    if (dragging === null) {
      return;
    }
    const rows = Array.from(root.querySelectorAll<HTMLElement>(".fivehearts-table-menu .fivehearts-table-row"));
    const midYs = rows.map((row) => {
      const box = row.getBoundingClientRect();
      return (box.top + box.bottom) / 2;
    });
    const to = dropIndex(midYs, event.clientY);
    order.value = moveColumn(hideableOrder(), dragging, to);
  });
  // Releasing or cancelling the pointer ends the drag and saves the order once.
  const endDrag = () => {
    if (dragging === null) {
      return;
    }
    dragging = null;
    saveOrderNow();
  };
  root.addEventListener("pointerup", () => {
    endDrag();
    endResize();
  });
  root.addEventListener("pointercancel", () => {
    endDrag();
    endResize();
  });

  // Escape shuts the Columns menu first; the table closes only when the menu is already shut.
  function onEscapeKey(): void {
    if (columnsOpen.value) {
      // A row drag would otherwise go on after its row is gone.
      endDrag();
      columnsOpen.value = false;
      return;
    }
    close();
  }

  const onEscape = (event: KeyboardEvent) => event.key === "Escape" && onEscapeKey();

  // Adds the next batch of rows when the owner scrolls near the end of the shown rows.
  const onScroll = () => {
    const area = scrollArea;
    if (area === null) {
      return;
    }
    const total = state.rows.value.length;
    if (needsMoreRows(state.shown.value, total, area.scrollTop, area.clientHeight, area.scrollHeight)) {
      state.shown.value = nextShown(state.shown.value, total);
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
      // The new rows are drawn after this turn, so the body is measured again then.
      setTimeout(fillShort, 0);
    }
  }

  // The rows drawn now: the first shown rows of the sorted rows.
  function visibleRows(): SongRow[] {
    return shownRows(state.rows.value, state.shown.value);
  }

  // The header text of a column: the host's label for the category's name, otherwise the label from columnsFor.
  function headerLabel(column: ColumnDef): string {
    const name = categoryNameOf(column.id);
    return name === null ? column.label : host.label(name);
  }

  // Saves the hidden list with one column toggled, then draws the table again. Song is never hidden.
  function toggleColumn(id: string): void {
    const next = toggleHidden(hidden.value, id);
    const storage = deviceStorage();
    if (storage !== null) {
      saveHidden(storage, next);
    }
    hidden.value = next;
  }

  // The hideable columns in their current order: the ids that a move reorders. Song is not among them.
  function hideableOrder(): string[] {
    return orderedColumns(columnsFor(host.categories()), order.value)
      .filter((column) => column.hideable)
      .map((column) => column.id);
  }

  // Saves the column order on this device. Blocked storage keeps the order for this page only.
  function saveOrderNow(): void {
    const storage = deviceStorage();
    if (storage !== null) {
      saveOrder(storage, order.value);
    }
  }

  // Saves the column widths on this device. Blocked storage keeps the widths for this page only.
  function saveWidthsNow(): void {
    const storage = deviceStorage();
    if (storage !== null) {
      saveWidths(storage, widths.value);
    }
  }

  // Starts a drag of a column's resize handle. The row class keeps the col-resize cursor while the pointer moves
  // anywhere in the table.
  function resizeStart(column: string, clientX: number): void {
    resizing = { column, startX: clientX, startWidth: widthFor(widths.value, column) };
    root.classList.add("fivehearts-table-resizing");
  }

  // Ends a resize drag and saves the widths once; a release without a move saves the width it had.
  function endResize(): void {
    if (resizing === null) {
      return;
    }
    resizing = null;
    root.classList.remove("fivehearts-table-resizing");
    saveWidthsNow();
  }

  // Moves a column's width by one step with the arrow keys, and saves the widths.
  function resizeStep(column: string, step: number): void {
    widths.value = { ...widths.value, [column]: clampWidth(widthFor(widths.value, column) + step) };
    saveWidthsNow();
  }

  // Moves a column one place up or down with the arrow keys, saves the order and draws the table again.
  function moveByStep(id: string, step: number): void {
    const current = hideableOrder();
    const from = current.indexOf(id);
    order.value = moveColumn(current, id, from + step);
    saveOrderNow();
  }

  // The Columns control, and its popover with a grip row and a checkbox per hideable column while the menu is open.
  // The rows come in the order given, which is the current column order.
  function columnsMenu(defs: ColumnDef[], hiddenNow: string[]): ComponentChild {
    const open = columnsOpen.value;
    const popover: ComponentChild = open
      ? h(
          "div",
          { className: `${POPOVER_CLASS} fivehearts-table-menu` },
          defs
            .filter((column) => column.hideable)
            .map((column) =>
              h(
                "div",
                { key: column.id, className: "fivehearts-table-row" },
                h(
                  "button",
                  {
                    type: "button",
                    className: "fh-grip",
                    "aria-label": `Move ${headerLabel(column)}`,
                    onPointerDown: () => {
                      dragging = column.id;
                    },
                    onKeyDown: (event: KeyboardEvent) => {
                      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                        event.preventDefault();
                        moveByStep(column.id, event.key === "ArrowUp" ? -1 : 1);
                      }
                    },
                  },
                  gripIcon(),
                ),
                h(
                  "label",
                  null,
                  h("input", {
                    type: "checkbox",
                    checked: isShown(hiddenNow, column.id),
                    onChange: () => toggleColumn(column.id),
                  }),
                  headerLabel(column),
                ),
              ),
            ),
        )
      : null;
    return h(
      "div",
      { className: "fivehearts-table-columns" },
      h(
        "button",
        {
          type: "button",
          "aria-expanded": String(open),
          onClick: () => {
            columnsOpen.value = !columnsOpen.value;
          },
        },
        "Columns",
      ),
      popover,
    );
  }

  // The whole dialog. It reads the state signals while it renders, so a change of any of them draws it again.
  function View(): VNode {
    const rows = state.rows.value;
    const selected = state.selected.value;
    const visible = visibleRows();
    const categories = host.categories().map((name): [string, string] => [name, host.label(name)]);
    // The columns in the saved order, Song first. The header, the body and the Columns menu all use this order.
    const defs = orderedColumns(columnsFor(host.categories()), order.value);
    const hiddenNow = hidden.value;
    const widthNow = widths.value;
    const columns = defs
      .filter((column) => !column.hideable || isShown(hiddenNow, column.id))
      .map((column): [string, string] => [columnKey(column), headerLabel(column)]);
    // The table is as wide as its columns: the selection column and each shown column at its width.
    const tableWidth = columns.reduce((sum, [column]) => sum + widthFor(widthNow, column), SELECT_WIDTH);
    const body = h(
      "div",
      { className: "fivehearts-table-scroll" },
      h(
        "table",
        { style: { width: `${tableWidth}px` } },
        tableRows({
          columns,
          widthOf: (column) => widthFor(widthNow, column),
          onResizeStart: (column, clientX) => resizeStart(column, clientX),
          onResizeStep: (column, step) => resizeStep(column, step),
          sort: state.sort.value,
          rows: visible,
          selected,
          allShown: visible.length > 0 && visible.every((row) => selected.has(row.videoId)),
          icons: host.icons?.() ?? {},
          onPlay: (videoId) => {
            void playIds([videoId], "given");
          },
          onSort: (column) => {
            applySort(state, column);
            // A load that failed earlier is tried again here.
            void loadMissing();
          },
          onToggle: (videoId) => {
            state.selected.value = toggle(state.selected.value, videoId);
          },
          onRate: (videoId, category, level) => {
            const held = host.rate(videoId, category, level);
            let rows = rateRow(state.rows.value, videoId, category, typeof held === "number" ? held : level);
            // The dates may have moved with the hearts; a song that left the filter keeps the dates it shows.
            const fresh = host.rows(state.filter.value).find((row) => row.videoId === videoId);
            if (fresh !== undefined) {
              rows = rows.map((row) => (row.videoId === videoId ? { ...row, loved: fresh.loved, changed: fresh.changed } : row));
            }
            state.rows.value = rows;
          },
          onSelectShown: (on) => {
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
          columnsMenu: columnsMenu(defs, hiddenNow),
          loading: loading.value,
          refreshing: refreshing.value,
          onRefresh: () => void refreshDetails(),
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
    void loadMissing();
    setTimeout(fillShort, 0);
  }

  // Asks for the details in batches, in row order, and reads the rows again after each one. It stops when the
  // table closes or opens again.
  async function loadInBatches(ids: string[], force?: boolean): Promise<void> {
    const run = session;
    loadId += 1;
    const mine = loadId;
    try {
      for (let start = 0; start < ids.length && opened && run === session; start += PAGE_SIZE) {
        if (mine === loadId) {
          loading.value = `Loading details: ${start} of ${ids.length}`;
        }
        await host.loadDetails(ids.slice(start, start + PAGE_SIZE), force);
        if (opened && run === session) {
          refreshRows(state, (filter) => host.rows(filter));
        }
      }
    } finally {
      if (mine === loadId) {
        loading.value = "";
      }
    }
  }

  // Asks for the details of every untitled row of the filter, not only the shown ones, since a sort can show any
  // row and the text columns sort by these details.
  function loadMissing(): Promise<void> {
    // A failed load leaves the titles empty; the table still works without them.
    return loadInBatches(untitled(state.rows.value)).catch(() => {});
  }

  // Asks again for the details of every row of the filter, saved or not.
  async function refreshDetails(): Promise<void> {
    const run = session;
    refreshing.value = true;
    result.value = "Refreshing song details...";
    let message = "Song details refreshed";
    try {
      refreshRows(state, (filter) => host.rows(filter));
      await loadInBatches(state.rows.value.map((row) => row.videoId), true);
    } catch (error) {
      message = "The details could not be refreshed. Try again.";
    }
    if (run === session) {
      refreshing.value = false;
      result.value = message;
    }
  }

  function playIds(ids: string[], order: Order): void {
    void host.play(ids, order).then((message) => {
      result.value = message;
    });
  }

  // Reads the hidden columns of this device; blocked storage gives none hidden.
  function readHidden(): string[] {
    const storage = deviceStorage();
    return storage === null ? [] : loadHidden(storage);
  }

  // Reads the saved column order of this device; blocked storage gives the default order.
  function readOrder(): string[] {
    const storage = deviceStorage();
    return storage === null ? [] : loadOrder(storage);
  }

  // Reads the saved column widths of this device. Storage that cannot be read keeps the widths the page already has.
  function readWidths(): void {
    const storage = deviceStorage();
    if (storage !== null && storageReadable(storage)) {
      widths.value = loadWidths(storage);
    }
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
    refreshing.value = false;
    loading.value = "";
    columnsOpen.value = false;
    hidden.value = readHidden();
    order.value = readOrder();
    readWidths();
    applyFilter(state, next, (filter) => host.rows(filter));
    render(h(View, null), root);
    scrollArea = root.querySelector<HTMLElement>(".fivehearts-table-scroll");
    scrollArea?.addEventListener("scroll", onScroll);
    (root.querySelector(".fivehearts-table-bar button") as HTMLButtonElement).focus();
    void loadMissing();
    setTimeout(fillShort, 0);
  }

  function close(): void {
    if (!opened) {
      return;
    }
    // Escape can close the table mid-drag; the release then never reaches it.
    endDrag();
    endResize();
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
