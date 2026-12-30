// Page code: runs only inside the browser, on YouTube Music.
import {
  CATEGORY,
  CATEGORY_KEY,
  QUEUE_TAG,
  ROW_CLASS,
  ROW_TAG,
  STORAGE_KEY,
  addCategory,
  categoryNames,
  clearMessage,
  currentSongId,
  emptyLibrary,
  exportText,
  getHearts,
  getLoved,
  load,
  mergeLibrary,
  nextHearts,
  parseImport,
  queueSongId,
  ratedCount,
  removeCategory,
  renameCategory,
  save,
  setHearts,
  setLoved,
  songIdFromHrefs,
  type Library,
  type StorageLike,
} from "./library.ts";
import { loadDetails, mergeDetails, saveDetails } from "./details.ts";
import { CONTROL_CSS, RATING_CLASS, drawHearts, mountBarHearts } from "./hearts-control.ts";
import { ICONS_KEY, dropIcon, iconFor, loadIcons, renameIcon, saveIcons, withIcon, type IconPreset } from "./icons.ts";
import { createMenu, groupBottom } from "./menu.ts";
import { appQueue, fetchEntries, playChoices } from "./play.ts";
import { createMissTracker } from "./detail-misses.ts";
import { countPlay, loadPlays, resetPlays, sample } from "./plays.ts";
import { EVERYTHING_PHRASE, VIEWS_PHRASE, clearDevice, clearSyncLeftovers, typedMatches } from "./reset.ts";
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings, withAskBeforeClear, type Settings } from "./settings.ts";
import { createSyncDialog, songCount, songs } from "./sync-dialog.ts";
import { SYNC_STATE_KEY, createSyncEngine, parseSyncState } from "./sync-engine.ts";
import { createBridge } from "./sync-protocol.ts";
import type { Snapshot } from "./sync-rules.ts";
import { songFromQueueData, titleFromListData, type Song } from "./songs.ts";
import { tableRows } from "./songtable.ts";
import { moveCategoryColumn } from "./table-columns.ts";
import { createTableDialog } from "./table-dialog.ts";
import { BASE_CSS, UI_CLASS } from "./style.ts";

type MoviePlayer = HTMLElement & {
  getVideoData?: () => { video_id?: unknown } | null | undefined;
};

type DataElement = Element & { data?: unknown };

