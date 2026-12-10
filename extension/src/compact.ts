// The compact view: a Classic/Compact switch and a song table over the page.
import { EMPTY, FILLED, FILTER_CHOICES, QUEUE_TAG, ROW_TAG, type StorageLike } from "./library.ts";
import { emptyDetails, loadDetails, mergeDetails, saveDetails, type Details, type DetailsById } from "./details.ts";
import { similarLinks } from "./similar.ts";
import { formatDuration, formatPlays, songFromListData, songFromQueueData, type Album, type Song } from "./songs.ts";
import { filterRows, nextSort, sortRows, type Row, type Sort, type SortKey } from "./table.ts";

export const VIEW_KEY = "fivehearts.view.v1";

export type CompactHost = {
  storage: StorageLike | null;
  category: () => string;
  hearts: (videoId: string) => number;
  rate: (videoId: string, level: number) => void;
  playingId: () => string | null;
  // Every song with a rating in any category.
  ratedIds: () => string[];
  // False while the stored ratings cannot be read, so ratedIds does not name them all.
  ratingsReadable: () => boolean;
};

type Source = "queue" | "page" | "rated";
// element is null for a rated song that this page does not list.
type PageSong = Song & { element: Element | null };
type PageRow = Row & { element: Element | null };

const COLUMNS: ReadonlyArray<readonly [SortKey, string]> = [
  ["index", "#"],
  ["title", "Title"],
  ["artist", "Artist"],
  ["album", "Album"],
  ["duration", "Time"],
  ["year", "Year"],
  ["plays", "Plays"],
  ["hearts", "Hearts"],
];

const STYLE = `
#fivehearts-views { position: fixed; top: 16px; right: 160px; z-index: 2001; display: flex; gap: 2px; }
#fivehearts-views button[aria-selected="true"] { font-weight: bold; text-decoration: underline; }
#fivehearts-compact { position: fixed; top: 64px; bottom: 72px; left: 0; right: 0; z-index: 1900; overflow: auto;
  background: #0f0f0f; color: #eee; font: 13px/1.4 sans-serif; padding: 8px 12px 56px; }
#fivehearts-compact[hidden] { display: none; }
#fivehearts-compact table { width: 100%; border-collapse: collapse; }
#fivehearts-compact th, #fivehearts-compact td { text-align: left; padding: 2px 8px; border-bottom: 1px solid #2a2a2a; }
#fivehearts-compact th { position: sticky; top: -8px; background: #0f0f0f; }
#fivehearts-compact a { color: #8ab4f8; }
#fivehearts-compact tr[data-playing="true"] { font-weight: bold; }
`;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, textContent = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = textContent;
  return node;
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const node = element("button", label);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function queueElements(): Element[] {
  // A song with both a song and a video version has a hidden second item.
  return Array.from(document.querySelectorAll(QUEUE_TAG)).filter((item) => !item.closest("#counterpart-renderer"));
}

function pageElements(): Element[] {
  // The app keeps earlier pages in the document, hidden.
  // A row hidden by the classic heart filter stays: the table has its own filter.
  return Array.from(document.querySelectorAll(ROW_TAG)).filter((row) => !row.closest("[hidden]"));
}

function songsFrom(source: "queue" | "page"): PageSong[] {
  const read = source === "queue" ? songFromQueueData : songFromListData;
  const songs: PageSong[] = [];
  for (const node of source === "queue" ? queueElements() : pageElements()) {
    const song = read((node as Element & { data?: unknown }).data);
    if (song) {
      songs.push({ ...song, element: node });
    }
  }
  return songs;
}

// Navigates inside the app, so that the page does not reload.
function navigate(endpoint: object): void {
  document.querySelector("ytmusic-app")?.dispatchEvent(
    new CustomEvent("yt-navigate", {
      bubbles: true,
      composed: true,
      detail: { endpoint },
    }),
  );
}

function openAlbum(album: Album): void {
  navigate({
    browseEndpoint: {
      browseId: album.browseId,
      browseEndpointContextSupportedConfigs: { browseEndpointContextMusicConfig: { pageType: "MUSIC_PAGE_TYPE_ALBUM" } },
    },
  });
}

