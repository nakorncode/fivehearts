// The song table's header and rows, drawn with Preact. The component takes props and holds no state.
import { Fragment, h, type ComponentChild, type VNode } from "preact";
import { FILLED } from "./library.ts";
import { lastPlayedText } from "./plays.ts";
import type { SongRow, TableSort } from "./songtable.ts";

// The outline heart shows the hearts a song does not have in a category.
const OUTLINE = "♡";
// Each category has five hearts, so five buttons.
const HEARTS_MAX = 5;
// The columns that show song text, not hearts; every other column is a category.
const SONG_COLUMNS = new Set(["title", "artist", "album", "plays", "lastPlayed"]);

export type TableRowsProps = {
  // Pairs of [column, label]: Song, Artist, Album, then one per category.
  columns: Array<[string, string]>;
  sort: TableSort;
  // The rows drawn now.
  rows: SongRow[];
  // Video ids of the selected songs, whether their rows are drawn or not.
  selected: Set<string>;
  // True when every shown row is selected.
  allShown: boolean;
  onSort: (column: string) => void;
  onToggle: (videoId: string, on: boolean) => void;
  // A click on a heart button: the song, the category and the level the hearts are set to.
  onRate: (videoId: string, category: string, level: number) => void;
  onSelectShown: (on: boolean) => void;
};

// The watch page of a song, from its video id.
export function watchUrl(videoId: string): string {
  return `https://music.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

// The YouTube Music search for a name, such as an artist or an album.
export function searchUrl(name: string): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(name)}`;
}

// aria-sort is "ascending" or "descending" on the sorted column, and "none" on the others.
function ariaSort(sort: TableSort, column: string): string {
  if (column !== sort.column) {
    return "none";
  }
  return sort.direction === "asc" ? "ascending" : "descending";
}

// The text of one song cell: the three song columns show their text, and the two play columns show their count and
// last play date.
function cellText(row: SongRow, column: string): string {
  if (column === "title") return row.title;
  if (column === "artist") return row.artist;
  if (column === "album") return row.album;
  if (column === "plays") return String(row.plays);
  return lastPlayedText(row.lastPlayed);
}

// Five heart buttons for one category: filled for the count, outlined for the rest. A click on button n sets the
// hearts to n, and a click on the current count sets them to 0.
function heartButtons(
  row: SongRow,
  column: string,
  label: string,
  onRate: TableRowsProps["onRate"],
): ComponentChild {
  const count = Object.hasOwn(row.hearts, column) ? (row.hearts[column] ?? 0) : 0;
  return Array.from({ length: HEARTS_MAX }, (_, index) => {
    const level = index + 1;
    return h(
      "button",
      {
        key: level,
        type: "button",
        "aria-label": `Rate ${level} of ${HEARTS_MAX} hearts: ${row.title || row.videoId}, ${label}`,
        onClick: () => onRate(row.videoId, column, level === count ? 0 : level),
      },
      level <= count ? FILLED : OUTLINE,
    );
  });
}

// The content of one body cell: the title links to its watch page, and the artist and album link to a search for
// their name when the name is not empty. A category shows its heart buttons. Other cells, and an empty name, show
// plain text.
function cellContent(row: SongRow, column: string, label: string, onRate: TableRowsProps["onRate"]): ComponentChild {
  if (!SONG_COLUMNS.has(column)) {
    return heartButtons(row, column, label, onRate);
  }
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
  const { columns, sort, rows, selected, allShown, onSort, onToggle, onRate, onSelectShown } = props;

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
          "aria-label": "Select all shown songs",
          checked: allShown,
          onChange: (event) => onSelectShown(event.currentTarget.checked),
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
      ...columns.map(([column, label]) => h("td", { key: column }, cellContent(row, column, label, onRate))),
    ),
  );

  return h(Fragment, null, head, h("tbody", null, bodyRows));
}
