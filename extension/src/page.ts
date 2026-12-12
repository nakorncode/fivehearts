// Page code: runs only inside the browser, on YouTube Music.
import {
  CATEGORY,
  CATEGORY_KEY,
  EMPTY,
  FILLED,
  QUEUE_TAG,
  ROW_CLASS,
  ROW_TAG,
  STORAGE_KEY,
  addCategory,
  categoryNames,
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
import { createMenu } from "./menu.ts";
import { appQueue, fetchEntries, playChoices } from "./play.ts";
import { countPlay, loadPlays, resetPlays, sample } from "./plays.ts";
import { EVERYTHING_PHRASE, VIEWS_PHRASE, clearDevice, typedMatches } from "./reset.ts";
import { songFromQueueData, titleFromListData, type Song } from "./songs.ts";
import { tableRows } from "./songtable.ts";
import { createSyncer, relayTransport } from "./syncer.ts";
import { createTableDialog } from "./table-dialog.ts";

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
  };
  state.category = readCategory(store, state.library);

  // Keeps the title, artist and album of the songs a play fetched, without changing the play itself.
  function rememberDetails(entries: Song[]): void {
    state.details = mergeDetails(state.details, entries);
    saveDetails(detailsStore, state.details);
  }

  // Shown in the menu's status line while the browser refuses the library write.
  const NOT_SAVED = "Not saved: browser storage is full or blocked. Export a backup to keep a copy.";
  let saveRefused = false;

  // Saves the library and lets the synced copy follow.
  function persist(): void {
    try {
      if (store !== null && save(store, state.library, state.ok)) {
        if (saveRefused) {
          saveRefused = false;
          menu.status("");
        }
        syncSoon();
      }
    } catch (error) {
      // Storage was blocked or full; the change still shows on this page, and the menu says it is not saved.
      saveRefused = true;
      menu.status(NOT_SAVED);
    }
  }

  let syncTimer: ReturnType<typeof setTimeout> | undefined;
  // Several clicks in a row become one write; the sync store limits writes.
  function syncSoon(): void {
    if (syncer?.enabled()) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => void syncer.run(), 2000);
    }
  }

  // Another tab or a sync may have saved, for example while a question was open.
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
    refreshAll();
  }

  const syncer =
    store === null
      ? null
      : createSyncer({
          storage: store,
          transport: relayTransport(() => void syncer?.run()),
          applied: reload,
          status: (text) => menu.status(text),
        });

  // Sets the hearts for a song from a clicked level, then redraws every control.
  function rate(songId: string, clicked: number): void {
    const current = getHearts(state.library, songId, state.category);
    state.library = setHearts(state.library, songId, state.category, nextHearts(current, clicked));
    if (current === 0) {
      state.library = setLoved(state.library, songId, state.category, Math.floor(Date.now() / 1000));
    }
    persist();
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
  const RESET_NEEDS_SYNC_OFF = "Turn off Sync with browser account first.";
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

  // Deletes this device's ratings, categories, song details and sync base after the owner types the phrase.
  // The synced copy in the browser is kept, so it is not touched here.
  function resetEverything(): void {
    if (syncer?.enabled()) {
      menu.status(RESET_NEEDS_SYNC_OFF);
      return;
    }
    const answer = window.prompt(
      "Type \"delete everything\" exactly to confirm.\n\nThis deletes every rating, category, song detail and loved date on this device. It cannot be undone.",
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
    loadDetails: async (videoIds) => {
      const app = appQueue(document);
      if (!app) {
        return;
      }
      try {
        const { entries } = await fetchEntries(app, videoIds.map((videoId) => ({ videoId, loved: undefined })));
        rememberDetails(entries);
      } catch (error) {
        // The table works without titles; a failed answer leaves them empty.
      }
    },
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
    choose,
    create,
    rename,
    remove,
    exportRatings,
    importText,
    resetEverything,
    resetPlays: () => resetViews(),
    // The table opens with no filter from the menu: Overall, 1 to 5, and the table's own sort.
    showSongs: () => {
      tableCategory = CATEGORY;
      dialog.open({ category: CATEGORY, lowest: 1, highest: 5 });
    },
    sync: syncer && { enabled: syncer.enabled, enable: (on) => void syncer.enable(on) },
  });
  appendButtons(menu.current, (_button, level) => {
    const songId = readSongId();
    if (songId) {
      rate(songId, level);
    }
  });

  // Writes the buttons only when the song or its hearts differ, so the observer does not loop.
  function draw(control: HTMLElement, songId: string | null): void {
    const hearts = songId ? getHearts(state.library, songId, state.category) : 0;
    const shown = `${songId ?? ""} ${hearts}`;
    if (control.dataset.shown === shown) {
      return;
    }
    control.dataset.shown = shown;
    for (const button of control.querySelectorAll<HTMLButtonElement>("button[data-hearts]")) {
      button.textContent = Number(button.dataset.hearts) <= hearts ? FILLED : EMPTY;
      button.disabled = !songId;
    }
  }

  function addRowControl(el: Element): HTMLElement {
    const control = document.createElement("div");
    control.className = ROW_CLASS;
    // Rating must not start the row or queue item playing.
    for (const type of ["click", "dblclick", "pointerdown", "mousedown"]) {
      control.addEventListener(type, (event) => event.stopPropagation());
    }
    appendButtons(control, (_button, level) => {
      const songId = songIdOf(el);
      if (songId) {
        rate(songId, level);
      }
    });
    el.appendChild(control);
    return control;
  }

  function syncListElement(el: Element): void {
    const songId = songIdOf(el);
    const existing = el.querySelector<HTMLElement>(`:scope > .${ROW_CLASS}`);
    if (!songId) {
      existing?.remove();
      return;
    }
    const control = existing ?? addRowControl(el);
    const title = listTitle(el);
    if (control.dataset.title !== title) {
      control.dataset.title = title;
      for (const button of control.querySelectorAll<HTMLButtonElement>("button[data-hearts]")) {
        button.setAttribute("aria-label", `Rate ${button.dataset.hearts} of 5 hearts` + (title ? `: ${title}` : ""));
      }
    }
    draw(control, songId);
  }

  function refreshAll(): void {
    menu.refresh();
    draw(menu.current, readSongId());
    for (const el of document.querySelectorAll(`${ROW_TAG}, ${QUEUE_TAG}`)) {
      syncListElement(el);
    }
  }

  // Another tab changed the library or the category, or cleared the storage (key null): read them again.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === CATEGORY_KEY || event.key === null) {
      reload();
    }
  });
  void syncer?.run();
  new MutationObserver(refreshAll).observe(document.body, { subtree: true, childList: true });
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
}
