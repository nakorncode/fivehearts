// Page code: runs only inside the browser, on YouTube Music.
import {
  BAR_TAG,
  CATEGORY_KEY,
  CONTROL_ID,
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
  load,
  mergeLibrary,
  nextHearts,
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
import { songFromQueueData, titleFromListData } from "./songs.ts";
import { createSyncer, relayTransport } from "./syncer.ts";

type MoviePlayer = HTMLElement & {
  getVideoData?: () => { video_id?: unknown } | null | undefined;
};

type QueueItem = Element & { data?: unknown };

type PageState = {
  library: Library;
  ok: boolean;
  drawnId: string | null | undefined;
  category: string;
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
  const state: PageState = { library: loaded.library, ok: loaded.ok, drawnId: undefined, category: "overall" };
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
    appendTransfer(more);
    appendSync(more);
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

  function sync(): void {
    const bar = document.querySelector<HTMLElement>(BAR_TAG);
    if (!bar) {
      return;
    }
    const { control, created } = ensureControl(bar);
    syncChooser(bar);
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
    const title = el.localName === QUEUE_TAG ? songFromQueueData(data)?.title : titleFromListData(data);
    return title || textFrom(el, ".title-column yt-formatted-string");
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

  function refreshAll(): void {
    sync();
    syncListElements();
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
  const observer = new MutationObserver(refreshAll);
  observer.observe(document.body, { subtree: true, childList: true });
  refreshAll();
}
