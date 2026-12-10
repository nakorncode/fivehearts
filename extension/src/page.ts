// Page code: runs only inside the browser, on YouTube Music.
import {
  BAR_TAG,
  CATEGORY_KEY,
  CONTROL_ID,
  EMPTY,
  FILLED,
  FILTER_CHOICES,
  QUEUE_TAG,
  ROW_CLASS,
  ROW_TAG,
  SORT_CHOICES,
  STORAGE_KEY,
  addCategory,
  categoryNames,
  currentSongId,
  emptyLibrary,
  exportText,
  getHearts,
  load,
  matchesFilter,
  mergeLibrary,
  nextHearts,
  orderSongs,
  parseImport,
  queueSongId,
  ratedCount,
  removeCategory,
  save,
  setHearts,
  songIdFromHrefs,
  type Library,
  type StorageLike,
} from "./library.ts";
import { createCompactView } from "./compact.ts";
import { songFromListData, songFromQueueData } from "./songs.ts";
import { KEEP_KEY, checkStillThere, keepPlayingOn } from "./keepplaying.ts";
import { offerPresets } from "./presets.ts";
import { createSyncer, relayTransport } from "./syncer.ts";

declare global {
  interface Window {
    fiveheartsQueueLog?: string[];
  }
}

type MoviePlayer = HTMLElement & {
  getVideoData?: () => { video_id?: unknown } | null | undefined;
  getPlayerState?: () => number;
};

type QueueItem = Element & { data?: unknown };

type PageState = {
  library: Library;
  ok: boolean;
  drawnId: string | null | undefined;
  category: string;
  sort: string;
  filter: string;
};

type ListItem = {
  songId: string;
  title: string;
  artist: string;
  hearts: number;
  index: number;
  row: HTMLElement;
};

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

function readSongId() {
  return currentSongId(playingVideoId(), location.href);
}

// Stops each listed event at the element, so it does not reach the row or the player bar.
function stopEvents(element: HTMLElement, types: string[]): void {
  for (const type of types) {
    element.addEventListener(type, (event) => {
      event.stopPropagation();
    });
  }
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
  return "overall";
}

