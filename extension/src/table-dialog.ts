// The song table dialog. Rows, paging and selection come from songtable.ts; this module draws them.
import { FILLED } from "./library.ts";
import type { Order } from "./play.ts";
import { pageOf, setAll, toggle, untitled, type SongRow } from "./songtable.ts";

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
  let rows: SongRow[] = [];
  let page = 0;
  // Selection spans pages; it is cleared on each open.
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
  const playSelected = button("", () => playIds(selectedRows().map((row) => row.videoId)));
  const playAll = button("", () => playIds(rows.map((row) => row.videoId)));
  const thead = element("thead");
  const tbody = element("tbody");
  const table = element("table");
  table.append(thead, tbody);
  const scroll = element("div", "fivehearts-table-scroll");
  scroll.append(table);
  const top = element("div", "fivehearts-table-bar");
  top.append(closeButton, previous, pageText, next);
  const footer = element("div", "fivehearts-table-bar");
  footer.append(summary, playSelected, playAll, result);
  root.append(element("style", "", STYLE), top, scroll, footer);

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
    return pageOf(rows, page).rows;
  }

  function selectedRows(): SongRow[] {
    return rows.filter((row) => selected.has(row.videoId));
  }

  function buildHead(): void {
    const first = element("th");
    first.append(selectAll);
    const texts = ["Song", "Artist", "Album", ...host.categories().map((name) => host.label(name))];
    thead.replaceChildren(element("tr"));
    thead.firstElementChild!.append(first, ...texts.map((text) => element("th", "", text)));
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
          rows = host.rows(filter);
          draw();
        }
      },
      // A failed load leaves the titles empty; the table still works without them.
      () => {},
    );
  }

  function playIds(ids: string[]): void {
    void host.play(ids, filter.order).then((message) => (result.textContent = message));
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
    rows = host.rows(next);
    selected = new Set();
    page = 0;
    result.textContent = "";
    buildHead();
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
