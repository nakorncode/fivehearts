// The song table dialog. Rows, paging and selection come from songtable.ts; this module draws them.
import { FILLED } from "./library.ts";
import type { Order } from "./play.ts";
import { pageOf, setAll, sortRows, toggle, untitled, type SongRow, type TableSort } from "./songtable.ts";

export type TableFilter = { category: string; lowest: number; highest: number; order: Order };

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

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(text: string, onClick: () => void): HTMLButtonElement {
  const node = element("button", "", text);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function checkbox(label: string, onChange: (on: boolean) => void): HTMLInputElement {
  const node = element("input");
  node.type = "checkbox";
  node.setAttribute("aria-label", label);
  node.addEventListener("change", () => onChange(node.checked));
  return node;
}

// A select with one option per value; the option text is the value itself.
function select(label: string, values: string[]): HTMLSelectElement {
  const node = element("select");
  node.setAttribute("aria-label", label);
  for (const value of values) {
    const option = element("option", "", value);
    option.value = value;
    node.append(option);
  }
  return node;
}

// One heart per point; a song with no hearts in a category shows a dash.
function heartsText(count: number | undefined): string {
  return count ? FILLED.repeat(count) : "-";
}

export function createTableDialog(host: TableHost): TableDialog {
  const root = element("div");
  root.id = "fivehearts-table";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Songs");

  let opened = false;
  // Counts every open and close, so a details answer that arrives later is ignored.
  let session = 0;
  let filter: TableFilter = { category: "", lowest: 1, highest: 5, order: "shuffle" };
  // The sort lasts as long as this dialog does, so it stays across a close and an open.
  let sort: TableSort = { column: "title", direction: "asc" };
  let headers: Array<[string, HTMLTableCellElement]> = [];
  let rows: SongRow[] = [];
  let page = 0;
  // Selection spans pages; it is cleared on each open and on each filter change.
  let selected = new Set<string>();
  let returnTo: HTMLElement | null = null;
  let rowBoxes: Array<[string, HTMLInputElement]> = [];

  const closeButton = button("Close", () => close());
  const previous = button("Previous", () => move(-1));
  const next = button("Next", () => move(1));
  const pageText = element("span", "fivehearts-table-page");
  const summary = element("span", "fivehearts-table-summary");
  const result = element("span", "fivehearts-table-result");
  const selectAll = checkbox("Select all on this page", (on) => {
    selected = setAll(selected, pageRows().map((row) => row.videoId), on);
    counts();
  });
  const playSelected = button("", () => playIds(selectedRows().map((row) => row.videoId), "given"));
  const playAll = button("", () => playIds(rows.map((row) => row.videoId), "given"));
  const playShuffled = button("", () => playIds(rows.map((row) => row.videoId), "shuffle"));
  const categorySelect = element("select");
  categorySelect.setAttribute("aria-label", "Category");
  const lowestSelect = select("Lowest hearts", ["1", "2", "3", "4", "5"]);
  const highestSelect = select("Highest hearts", ["1", "2", "3", "4", "5"]);
  const thead = element("thead");
  const tbody = element("tbody");
  const table = element("table");
  table.append(thead, tbody);
  const scroll = element("div", "fivehearts-table-scroll");
  scroll.append(table);
  const top = element("div", "fivehearts-table-bar");
  top.append(closeButton, previous, pageText, next);
  const filters = element("div", "fivehearts-table-bar");
  filters.append(
    element("span", "", "Category"),
    categorySelect,
    element("span", "", "Lowest hearts"),
    lowestSelect,
    element("span", "", "Highest hearts"),
    highestSelect,
  );
  const footer = element("div", "fivehearts-table-bar");
  footer.append(summary, playSelected, playAll, playShuffled, result);
  root.append(element("style", "", STYLE), top, filters, scroll, footer);

  // Clicks and keys in the table must not reach the app's own handlers; Escape closes the table.
  for (const type of ["click", "keydown", "keyup"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") {
        close();
      }
    });
  }

  categorySelect.addEventListener("change", () => changeFilter({ ...filter, category: categorySelect.value }));
  lowestSelect.addEventListener("change", () => changeFilter({ ...filter, lowest: Number(lowestSelect.value) }));
  highestSelect.addEventListener("change", () => changeFilter({ ...filter, highest: Number(highestSelect.value) }));

  const onEscape = (event: KeyboardEvent) => event.key === "Escape" && close();

  function pageRows(): SongRow[] {
    return pageOf(rows, page).rows;
  }

  function selectedRows(): SongRow[] {
    return rows.filter((row) => selected.has(row.videoId));
  }

  // One sortable header per column: the three song columns, then one per category.
  function buildHead(): void {
    const first = element("th");
    first.append(selectAll);
    const columns: Array<[string, string]> = [
      ["title", "Song"],
      ["artist", "Artist"],
      ["album", "Album"],
      ...host.categories().map((name): [string, string] => [name, host.label(name)]),
    ];
    headers = columns.map(([column, text]): [string, HTMLTableCellElement] => {
      const cell = element("th");
      cell.append(button(text, () => sortBy(column)));
      return [column, cell];
    });
    thead.replaceChildren(element("tr"));
    thead.firstElementChild!.append(first, ...headers.map(([, cell]) => cell));
    markSort();
  }

  // aria-sort is "ascending" or "descending" on the sorted column, and "none" on the others.
  function markSort(): void {
    for (const [column, cell] of headers) {
      const direction = column !== sort.column ? "none" : sort.direction === "asc" ? "ascending" : "descending";
      cell.setAttribute("aria-sort", direction);
    }
  }

  // A click on a new column sorts it ascending; a second click on the same column reverses the order.
  function sortBy(column: string): void {
    sort =
      column === sort.column
        ? { column, direction: sort.direction === "asc" ? "desc" : "asc" }
        : { column, direction: "asc" };
    rows = sortRows(rows, sort);
    markSort();
    draw();
  }

  // The filter controls show the filter in use; the category names come from the host.
  function buildFilters(): void {
    categorySelect.replaceChildren();
    for (const name of host.categories()) {
      const option = element("option", "", host.label(name));
      option.value = name;
      categorySelect.append(option);
    }
    categorySelect.value = filter.category;
    lowestSelect.value = String(filter.lowest);
    highestSelect.value = String(filter.highest);
  }

  // The matching songs of the filter, in the sort order. Paging happens after this.
  function fetchRows(): SongRow[] {
    return sortRows(host.rows(filter), sort);
  }

  // A filter change narrows the rows, goes back to page 1 and clears the selection.
  function changeFilter(next: TableFilter): void {
    filter = next;
    rows = fetchRows();
    selected = new Set();
    page = 0;
    draw();
    loadMissing();
  }

  // Redraws the rows of the current page; used on open, on a page change and when details arrive.
  function draw(): void {
    tbody.textContent = "";
    rowBoxes = [];
    const names = host.categories();
    for (const row of pageRows()) {
      const box = checkbox(`Select ${row.title || row.videoId}`, () => {
        selected = toggle(selected, row.videoId);
        counts();
      });
      rowBoxes.push([row.videoId, box]);
      const tr = element("tr");
      const first = element("td");
      first.append(box);
      const cells = [row.title, row.artist, row.album, ...names.map((name) => heartsText(row.hearts[name]))];
      tr.append(first, ...cells.map((text) => element("td", "", text)));
      tbody.append(tr);
    }
    counts();
  }

  // Updates the footer, the paging buttons and the checkboxes in place, so focus stays where it is.
  function counts(): void {
    const view = pageOf(rows, page);
    page = view.page;
    const picked = selectedRows().length;
    summary.textContent = `${rows.length} songs, ${picked} selected`;
    playSelected.textContent = `Play selected (${picked})`;
    playSelected.disabled = picked === 0;
    playAll.textContent = `Play all matching (${rows.length})`;
    playAll.disabled = rows.length === 0;
    playShuffled.textContent = `Play all matching, shuffled (${rows.length})`;
    playShuffled.disabled = rows.length === 0;
    pageText.textContent = `Page ${view.page + 1} of ${view.pages}`;
    previous.disabled = view.page === 0;
    next.disabled = view.page >= view.pages - 1;
    selectAll.checked = view.rows.length > 0 && view.rows.every((row) => selected.has(row.videoId));
    for (const [videoId, box] of rowBoxes) {
      box.checked = selected.has(videoId);
    }
  }

  function move(step: number): void {
    page += step;
    draw();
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
          rows = fetchRows();
          draw();
        }
      },
      // A failed load leaves the titles empty; the table still works without them.
      () => {},
    );
  }

  function playIds(ids: string[], order: Order): void {
    void host.play(ids, order).then((message) => (result.textContent = message));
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
    filter = next;
    rows = fetchRows();
    selected = new Set();
    page = 0;
    result.textContent = "";
    buildHead();
    buildFilters();
    draw();
    closeButton.focus();
    loadMissing();
  }

  function close(): void {
    if (!opened) {
      return;
    }
    opened = false;
    session += 1;
    document.removeEventListener("keydown", onEscape);
    root.remove();
    returnTo?.focus();
    returnTo = null;
  }

  return { open, close, isOpen: () => opened };
}
