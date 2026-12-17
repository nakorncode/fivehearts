// The song table's header and rows, drawn with Preact. The component takes props and holds no state.
import { Fragment, h, type ComponentChild, type VNode } from "preact";
import { RATING_CLASS } from "./hearts-control.ts";
import { iconFor, iconNode, type IconPreset } from "./icons.ts";
import { lastPlayedText } from "./plays.ts";
import type { SongRow, TableSort } from "./songtable.ts";
import { categoryNameOf, MAX_WIDTH, MIN_WIDTH, RESIZE_STEP } from "./table-columns.ts";

// Each category has five hearts, so five buttons.
const HEARTS_MAX = 5;
// The width of the selection column, in pixels. It is fixed and cannot be resized.
export const SELECT_WIDTH = 40;
// The columns whose cells carry their full text in a title attribute, so a cut text shows in full on hover.
const TIP_COLUMNS = new Set(["title", "artist", "album"]);
// The dates of the loved and changed columns, in the reader's own locale and time zone.
const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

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
  // The icon preset of each category; a category without one draws the default heart.
  icons: Record<string, IconPreset>;
  onSort: (column: string) => void;
  onToggle: (videoId: string, on: boolean) => void;
  // A click on a heart button: the song, the category and the level the hearts are set to.
  onRate: (videoId: string, category: string, level: number) => void;
  // A click on a song title: the video id of the song to play. Optional; without it the title is plain text.
  onPlay?: (videoId: string) => void;
  onSelectShown: (on: boolean) => void;
  // The width in pixels of each column id, the default for a column with none saved.
  widthOf: (column: string) => number;
  // A pointer press on a column's resize handle, with the pointer's x position.
  onResizeStart: (column: string, clientX: number) => void;
  // An arrow key on a column's resize handle: the width changes by the step, in pixels.
  onResizeStep: (column: string, step: number) => void;
};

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

// A date cell: a time element with the date in machine form, or an empty cell when the date is missing. The date is in
// seconds.
function dateCell(seconds: number | undefined): ComponentChild {
  if (seconds === undefined) {
    return "";
  }
  const when = new Date(seconds * 1000);
  const text = DATE_FORMAT.format(when);
  return h("time", { dateTime: when.toISOString(), title: text }, text);
}

// Five heart buttons for one category, by its name, in one span of the rating class: each draws the category's icon,
// solid up to the count and outlined above it. A click on button n sets the hearts to n, and a click on the current
// count sets them to 0.
function heartButtons(
  row: SongRow,
  name: string,
  label: string,
  onRate: TableRowsProps["onRate"],
  icons: TableRowsProps["icons"],
): ComponentChild {
  const count = Object.hasOwn(row.hearts, name) ? (row.hearts[name] ?? 0) : 0;
  const preset = iconFor(icons, name);
  const buttons = Array.from({ length: HEARTS_MAX }, (_, index) => {
    const level = index + 1;
    return h(
      "button",
      {
        key: level,
        type: "button",
        "aria-label": `Rate ${level} of ${HEARTS_MAX} hearts: ${row.title || row.videoId}, ${label}`,
        onClick: () => onRate(row.videoId, name, level === count ? 0 : level),
      },
      iconNode(preset, level <= count),
    );
  });
  return h("span", { className: RATING_CLASS }, buttons);
}

// The content of one body cell: the title is a play button when a play handler is given, and plain text otherwise.
// The artist and album link to a search for their name when the name is not empty. The dates show as dates. A category
// shows its rating group of heart buttons. Other cells, and an empty name, show plain text.
function cellContent(
  row: SongRow,
  column: string,
  label: string,
  onRate: TableRowsProps["onRate"],
  icons: TableRowsProps["icons"],
  onPlay: TableRowsProps["onPlay"],
): ComponentChild {
  if (column === "loved") {
    return dateCell(row.loved);
  }
  if (column === "changed") {
    return dateCell(row.changed);
  }
  const name = categoryNameOf(column);
  if (name !== null) {
    return heartButtons(row, name, label, onRate, icons);
  }
  const text = cellText(row, column);
  if (column === "title") {
    if (onPlay === undefined) {
      return text;
    }
    const shown = row.title || row.videoId;
    return h(
      "button",
      {
        type: "button",
        className: "fh-title-play",
        "aria-label": "Play " + shown,
        onClick: () => onPlay(row.videoId),
      },
      shown,
    );
  }
  if ((column === "artist" || column === "album") && text !== "") {
    return h("a", { href: searchUrl(text), target: "_blank", rel: "noopener" }, text);
  }
  return text;
}

// The resize handle at the right edge of a data column's header. It is a focusable separator: a pointer press starts a
// drag, and ArrowLeft and ArrowRight change the width by one step. The pointer is captured when the browser allows it,
// so the drag keeps going when the pointer leaves the handle.
function resizeHandle(column: string, label: string, width: number, props: TableRowsProps): VNode {
  return h("span", {
    className: "fivehearts-table-resize",
    role: "separator",
    tabIndex: 0,
    "aria-orientation": "vertical",
    "aria-label": `Resize ${label}`,
    "aria-valuenow": width,
    "aria-valuemin": MIN_WIDTH,
    "aria-valuemax": MAX_WIDTH,
    // Stops the press from starting a text selection; the drag itself is handled on the pointer events.
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onPointerDown: (event: PointerEvent) => {
      // Only the main button resizes: a right or middle press may never get its release.
      if (event.button !== 0) {
        return;
      }
      const target = event.currentTarget as HTMLElement;
      if (typeof target.setPointerCapture === "function") {
        target.setPointerCapture(event.pointerId);
      }
      props.onResizeStart(column, event.clientX);
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        props.onResizeStep(column, event.key === "ArrowLeft" ? -RESIZE_STEP : RESIZE_STEP);
      }
    },
  });
}

// Returns the colgroup, the thead and the tbody, to be placed inside a table element. The table is laid out with fixed
// column widths, so each column's width comes from widthOf.
export function tableRows(props: TableRowsProps): VNode {
  const { columns, sort, rows, selected, allShown, icons, onSort, onToggle, onRate, onPlay, onSelectShown, widthOf } = props;

  const colgroup = h(
    "colgroup",
    null,
    h("col", { key: "select", style: { width: `${SELECT_WIDTH}px` } }),
    columns.map(([column]) => h("col", { key: column, style: { width: `${widthOf(column)}px` } })),
  );

  const headCells = columns.map(([column, label]) =>
    h(
      "th",
      { key: column, "aria-sort": ariaSort(sort, column) },
      h("button", { type: "button", onClick: () => onSort(column) }, h("span", { className: "fivehearts-table-label", title: label }, label)),
      resizeHandle(column, label, widthOf(column), props),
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
      ...columns.map(([column, label]) =>
        h(
          "td",
          { key: column, title: TIP_COLUMNS.has(column) ? cellText(row, column) : undefined },
          cellContent(row, column, label, onRate, icons, onPlay),
        ),
      ),
    ),
  );

  return h(Fragment, null, colgroup, head, h("tbody", null, bodyRows));
}