export function startPage(): void {
  const store = storageOrNull();
  let loaded = { library: emptyLibrary(), ok: false };
  if (store) {
    try {
      loaded = load(store);
    } catch (error) {
      loaded = { library: emptyLibrary(), ok: false };
    }
  }
  // sort and filter are kept in memory only.
  const state: PageState = { library: loaded.library, ok: loaded.ok, drawnId: undefined, category: "overall", sort: "playlist", filter: "all" };
  state.category = readCategory(store, state.library);

  function persistCategory() {
    try {
      store?.setItem(CATEGORY_KEY, state.category);
    } catch (error) {
      // Storage was blocked or full; the choice still applies on this page.
    }
  }

  // Saves the library and lets the synced copy follow.
  function persist(): void {
    if (store !== null && save(store, state.library, state.ok)) {
      syncSoon();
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

  function reload(): void {
    if (store === null) {
      return;
    }
    const reloaded = load(store);
    state.library = reloaded.library;
    state.ok = reloaded.ok;
    state.category = readCategory(store, state.library);
    state.drawnId = undefined;
    refreshAll();
  }

  let syncStatus = "";
  const syncer =
    store === null
      ? null
      : createSyncer({
          storage: store,
          transport: relayTransport(() => void syncer?.run()),
          applied: reload,
          status: (text) => {
            syncStatus = text;
            const shown = document.querySelector(".fivehearts-sync-status");
            if (shown && shown.textContent !== text) {
              shown.textContent = text;
            }
          },
        });

  function appendSync(more: HTMLElement): void {
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "fivehearts-sync";
    check.checked = syncer?.enabled() ?? false;
    check.disabled = syncer === null;
    check.addEventListener("change", () => void syncer?.enable(check.checked));
    label.append(check, " Sync with browser account");
    const status = document.createElement("span");
    status.className = "fivehearts-sync-status";
    status.textContent = syncStatus;
    more.append(label, status);
  }

  function appendKeepPlaying(more: HTMLElement): void {
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "fivehearts-keep";
    check.checked = keepPlayingOn(store);
    check.disabled = store === null;
    check.addEventListener("change", () => {
      try {
        store?.setItem(KEEP_KEY, check.checked ? "on" : "off");
      } catch (error) {
        // Storage was blocked or full; the setting is not kept.
      }
    });
    label.append(check, " Keep playing");
    more.append(label);
  }

  function draw(control: HTMLElement, songId: string | null): void {
    const hearts = songId ? getHearts(state.library, songId, state.category) : 0;
    const buttons = control.querySelectorAll<HTMLButtonElement>("button[data-hearts]");
    for (const button of buttons) {
      const level = Number(button.dataset.hearts);
      button.textContent = level <= hearts ? FILLED : EMPTY;
      button.disabled = !songId;
    }
  }

  // Sets the hearts for a song from a clicked level, then redraws every control.
  function rate(songId: string, clicked: number): void {
    const current = getHearts(state.library, songId, state.category);
    state.library = setHearts(state.library, songId, state.category, nextHearts(current, clicked));
    try {
      persist();
    } catch (error) {
      // Storage was blocked or full; the in-memory rating still shows.
    }
    // A click may change the bar even when the playing song did not change.
    state.drawnId = undefined;
    refreshAll();
  }

  function appendButtons(control: HTMLElement, handler: (event: Event) => void): void {
    for (let level = 1; level <= 5; level += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.hearts = String(level);
      button.setAttribute("aria-label", "Rate " + level + " of 5 hearts");
      button.addEventListener("click", handler);
      control.appendChild(button);
    }
  }

  function onClick(event: Event): void {
    const songId = readSongId();
    if (!songId) {
      return;
    }
    rate(songId, Number((event.currentTarget as HTMLButtonElement).dataset.hearts));
  }

  function ensureControl(bar: HTMLElement): { control: HTMLElement; created: boolean } {
    const existing = bar.querySelector<HTMLElement>("#" + CONTROL_ID);
    if (existing) {
      return { control: existing, created: false };
    }
    const control = document.createElement("div");
    control.id = CONTROL_ID;
    // Floats above the player bar; inside the bar's own layout it sat below the visible area.
    control.style.cssText = "position: fixed; right: 12px; bottom: 80px; z-index: 2000; display: flex; align-items: center; gap: 4px; padding: 4px 8px; background: rgba(0, 0, 0, 0.85); border-radius: 8px;";
    // The player bar handles clicks itself and would navigate away from the song.
    stopEvents(control, ["click", "dblclick", "pointerdown", "mousedown", "keydown", "keyup"]);
    appendButtons(control, onClick);
    const more = document.createElement("div");
    more.className = "fivehearts-more";
    more.style.display = "none";
    appendChooser(control, more);
    // The More group holds the less used controls; it starts hidden so the panel covers less of each row.
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "fivehearts-more-toggle";
    toggle.textContent = "More";
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const open = more.style.display === "none";
      more.style.display = open ? "" : "none";
      toggle.setAttribute("aria-expanded", String(open));
    });
    control.appendChild(toggle);
    control.appendChild(more);
    appendViewSelects(more);
    appendTransfer(more);
    appendSync(more);
    appendKeepPlaying(more);
    appendQueueButton(more);
    bar.appendChild(control);
    return { control, created: true };
  }

  function fillOptions(select: HTMLSelectElement): void {
    for (const name of categoryNames(state.library)) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.appendChild(option);
    }
  }

  // Every control redraws for the chosen category, so the bar must redraw even when the song did not change.
  function chooseCategory(name: string): void {
    state.category = name;
    persistCategory();
    state.drawnId = undefined;
    refreshAll();
  }

  function onNewCategory(): void {
    const answer = window.prompt("New category name");
    if (answer === null) {
      return;
    }
    // Another tab or a sync may have saved while the prompt was open.
    if (store !== null) {
      const reloaded = load(store);
      state.library = reloaded.library;
      state.ok = reloaded.ok;
    }
    const result = addCategory(state.library, answer);
    if (result.error !== null) {
      window.alert(result.error);
      return;
    }
    state.library = result.library;
    try {
      persist();
    } catch (error) {
      // Storage was blocked or full; the category still shows in memory.
    }
    chooseCategory(answer.trim());
  }

  // The select stays on the panel; the New category button goes into the More group.
  function appendChooser(control: HTMLElement, more: HTMLElement): void {
    const select = document.createElement("select");
    select.className = "fivehearts-category";
    select.setAttribute("aria-label", "Heart category");
    fillOptions(select);
    select.addEventListener("change", () => {
      chooseCategory(select.value);
    });
    control.appendChild(select);
    const add = document.createElement("button");
    add.type = "button";
    add.textContent = "New category";
    add.addEventListener("click", onNewCategory);
    more.appendChild(add);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "fivehearts-remove-category";
    remove.textContent = "Remove category";
    remove.addEventListener("click", onRemoveCategory);
    more.appendChild(remove);
  }

  function onRemoveCategory(): void {
    const name = state.category;
    if (name === "overall") {
      window.alert("Choose another category first. overall cannot be removed.");
      return;
    }
    const count = ratedCount(state.library, name);
    if (!window.confirm(`Remove the category "${name}" and its ratings of ${count} songs?`)) {
      return;
    }
    // Another tab may have saved while the question was open, before its storage event arrives.
    if (store !== null && state.ok) {
      ({ library: state.library, ok: state.ok } = load(store));
    }
    state.library = removeCategory(state.library, name);
    try {
      persist();
    } catch (error) {
      // Storage was blocked or full; the removal still shows in memory.
    }
    chooseCategory("overall");
  }

  function addPresets(names: string[]): void {
    for (const name of names) {
      state.library = addCategory(state.library, name).library;
    }
    try {
      persist();
    } catch (error) {
      // Storage was blocked or full; the categories still show in memory.
    }
    state.drawnId = undefined;
    refreshAll();
  }

  // Rebuilds the options only when they differ from the library, so the observer does not loop.
  function syncChooser(bar: HTMLElement): void {
    const select = bar.querySelector<HTMLSelectElement>("#" + CONTROL_ID + " select.fivehearts-category");
    if (!select) {
      return;
    }
    const names = categoryNames(state.library);
    const shown = Array.from(select.options, (option) => option.value);
    if (shown.length !== names.length || shown.some((value, index) => value !== names[index])) {
      select.textContent = "";
      fillOptions(select);
    }
    select.value = state.category;
  }

  function buildSelect(className: string, label: string, choices: ReadonlyArray<readonly [string, string]>): HTMLSelectElement {
    const select = document.createElement("select");
    select.className = className;
    select.setAttribute("aria-label", label);
    for (const [value, text] of choices) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = text;
      select.appendChild(option);
    }
    return select;
  }

  function appendViewSelects(more: HTMLElement): void {
    const sortSelect = buildSelect("fivehearts-sort", "Sort songs", SORT_CHOICES);
    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value;
      refreshAll();
    });
    more.appendChild(sortSelect);
    const filterSelect = buildSelect("fivehearts-filter", "Filter songs", FILTER_CHOICES);
    filterSelect.addEventListener("change", () => {
      state.filter = filterSelect.value;
      refreshAll();
    });
    more.appendChild(filterSelect);
  }

  // The options are fixed, so only the selected values are set here.
  function syncViewSelects(bar: HTMLElement): void {
    const sortSelect = bar.querySelector<HTMLSelectElement>("#" + CONTROL_ID + " select.fivehearts-sort");
    if (sortSelect) {
      sortSelect.value = state.sort;
    }
    const filterSelect = bar.querySelector<HTMLSelectElement>("#" + CONTROL_ID + " select.fivehearts-filter");
    if (filterSelect) {
      filterSelect.value = state.filter;
    }
  }

  // Saves the library as one file through a Blob link; the browser saves the download.
  function exportRatings() {
    const blob = new Blob([exportText(state.library)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fivehearts-ratings.json";
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  // A bad file is refused with an alert and changes nothing.
  function finishImport(text: unknown): void {
    const result = parseImport(text);
    if (result.error !== null || result.library === null) {
      window.alert("This file is not a fivehearts ratings file.");
      return;
    }
    state.library = mergeLibrary(state.library, result.library).library;
    try {
      persist();
    } catch (error) {
      // Storage was blocked or full; the imported ratings still show in memory.
    }
    state.drawnId = undefined;
    refreshAll();
  }

  function appendTransfer(more: HTMLElement): void {
    const exportButton = document.createElement("button");
    exportButton.type = "button";
    exportButton.className = "fivehearts-export";
    exportButton.textContent = "Export ratings";
    exportButton.addEventListener("click", (event) => {
      event.stopPropagation();
      exportRatings();
    });
    more.appendChild(exportButton);

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json";
    fileInput.className = "fivehearts-import-file";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      // Cleared at once so the same file can be chosen again; the File object read below stays valid.
      fileInput.value = "";
      if (!file) {
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        finishImport(reader.result);
      });
      reader.readAsText(file);
    });

    const importButton = document.createElement("button");
    importButton.type = "button";
    importButton.className = "fivehearts-import";
    importButton.textContent = "Import ratings";
    importButton.addEventListener("click", (event) => {
      event.stopPropagation();
      fileInput.click();
    });
    more.appendChild(importButton);
    more.appendChild(fileInput);
  }

  // The only menu item this code clicks. Like, Dislike and Add to queue are never looked up.
  const PLAY_NEXT = "Play next";
  // Player states 1, 2 and 3 mean a song is playing, paused or buffering.
  const PLAYING_STATES = [1, 2, 3];
  let queueBusy = false;

  function wait(ms: number): Promise<void> {
    return new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  function normalizedText(el: Element): string {
    return (el.textContent ?? "").replace(/\s+/g, " ").trim();
  }

  function playerStateNow(): number {
    const player = document.getElementById("movie_player") as MoviePlayer | null;
    return player && typeof player.getPlayerState === "function" ? player.getPlayerState() : -1;
  }

  // The open menu's "Play next" item, taken as the deepest match so that the click lands on the item itself.
  function openPlayNext(): HTMLElement | null {
    for (const dropdown of document.querySelectorAll("tp-yt-iron-dropdown")) {
      if (dropdown.getClientRects().length === 0) {
        continue;
      }
      const matches = Array.from(dropdown.querySelectorAll<HTMLElement>("*")).filter((el) => normalizedText(el) === PLAY_NEXT);
      if (matches.length > 0) {
        return matches[matches.length - 1];
      }
    }
    return null;
  }

  async function findPlayNext(timeoutMs: number): Promise<HTMLElement | null> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const item = openPlayNext();
      if (item) {
        return item;
      }
      if (Date.now() >= deadline) {
        return null;
      }
      await wait(50);
    }
  }

  function pressEscape() {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  }

  // Clicks the item only when its label is exactly "Play next"; returns false otherwise.
  function clickPlayNext(item: HTMLElement): boolean {
    if (normalizedText(item) !== PLAY_NEXT) {
      return false;
    }
    if (!Array.isArray(window.fiveheartsQueueLog)) {
      window.fiveheartsQueueLog = [];
    }
    window.fiveheartsQueueLog.push(PLAY_NEXT);
    item.click();
    return true;
  }

  // Returns true when the row was queued. A missing menu or item counts as a failure.
  async function queueRow(row: HTMLElement): Promise<boolean> {
    const menu = row.querySelector<HTMLButtonElement>('button[aria-label="Action menu"]');
    if (!menu) {
      return false;
    }
    menu.click();
    const item = await findPlayNext(2000);
    if (!item || !clickPlayNext(item)) {
      pressEscape();
      return false;
    }
    await wait(400);
    return true;
  }

  // Rows the owner can see, in page order, without the song that plays.
  function shownRowsToQueue(): HTMLElement[] {
    const playing = playingVideoId();
    return songRows().filter((row) => row.style.display !== "none" && songIdOf(row) !== playing);
  }

  async function queueShown(button: HTMLButtonElement): Promise<void> {
    if (queueBusy) {
      return;
    }
    if (!PLAYING_STATES.includes(playerStateNow())) {
      button.textContent = "Play a song first";
      return;
    }
    // Reverse order: each "Play next" goes ahead of the one before, so the first shown row plays first.
    const rows = shownRowsToQueue().reverse();
    queueBusy = true;
    button.textContent = "Queueing…";
    let added = 0;
    let failed = 0;
    try {
      for (const row of rows) {
        if (await queueRow(row)) {
          added += 1;
        } else {
          failed += 1;
        }
      }
    } finally {
      queueBusy = false;
    }
    button.textContent = "Queued " + added + ", failed " + failed;
  }

  function appendQueueButton(more: HTMLElement): void {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fivehearts-queue-shown";
    button.textContent = "Queue shown";
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      queueShown(button);
    });
    more.appendChild(button);
  }

  function sync(): void {
    const bar = document.querySelector<HTMLElement>(BAR_TAG);
    if (!bar) {
      return;
    }
    const { control, created } = ensureControl(bar);
    syncChooser(bar);
    syncViewSelects(bar);
    const songId = readSongId();
    if (!created && songId === state.drawnId) {
      return;
    }
    state.drawnId = songId;
    draw(control, songId);
  }

  // The song id of a row or queue item is read from the element each time, because YouTube reuses elements.
  function songIdOf(el: Element): string | null {
    if (el.localName === ROW_TAG) {
      return songIdFromHrefs(Array.from(el.querySelectorAll('a[href*="watch"]'), (a) => a.getAttribute("href")));
    }
    return queueSongId((el as QueueItem).data);
  }

  function onRowClick(event: Event): void {
    const button = event.currentTarget as HTMLButtonElement;
    const songId = songIdOf((button.parentNode as Element).parentNode as Element);
    if (!songId) {
      return;
    }
    rate(songId, Number(button.dataset.hearts));
  }

  function addRowControl(el: HTMLElement): HTMLElement {
    const control = document.createElement("div");
    control.className = ROW_CLASS;
    // Rating must not start the row or queue item playing.
    stopEvents(control, ["click", "dblclick", "pointerdown", "mousedown"]);
    appendButtons(control, onRowClick);
    el.appendChild(control);
    return control;
  }

  function syncListElement(el: HTMLElement): void {
    const songId = songIdOf(el);
    const existing = el.querySelector<HTMLElement>(":scope > ." + ROW_CLASS);
    if (!songId) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    const control = existing || addRowControl(el);
    const shown = String(getHearts(state.library, songId, state.category));
    const title = listTitle(el);
    if (control.dataset.title !== title) {
      control.dataset.title = title;
      for (const button of control.querySelectorAll<HTMLButtonElement>("button[data-hearts]")) {
        button.setAttribute("aria-label", `Rate ${button.dataset.hearts} of 5 hearts` + (title ? `: ${title}` : ""));
      }
    }
    if (control.dataset.song === songId && control.dataset.hearts === shown && control.dataset.category === state.category) {
      return;
    }
    control.dataset.song = songId;
    control.dataset.hearts = shown;
    control.dataset.category = state.category;
    draw(control, songId);
  }

  // The song's name for the heart buttons: from the element's data, else from what the row prints.
  function listTitle(el: HTMLElement): string {
    const data = (el as HTMLElement & { data?: unknown }).data;
    const song = el.localName === QUEUE_TAG ? songFromQueueData(data) : songFromListData(data);
    return song?.title || titleOf(el);
  }

  function syncListElements(): void {
    for (const el of document.querySelectorAll<HTMLElement>(ROW_TAG + ", " + QUEUE_TAG)) {
      syncListElement(el);
    }
  }

  function textFrom(row: Element, selector: string): string {
    const el = row.querySelector(selector);
    return el ? (el.textContent ?? "").trim() : "";
  }

  function titleOf(row: HTMLElement): string {
    return textFrom(row, ".title-column yt-formatted-string");
  }

  function artistOf(row: HTMLElement): string {
    return textFrom(row, ".secondary-flex-columns yt-formatted-string, .secondary-flex-columns a");
  }

  // Only song rows are sorted and filtered; queue items are left alone.
  function songRows(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>(ROW_TAG)).filter((row) => songIdOf(row) !== null);
  }

  // A song keeps the index it had at first sight in its list container, so a replaced row goes back to its place.
  // originalIndex maps container -> Map(songId -> index); nextIndex numbers new songs.
  const originalIndex = new WeakMap<HTMLElement, Map<string, number>>();
  let nextIndex = 0;

  function applyListView(): void {
    const groups = new Map<HTMLElement, ListItem[]>();
    for (const row of songRows()) {
      const parent = row.parentElement;
      if (!parent) {
        continue;
      }
      const songId = songIdOf(row) as string;
      let indexes = originalIndex.get(parent);
      if (!indexes) {
        indexes = new Map();
        originalIndex.set(parent, indexes);
      }
      if (!indexes.has(songId)) {
        indexes.set(songId, nextIndex);
        nextIndex += 1;
      }
      const item = {
        songId,
        title: titleOf(row),
        artist: artistOf(row),
        hearts: getHearts(state.library, songId, state.category),
        index: indexes.get(songId) as number,
        row,
      };
      const shown = matchesFilter(item.hearts, state.filter) ? "" : "none";
      if (row.style.display !== shown) {
        row.style.display = shown;
      }
      if (!groups.has(parent)) {
        groups.set(parent, []);
      }
      groups.get(parent)!.push(item);
    }
    for (const [parent, items] of groups) {
      const members = new Set<Element>(items.map((item) => item.row));
      // cursor is the first row of the group that is not yet in its wanted place.
      let cursor = parent.firstElementChild;
      for (const item of orderSongs(items, state.sort)) {
        while (cursor !== null && !members.has(cursor)) {
          cursor = cursor.nextElementSibling;
        }
        if (cursor === item.row) {
          cursor = cursor.nextElementSibling;
        } else {
          parent.insertBefore(item.row, cursor);
        }
      }
    }
  }

  const compactView = createCompactView({
    storage: store,
    category: () => state.category,
    hearts: (songId) => getHearts(state.library, songId, state.category),
    rate,
    playingId: readSongId,
    ratedIds: () => Object.keys(state.library.ratings),
    ratingsReadable: () => state.ok,
  });

  function refreshAll(): void {
    // The suggestions are only for a library without categories, however one was added.
    if (state.library.categories.length > 0) {
      document.getElementById("fivehearts-presets")?.remove();
    }
    sync();
    syncListElements();
    applyListView();
    compactView.refresh();
  }

  // Another tab changed the library or the category, or cleared the storage (key null): read them again.
  function onStorage(event: StorageEvent): void {
    if (store === null) {
      return;
    }
    if (event.key !== STORAGE_KEY && event.key !== CATEGORY_KEY && event.key !== null) {
      return;
    }
    reload();
  }

  window.addEventListener("storage", onStorage);
  void syncer?.run();
  window.setInterval(() => checkStillThere(store, document), 5000);
  if (store !== null && state.ok && state.library.categories.length === 0) {
    offerPresets(store, addPresets);
  }
  const observer = new MutationObserver(refreshAll);
  observer.observe(document.body, { subtree: true, childList: true });
  refreshAll();
}
