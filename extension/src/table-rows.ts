// The song table's header and rows, drawn with Preact. The component takes props and holds no state.
import { Fragment, h, type ComponentChild, type VNode } from "preact";
import { FILLED } from "./library.ts";
import { lastPlayedText } from "./plays.ts";
import type { SongRow, TableSort } from "./songtable.ts";

export type TableRowsProps = {
  // Pairs of [column, label]: Song, Artist, Album, then one per category.
  columns: Array<[string, string]>;
  sort: TableSort;
  // The rows of one page.
  rows: SongRow[];
  // Video ids of the selected songs, across all pages.
  selected: Set<string>;
  // True when every row on this page is selected.
  allOnPage: boolean;
  onSort: (column: string) => void;
  onToggle: (videoId: string, on: boolean) => void;
  onSelectPage: (on: boolean) => void;
};

// The watch page of a song, from its video id.
export function watchUrl(videoId: string): string {
  return `https://music.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

// The YouTube Music search for a name, such as an artist or an album.
export function searchUrl(name: string): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(name)}`;
}

// One heart per point; a song with no hearts in a category shows a dash.
function heartsText(count: number | undefined): string {
  return count ? FILLED.repeat(count) : "-";
}

// aria-sort is "ascending" or "descending" on the sorted column, and "none" on the others.
function ariaSort(sort: TableSort, column: string): string {
  if (column !== sort.column) {
    return "none";
  }
  return sort.direction === "asc" ? "ascending" : "descending";
}

// The text of one body cell: the three song columns show their text, the two play columns show their count and
// last play date, and a category shows its hearts.
function cellText(row: SongRow, column: string): string {
  if (column === "title") return row.title;
  if (column === "artist") return row.artist;
  if (column === "album") return row.album;
  if (column === "plays") return String(row.plays);
  if (column === "lastPlayed") return lastPlayedText(row.lastPlayed);
  return heartsText(Object.hasOwn(row.hearts, column) ? row.hearts[column] : undefined);
}

// The content of one body cell: the title links to its watch page, and the artist and album link to a search for
// their name when the name is not empty. Other cells, and an empty name, show plain text.
function cellContent(row: SongRow, column: string): ComponentChild {
  const text = cellText(row, column);
  if (column === "title") {
    return h("a", { href: watchUrl(row.videoId), target: "_blank", rel: "noopener" }, text);
  }
  if ((column === "artist" || column === "album") && text !== "") {
    return h("a", { href: searchUrl(text), target: "_blank", rel: "noopener" }, text);
  }
  return text;
}

// Returns the thead and the tbody, to be placed inside a table element.
export function tableRows(props: TableRowsProps): VNode {
  const { columns, sort, rows, selected, allOnPage, onSort, onToggle, onSelectPage } = props;

  const headCells = columns.map(([column, label]) =>
    h(
      "th",
      { key: column, "aria-sort": ariaSort(sort, column) },
      h("button", { type: "button", onClick: () => onSort(column) }, label),
    ),
  );
  const head = h(
    "thead",
    null,
    h(
      "tr",
      null,
      h(
        "th",
        null,
        h("input", {
          type: "checkbox",
          "aria-label": "Select all on this page",
          checked: allOnPage,
          onChange: (event) => onSelectPage(event.currentTarget.checked),
        }),
      ),
      ...headCells,
    ),
  );

  const bodyRows = rows.map((row) =>
    h(
      "tr",
      { key: row.videoId },
      h(
        "td",
        null,
        h("input", {
          type: "checkbox",
          "aria-label": `Select ${row.title || row.videoId}`,
          checked: selected.has(row.videoId),
          onChange: (event) => onToggle(row.videoId, event.currentTarget.checked),
        }),
      ),
      ...columns.map(([column]) => h("td", { key: column }, cellContent(row, column))),
    ),
  );

  return h(Fragment, null, head, h("tbody", null, bodyRows));
}