export function createCompactView(host: CompactHost): { refresh: () => void } {
  let compact = readView(host.storage) === "compact";
  let source: Source | null = null;
  let sort: Sort = { key: "index", descending: false };
  let query = "";
  let heartFilter = "all";
  let drawn = "";
  // What this page has shown, by video id; lists print plays and the queue prints the year.
  const seen = new Map<string, Details>();
  const read = new WeakMap<Element, unknown>();
  // The details kept for rated songs, and what they were last built from.
  let kept: DetailsById = host.storage ? loadDetails(host.storage).songs : {};
  let keptFor = "";

  function remember(): void {
    let changed = false;
    for (const node of document.querySelectorAll(`${ROW_TAG}, ${QUEUE_TAG}`)) {
      const data = (node as Element & { data?: unknown }).data;
      if (read.get(node) === data) {
        continue;
      }
      read.set(node, data);
      const song = node.localName === QUEUE_TAG ? songFromQueueData(data) : songFromListData(data);
      if (song) {
        const { videoId, ...details } = song;
        seen.set(videoId, mergeDetails(seen.get(videoId), details));
        changed = true;
      }
    }
    const ratedIds = host.ratedIds();
    const wanted = ratedIds.join(" ");
    if (host.storage && host.ratingsReadable() && (changed || wanted !== keptFor)) {
      keptFor = wanted;
      kept = saveDetails(host.storage, ratedIds, seen);
    }
  }

  // Everything known about a song: stored, then seen, then what this row says.
  function complete(song: PageSong): PageSong {
    const { videoId, element, ...own } = song;
    // An id such as "constructor" must not read an inherited property.
    const stored = Object.hasOwn(kept, videoId) ? kept[videoId] : undefined;
    const known = mergeDetails(stored, seen.get(videoId) ?? emptyDetails());
    return { videoId, element, ...mergeDetails(known, own) };
  }

  function rated(): PageSong[] {
    return host.ratedIds().map((videoId) => ({ ...emptyDetails(), videoId, element: null }));
  }
  let drawnElements: (Element | null)[] = [];

  const style = element("style", STYLE);
  const views = element("div");
  views.id = "fivehearts-views";
  const classicTab = button("Classic", () => choose(false));
  const compactTab = button("Compact", () => choose(true));
  views.append(classicTab, compactTab);

  const panel = element("div");
  panel.id = "fivehearts-compact";
  const sourceSelect = element("select");
  sourceSelect.setAttribute("aria-label", "Table source");
  for (const [value, label] of [["queue", "Queue"], ["page", "This page"], ["rated", "Rated"]] as const) {
    const option = element("option", label);
    option.value = value;
    sourceSelect.append(option);
  }
  sourceSelect.addEventListener("change", () => {
    source = sourceSelect.value as Source;
    refresh();
  });
  const search = element("input");
  search.type = "search";
  search.placeholder = "Filter title, artist, album";
  search.addEventListener("input", () => {
    query = search.value;
    refresh();
  });
  const heartSelect = element("select");
  heartSelect.setAttribute("aria-label", "Heart filter");
  for (const [value, label] of FILTER_CHOICES) {
    const option = element("option", label);
    option.value = value;
    heartSelect.append(option);
  }
  heartSelect.addEventListener("change", () => {
    heartFilter = heartSelect.value;
    refresh();
  });
  const count = element("span");
  const table = element("table");
  const head = table.createTHead().insertRow();
  const headers = new Map<SortKey, HTMLButtonElement>();
  for (const [key, label] of COLUMNS) {
    const cell = element("th");
    const control = button(label, () => {
      sort = nextSort(sort, key);
      refresh();
    });
    headers.set(key, control);
    cell.append(control);
    head.append(cell);
  }
  head.append(element("th", "Similar"));
  const body = table.createTBody();
  panel.append(sourceSelect, search, heartSelect, count, table);

  // Typing and clicking here must not reach the app's own shortcuts.
  for (const node of [views, panel]) {
    for (const type of ["click", "dblclick", "keydown", "keyup", "pointerdown", "mousedown"]) {
      node.addEventListener(type, (event) => event.stopPropagation());
    }
  }

  function choose(next: boolean): void {
    compact = next;
    try {
      host.storage?.setItem(VIEW_KEY, next ? "compact" : "classic");
    } catch {
      // Storage was blocked or full; the choice still applies on this page.
    }
    refresh();
  }

  function heartCell(row: PageRow): HTMLTableCellElement {
    const cell = element("td");
    for (let level = 1; level <= 5; level += 1) {
      const control = button(level <= row.hearts ? FILLED : EMPTY, () => host.rate(row.videoId, level));
      control.dataset.hearts = String(level);
      control.setAttribute("aria-label", `Rate ${level} of 5 hearts: ${row.title || row.videoId}`);
      cell.append(control);
    }
    return cell;
  }

  function titleCell(row: PageRow): HTMLTableCellElement {
    const cell = element("td");
    const play = button("▶", () => {
      if (row.element) {
        row.element.querySelector<HTMLElement>("ytmusic-play-button-renderer")?.click();
      } else {
        navigate({ watchEndpoint: { videoId: row.videoId } });
      }
    });
    const title = row.title || row.videoId;
    play.setAttribute("aria-label", `Play ${title}`);
    cell.append(play, ` ${title}`);
    return cell;
  }

  function albumCell(album: Album | null): HTMLTableCellElement {
    const cell = element("td");
    if (album) {
      const link = element("a", album.name);
      link.href = `browse/${album.browseId}`;
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) {
          return;
        }
        event.preventDefault();
        source = "page";
        openAlbum(album);
        refresh();
      });
      cell.append(link);
    }
    return cell;
  }

  function similarCell(row: PageRow): HTMLTableCellElement {
    const cell = element("td");
    for (const link of similarLinks(row.title, row.artist)) {
      const anchor = element("a", link.label);
      anchor.href = link.url;
      anchor.title = link.title;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      cell.append(anchor, " ");
    }
    return cell;
  }

  function draw(rows: PageRow[], playing: string | null): void {
    body.textContent = "";
    for (const row of rows) {
      const line = element("tr");
      line.dataset.song = row.videoId;
      line.dataset.playing = String(row.videoId === playing);
      line.append(
        element("td", String(row.index + 1)),
        titleCell(row),
        element("td", row.artist),
        albumCell(row.album),
        element("td", formatDuration(row.duration)),
        element("td", row.year === null ? "" : String(row.year)),
        element("td", formatPlays(row.plays)),
        heartCell(row),
        similarCell(row),
      );
      body.append(line);
    }
  }

  // Runs after every page change, so it writes to the document only when something differs.
  function refresh(): void {
    if (!views.isConnected) {
      document.head.append(style);
      document.body.append(views, panel);
    }
    if (panel.hidden !== !compact) {
      panel.hidden = !compact;
    }
    const selected = String(compact);
    if (compactTab.getAttribute("aria-selected") !== selected) {
      compactTab.setAttribute("aria-selected", selected);
      classicTab.setAttribute("aria-selected", String(!compact));
    }
    remember();
    if (!compact) {
      return;
    }
    const current: Source = source ?? (queueElements().length > 0 ? "queue" : "page");
    const songs = current === "rated" ? rated() : songsFrom(current);
    const all: PageRow[] = songs.map((song, index) => ({ ...complete(song), index, hearts: host.hearts(song.videoId) }));
    const rows = sortRows(filterRows(all, query, heartFilter), sort);
    const playing = host.playingId();
    const category = host.category();
    const signature = JSON.stringify([current, category, playing, sort, rows.map(({ element: _, ...row }) => row), all.length]);
    // Elements may be replaced while their data stays the same; the play button needs the current one.
    const same = signature === drawn && rows.every((row, position) => row.element === drawnElements[position]);
    if (same) {
      return;
    }
    drawn = signature;
    drawnElements = rows.map((row) => row.element);
    sourceSelect.value = current;
    count.textContent = ` ${rows.length} of ${all.length} songs`;
    for (const [key, label] of COLUMNS) {
      const arrow = sort.key === key ? (sort.descending ? " ↓" : " ↑") : "";
      headers.get(key)!.textContent = (key === "hearts" ? `${label} (${category})` : label) + arrow;
    }
    draw(rows, playing);
  }

  return { refresh };
}

function readView(storage: StorageLike | null): string {
  try {
    return storage?.getItem(VIEW_KEY) ?? "classic";
  } catch {
    return "classic";
  }
}