function storageOrNull(): StorageLike | null {
  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

// YouTube's own player knows the song even when the URL no longer names it.
function playingVideoId(): string | null {
  try {
    const player = document.getElementById("movie_player") as MoviePlayer | null;
    if (player && typeof player.getVideoData === "function") {
      const data = player.getVideoData();
      return data && typeof data.video_id === "string" ? data.video_id : null;
    }
  } catch (error) {
    // The player API is not there yet.
  }
  return null;
}

function readSongId(): string | null {
  return currentSongId(playingVideoId(), location.href);
}

// The saved choice is used only while it is still a name in the library.
function readCategory(storage: StorageLike | null, library: Library): string {
  try {
    const text = storage?.getItem(CATEGORY_KEY);
    if (typeof text === "string" && categoryNames(library).includes(text)) {
      return text;
    }
  } catch (error) {
    // Storage was blocked; overall is used.
  }
  return CATEGORY;
}

// The song id of a row or queue item is read from the element each time, because YouTube reuses elements.
function songIdOf(el: Element): string | null {
  if (el.localName === ROW_TAG) {
    return songIdFromHrefs(Array.from(el.querySelectorAll('a[href*="watch"]'), (a) => a.getAttribute("href")));
  }
  return queueSongId((el as DataElement).data);
}

// The song's name for the heart buttons: from the element's data, else from what the row prints.
function listTitle(el: Element): string {
  const data = (el as DataElement).data;
  const title = el.localName === QUEUE_TAG ? songFromQueueData(data)?.title : titleFromListData(data);
  return title || (el.querySelector(".title-column yt-formatted-string")?.textContent ?? "").trim();
}

// The category icons on this device. Blocked storage or bad text gives none.
function readIcons(storage: StorageLike | null): Record<string, IconPreset> {
  if (storage === null) {
    return {};
  }
  try {
    return loadIcons(storage);
  } catch (error) {
    return {};
  }
}

// The device settings. Blocked storage gives the defaults.
function readSettings(storage: StorageLike | null): Settings {
  if (storage === null) {
    return Object.assign({}, DEFAULT_SETTINGS);
  }
  return loadSettings(storage);
}

// The home page gives its song rows no rating group.
function isHomePage(): boolean {
  return location.pathname === "/";
}

// The player bar's song name: the text of its title, trimmed.
function playerBarTitle(): string {
  return (document.querySelector("ytmusic-player-bar .title")?.textContent ?? "").trim();
}

// The row and player bar controls share one stylesheet, added once under this id.
const ROW_STYLE_ID = "fivehearts-row-style";

// The song rows and the player queue items, the elements that get a rating group.
const LIST_SELECTOR = `${ROW_TAG}, ${QUEUE_TAG}`;

function appendButtons(control: HTMLElement, onRate: (button: HTMLButtonElement, level: number) => void): void {
  for (let level = 1; level <= 5; level += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.hearts = String(level);
    button.setAttribute("aria-label", `Rate ${level} of 5 hearts`);
    button.addEventListener("click", () => onRate(button, level));
    control.appendChild(button);
  }
}

export function startPage(): void {
  const store = storageOrNull();
  // The details use the library's storage, under their own key; with no storage they stay in memory.
  const detailsStore = store as Storage | null;
  const state = {
    ...(store ? load(store) : { library: emptyLibrary(), ok: false }),
    category: CATEGORY,
    details: loadDetails(detailsStore),
    icons: readIcons(store),
    settings: readSettings(store),
  };
  state.category = readCategory(store, state.library);

  // Saves the category icons on this device. Blocked storage leaves them in memory for this page.
  function setIcons(next: Record<string, IconPreset>): void {
    state.icons = next;
    try {
      if (store !== null) {
        saveIcons(store, next);
      }
    } catch (error) {
      // Storage was blocked or full; the icon still shows on this page.
    }
  }

  // Keeps the title, artist and album of the songs a play fetched, without changing the play itself.
  // An answer with another version is kept under the asked id too, since the row is keyed by that id.
  function rememberDetails(entries: Array<Song & { asked: string }>): void {
    const alternates = entries
      .filter((entry) => entry.asked !== entry.videoId)
      .map((entry) => ({ ...entry, videoId: entry.asked }));
    // Another tab may have saved details since this page read them; writing without them would lose them.
    state.details = mergeDetails({ ...state.details, ...loadDetails(detailsStore) }, [...entries, ...alternates]);
    saveDetails(detailsStore, state.details);
  }

  // Songs with no title from YouTube Music, kept for this page only, so the table does not ask for them again at once.
  const misses = createMissTracker();
  // The table's detail requests run one after another, so a song under way is not asked for twice.
  let detailsQueue: Promise<void> = Promise.resolve();

  // Asks YouTube Music for the details of the songs that have none saved, or of all of them when forced.
  async function askDetails(videoIds: string[], force: boolean): Promise<void> {
    const due = force ? videoIds : misses.due(videoIds.filter((videoId) => !state.details[videoId]?.title));
    if (due.length === 0) {
      return;
    }
    const app = appQueue(document);
    if (!app) {
      throw new Error("The app's queue is not there.");
    }
    const { entries } = await fetchEntries(app, due.map((videoId) => ({ videoId, loved: undefined })));
    // A forced load that got nothing back, as when offline, did not refresh anything.
    if (force && entries.length === 0) {
      throw new Error("No song details came back.");
    }
    rememberDetails(entries);
    // While offline a missing title may only mean no connection, so nothing is noted then.
    if (navigator.onLine !== false) {
      const titled = new Set(entries.filter((entry) => entry.title !== "").map((entry) => entry.asked));
      misses.note(due.filter((videoId) => !titled.has(videoId)));
    }
  }

  // Shown in the menu's status line while the browser refuses the library write.
  const NOT_SAVED = "Not saved: browser storage is full or blocked. Export a backup to keep a copy.";
  let saveRefused = false;

  // Saves the library.
  function persist(): void {
    try {
      if (store !== null && save(store, state.library, state.ok)) {
        if (saveRefused) {
          saveRefused = false;
          menu.status("");
        }
      }
    } catch (error) {
      // Storage was blocked or full; the change still shows on this page, and the menu says it is not saved.
      saveRefused = true;
      menu.status(NOT_SAVED);
    }
    // Every change of the library is a change for the cloud sync, saved or not.
    engine.markDirty();
  }

  // Another tab may have saved, for example while a question was open.
  function readLibrary(): void {
    if (store !== null && state.ok) {
      ({ library: state.library, ok: state.ok } = load(store));
    }
  }

  function reload(): void {
    if (store === null) {
      return;
    }
    ({ library: state.library, ok: state.ok } = load(store));
    state.category = readCategory(store, state.library);
    state.icons = readIcons(store);
    // A cloud copy applied by another tab changes the settings too. Reading them marks nothing for the sync.
    state.settings = readSettings(store);
    refreshAll();
  }

  // Sets the hearts for a song in a category (the active one unless the table names another) from a clicked level, then redraws every control.
  // Clicking the current level clears the hearts, and that asks first. The active category is not changed here.
  // Returns the hearts the song holds afterwards, so the table can show a cancelled clear as it is.
  function rate(songId: string, clicked: number, title: string, category: string = state.category): number {
    const current = getHearts(state.library, songId, category);
    const next = nextHearts(current, clicked);
    if (next === 0 && current > 0 && state.settings.askBeforeClear && !window.confirm(clearMessage(title, category))) {
      return current;
    }
    // The change date is in seconds since 1970, as the first date is.
    const now = Math.floor(Date.now() / 1000);
    state.library = setHearts(state.library, songId, category, next, now);
    if (current === 0) {
      state.library = setLoved(state.library, songId, category, now);
    }
    persist();
    refreshAll();
    return getHearts(state.library, songId, category);
  }

  // Saves the device setting for asking before a clear. Blocked storage keeps it in memory for this page.
  function setAskBeforeClear(value: boolean): void {
    const next = withAskBeforeClear(state.settings, value);
    if (store !== null) {
      saveSettings(store, next);
    }
    state.settings = next;
    engine.markDirty();
    refreshAll();
  }

  function choose(name: string): void {
    state.category = name;
    try {
      store?.setItem(CATEGORY_KEY, name);
    } catch (error) {
      // Storage was blocked or full; the choice still applies on this page.
    }
    refreshAll();
  }

  // Shown in the menu's status line when Reset everything is refused or fails.
  const RESET_BLOCKED = "Could not delete: browser storage is blocked.";
  const RESET_DONE = "Everything on this device was deleted.";
  const RESET_MEMORY_ONLY = "Cleared this page only: browser storage is blocked, so nothing stored was deleted.";
  // Shown in the menu's status line when the typed phrase is not typed exactly, or the prompt is cancelled.
  const RESET_NOT_CONFIRMED_EVERYTHING =
    "Nothing was deleted. Type \"delete everything\" exactly, in lowercase with no extra words or spaces, to confirm.";
  const RESET_NOT_CONFIRMED_VIEWS =
    "Nothing was deleted. Type \"delete views\" exactly, in lowercase with no extra words or spaces, to confirm.";

  // Shown in the menu's status line when Reset total views is accepted.
  const PLAYS_DELETED = "Play counts were deleted.";
  const PLAYS_BLOCKED = "Could not delete: browser storage is blocked.";

  // Deletes this device's ratings, categories, song details and play counts after the owner types the phrase.
  function resetEverything(): void {
    const answer = window.prompt(
      "Type \"delete everything\" exactly to confirm.\n\nThis deletes every rating, category, song detail, date, category icon and column choice on this device. It cannot be undone. The cloud copy is not deleted.",
    );
    if (!typedMatches(answer, EVERYTHING_PHRASE)) {
      menu.status(RESET_NOT_CONFIRMED_EVERYTHING);
      return;
    }
    try {
      // StorageLike has no removeItem, so the same storage is passed as the Storage it is at runtime.
      if (detailsStore !== null) {
        clearDevice(detailsStore);
      }
    } catch (error) {
      menu.status(RESET_BLOCKED);
      return;
    }
    if (store !== null) {
      ({ library: state.library, ok: state.ok } = load(store));
    } else {
      state.library = emptyLibrary();
    }
    state.details = {};
    // The icons are gone from storage, so the page drops them too; every category shows the default heart.
    state.icons = {};
    // The setting is gone from storage too, so it is read again and returns to its default.
    state.settings = readSettings(store);
    state.category = CATEGORY;
    menu.status(detailsStore === null ? RESET_MEMORY_ONLY : RESET_DONE);
    refreshAll();
  }

  // Deletes the play counts on this device after the user confirms. Ratings and songs are left as they are.
  function resetViews(): void {
    const answer = window.prompt(
      "Type \"delete views\" exactly to confirm.\n\nThis deletes every play count on this device. Ratings and songs stay.",
    );
    if (!typedMatches(answer, VIEWS_PHRASE)) {
      menu.status(RESET_NOT_CONFIRMED_VIEWS);
      return;
    }
    menu.status(resetPlays(detailsStore) ? PLAYS_DELETED : PLAYS_BLOCKED);
    refreshAll();
  }

  // Applies a named change and returns true when it was accepted.
  function change(result: { library: Library; error: string | null }): boolean {
    if (result.error !== null) {
      window.alert(result.error);
      return false;
    }
    state.library = result.library;
    persist();
    return true;
  }

  function create(): void {
    const name = window.prompt("New category name");
    if (name === null) {
      return;
    }
    readLibrary();
    if (change(addCategory(state.library, name))) {
      choose(name.trim());
    }
  }

  function rename(from: string): void {
    const to = window.prompt("New name", from);
    if (to === null) {
      return;
    }
    readLibrary();
    if (change(renameCategory(state.library, from, to))) {
      setIcons(renameIcon(state.icons, from, to.trim()));
      if (store !== null) {
        moveCategoryColumn(store, from, to.trim());
      }
      choose(state.category === from ? to.trim() : state.category);
    }
  }

  function remove(name: string): void {
    const count = ratedCount(state.library, name);
    if (!window.confirm(`Delete the category "${name}" and its hearts on ${count} songs?`)) {
      return;
    }
    readLibrary();
    state.library = removeCategory(state.library, name);
    persist();
    setIcons(dropIcon(state.icons, name));
    if (store !== null) {
      moveCategoryColumn(store, name, null);
    }
    choose(state.category === name ? CATEGORY : state.category);
  }

  // Saves the library as one file through a Blob link; the browser saves the download.
  function exportRatings(): void {
    const url = URL.createObjectURL(new Blob([exportText(state.library)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fivehearts-ratings.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // A bad file is refused with an alert and changes nothing.
  function importText(text: unknown): void {
    const result = parseImport(text);
    if (result.error !== null || result.library === null) {
      window.alert("This file is not a fivehearts ratings file.");
      return;
    }
    state.library = mergeLibrary(state.library, result.library).library;
    persist();
    refreshAll();
  }

  // The category the table was opened with; its play uses the loved dates of that category.
  let tableCategory = CATEGORY;
  const dialog = createTableDialog({
    // The counts are read each time the rows are computed, so a count made since the last read shows.
    rows: (filter) => tableRows(state.library, state.details, filter.category, filter.lowest, filter.highest, loadPlays(detailsStore)),
    categories: () => categoryNames(state.library),
    label: (name) => (name === CATEGORY ? "Overall" : name),
    // Without the app's queue the titles cannot be asked for; the rows then stay untitled.
    loadDetails: (videoIds, force = false) => {
      const asked = detailsQueue.then(() => askDetails(videoIds, force));
      detailsQueue = asked.catch(() => {});
      return asked;
    },
    // The table rates the category of its cell; the active category stays as it is.
    rate: (videoId, category, level) => rate(videoId, level, state.details[videoId]?.title ?? "", category),
    // The category icons, so each column header shows its category's icon.
    icons: () => state.icons,
    play: (videoIds, order) =>
      playChoices(
        appQueue(document),
        videoIds.map((videoId) => ({ videoId, loved: getLoved(state.library, videoId, tableCategory) })),
        order,
        rememberDetails,
      ),
  });

  const menu = createMenu({
    categories: () => categoryNames(state.library),
    active: () => state.category,
    icons: () => state.icons,
    setIcon: (name, preset) => {
      setIcons(withIcon(state.icons, name, preset));
      refreshAll();
    },
    choose,
    create,
    rename,
    remove,
    exportRatings,
    importText,
    resetEverything,
    resetPlays: () => resetViews(),
    // The table opens from the menu on All (null), 1 to 5, and the table's own sort. All plays with the Overall loved dates.
    showSongs: () => {
      tableCategory = CATEGORY;
      dialog.open({ category: null, lowest: 1, highest: 5 });
    },
    settings: () => state.settings,
    setAskBeforeClear,
    syncStatus: () => engine.status(),
    syncNow: () => {
      void engine.syncNow();
    },
    canReplaceCloud: () => engine.canReplace(),
    replaceCloud: () => {
      // The unreadable copy is lost for good, and other devices take the new one, so the owner sees how much this
      // device holds and confirms before anything is written.
      const question =
        `Replace the cloud copy with this device's ratings and settings (${songs(songCount(state.library))})? ` +
        "The unreadable copy is lost, and your other devices will sync to the new one.";
      if (window.confirm(question)) {
        void engine.replaceCloud();
      }
    },
  });

  // Takes the library and settings of a cloud copy. They are saved but not marked dirty, so they are not pushed back.
  // When storage refuses, the page still shows the cloud copy, the menu says it is not saved, and the error goes on to
  // the engine, so that it does not record the device as synced.
  function applyRemote(snapshot: Snapshot): void {
    state.library = snapshot.library;
    state.settings = snapshot.settings;
    if (!categoryNames(state.library).includes(state.category)) {
      state.category = CATEGORY;
    }
    let refused: unknown = null;
    try {
      if (store !== null) {
        save(store, state.library, state.ok);
        saveSettings(store, state.settings);
      }
    } catch (error) {
      refused = error;
      saveRefused = true;
      menu.status(NOT_SAVED);
    }
    refreshAll();
    if (refused !== null) {
      throw refused;
    }
  }

  // The cloud sync. Its requests go through the bridge to the extension's service worker; the token never reaches here.
  const bridge = createBridge(window);
  const syncDialog = createSyncDialog(document);
  const engine = createSyncEngine({
    request: (req) => bridge.request(req),
    sendOnClose: (req) => bridge.sendOnClose(req),
    getSnapshot: () => ({ library: state.library, settings: state.settings }),
    applyRemote,
    askConflict: (info) => syncDialog.ask(info),
    canSync: () => state.ok && store !== null,
    loadState: () => {
      try {
        return parseSyncState(store?.getItem(SYNC_STATE_KEY));
      } catch (error) {
        // Storage was blocked; the device counts as new.
        return null;
      }
    },
    saveState: (next) => {
      try {
        store?.setItem(SYNC_STATE_KEY, JSON.stringify(next));
      } catch (error) {
        // Storage was blocked or full; the sync state is kept only until the page closes.
      }
    },
    now: () => Date.now(),
    onStatus: () => menu.refresh(),
  });
  // YouTube Music shows a selection checkbox in the row's fixed columns on hover, at the right edge. The rating group goes
  // before the first fixed column, so it does not sit under that checkbox. A row with no fixed column gets it at the end. The
  // columns can be rendered after the group was added, so every sync places it again.
  function placeRowControl(el: Element, control: HTMLElement): void {
    const firstFixed = el.querySelector(".fixed-column");
    if (firstFixed?.parentElement) {
      // Moving a group that is already in place would wake the observer again, without end.
      const inPlace =
        control.parentElement === firstFixed.parentElement &&
        (control.compareDocumentPosition(firstFixed) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      if (!inPlace) {
        firstFixed.parentElement.insertBefore(control, firstFixed);
      }
    } else if (!control.isConnected) {
      el.appendChild(control);
    }
  }

  function addRowControl(el: Element): HTMLElement {
    const control = document.createElement("div");
    control.className = `${ROW_CLASS} ${RATING_CLASS} ${UI_CLASS}`;
    // Rating must not start the row or queue item playing.
    for (const type of ["click", "dblclick", "pointerdown", "mousedown"]) {
      control.addEventListener(type, (event) => event.stopPropagation());
    }
    appendButtons(control, (_button, level) => {
      const songId = songIdOf(el);
      if (songId) {
        rate(songId, level, listTitle(el));
      }
    });
    return control;
  }

  function syncListElement(el: Element): void {
    // On the home page no song row gets a rating group, so any left from before are removed. The player queue keeps its own.
    if (isHomePage() && el.localName === ROW_TAG) {
      for (const old of el.querySelectorAll(`.${ROW_CLASS}`)) {
        old.remove();
      }
      return;
    }
    const songId = songIdOf(el);
    // The group may sit inside a fixed column now, so the lookup is by class, not by child position.
    const existing = el.querySelector<HTMLElement>(`.${ROW_CLASS}`);
    if (!songId) {
      existing?.remove();
      return;
    }
    const control = existing ?? addRowControl(el);
    placeRowControl(el, control);
    const title = listTitle(el);
    if (control.dataset.title !== title) {
      control.dataset.title = title;
      for (const button of control.querySelectorAll<HTMLButtonElement>("button[data-hearts]")) {
        button.setAttribute("aria-label", `Rate ${button.dataset.hearts} of 5 hearts` + (title ? `: ${title}` : ""));
      }
    }
    drawHearts(control, getHearts(state.library, songId, state.category), iconFor(state.icons, state.category), true, document);
  }

  // The player bar's five hearts rate the playing song in the active category. They are added once, after the dislike button.
  function drawPlayerHearts(): void {
    const bar = document.querySelector<HTMLElement>("ytmusic-player-bar");
    if (bar === null) {
      return;
    }
    const control = mountBarHearts(bar, document, (hearts) => {
      const songId = readSongId();
      if (songId) {
        rate(songId, hearts, playerBarTitle());
      }
    });
    if (control === null) {
      return;
    }
    const songId = readSongId();
    const hearts = songId ? getHearts(state.library, songId, state.category) : 0;
    drawHearts(control, hearts, iconFor(state.icons, state.category), songId !== null, document);
  }

  // The group sits above the player bar when the bar is on the page, measured from its height.
  // The bar's height is also set on the page as --fh-bar, so the song table can stop above the bar.
  function placeGroup(): void {
    const bar = document.querySelector<HTMLElement>("ytmusic-player-bar");
    const barHeight = bar?.offsetHeight ?? 0;
    menu.root.style.setProperty("--fh-bottom", `${groupBottom(barHeight)}px`);
    document.documentElement.style.setProperty("--fh-bar", `${barHeight}px`);
  }

  // The menu, the group's place and the player bar's hearts: drawn on every change, since they depend on the rows too.
  function redrawChrome(): void {
    menu.refresh();
    placeGroup();
    drawPlayerHearts();
  }

  // Draws every song row and queue item, and records the path they were drawn for.
  function syncEvery(): void {
    drawnPath = location.pathname;
    dirty.clear();
    for (const el of document.querySelectorAll(LIST_SELECTOR)) {
      syncListElement(el);
    }
  }

  function refreshAll(): void {
    redrawChrome();
    syncEvery();
  }

  // Rows and queue items changed since the last flush, and whether a flush is already scheduled.
  const dirty = new Set<Element>();
  let flushScheduled = false;
  // The path the rows were last drawn for. The home page gives its rows no rating group, so a navigation draws them all again.
  let drawnPath = location.pathname;

  // Draws what changed since the last flush. The rows change only when they changed or the path did.
  function flush(): void {
    flushScheduled = false;
    redrawChrome();
    if (location.pathname !== drawnPath) {
      syncEvery();
      return;
    }
    const changed = Array.from(dirty);
    dirty.clear();
    for (const el of changed) {
      if (el.isConnected) {
        syncListElement(el);
      }
    }
  }

  // Runs one flush per animation frame. Without requestAnimationFrame (in tests) it runs on the next turn.
  function scheduleFlush(): void {
    if (flushScheduled) {
      return;
    }
    flushScheduled = true;
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(flush);
    } else {
      window.setTimeout(flush, 0);
    }
  }

  // Marks the rows and queue items that a batch of mutations touched, then schedules one flush.
  function markRecords(records: MutationRecord[]): void {
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      const holder = target?.closest(LIST_SELECTOR);
      if (holder) {
        dirty.add(holder);
      }
      for (const node of record.addedNodes) {
        if (node instanceof Element) {
          if (node.matches(LIST_SELECTOR)) {
            dirty.add(node);
          }
          for (const el of node.querySelectorAll(LIST_SELECTOR)) {
            dirty.add(el);
          }
        }
      }
    }
    scheduleFlush();
  }

  // Another tab changed the library, the category or the icons, or cleared the storage (key null): read them again.
  window.addEventListener("storage", (event) => {
    if (
      event.key === STORAGE_KEY ||
      event.key === CATEGORY_KEY ||
      event.key === ICONS_KEY ||
      event.key === SETTINGS_KEY ||
      event.key === null
    ) {
      reload();
    }
  });
  // The row and player bar controls share this stylesheet; it is added once.
  if (document.getElementById(ROW_STYLE_ID) === null) {
    const style = document.createElement("style");
    style.id = ROW_STYLE_ID;
    style.textContent = BASE_CSS + CONTROL_CSS;
    document.head.append(style);
  }
  // Removes the two keys the removed browser sync left on this device. Blocked storage must not stop the page.
  try {
    clearSyncLeftovers(detailsStore);
  } catch (error) {
    // Storage was blocked; the page still starts.
  }
  // YouTube Music reuses the row elements and may change only a text node or a link's href, so those are watched too.
  new MutationObserver(markRecords).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["href"],
  });
  window.addEventListener("resize", placeGroup);
  refreshAll();

  // The song the player reported last, for the play count. Undefined until the first sample, which is not counted.
  let seen: string | undefined;
  setInterval(() => {
    const sampled = sample(seen, playingVideoId());
    seen = sampled.seen;
    if (sampled.play !== null) {
      countPlay(detailsStore, sampled.play, Date.now());
    }
  }, 1000);

  // The sync runs when the page opens, pulls again when the tab regains focus, and pushes when the tab is hidden or closed.
  engine.start();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      engine.hide();
    } else {
      engine.focus();
    }
  });
  // A page that closes sends its pending write at once; the answer cannot be waited for.
  window.addEventListener("pagehide", () => engine.close());
  // A page restored from the back/forward cache never heard the answer of its close write. It syncs at once, so that
  // the copy is adopted before a new change makes the two differ.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      void engine.syncNow();
    }
  });
  window.addEventListener("focus", () => engine.focus());
}
