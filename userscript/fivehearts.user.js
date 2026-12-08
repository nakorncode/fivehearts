// ==UserScript==
// @name         fivehearts hearts
// @namespace    fivehearts
// @version      0.1.0
// @description  1-5 hearts for the song playing on YouTube Music
// @match        https://music.youtube.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  const STORAGE_KEY = "fivehearts.library.v1";
  const CATEGORY_KEY = "fivehearts.category.v1";
  const CATEGORY = "overall";
  const CATEGORY_NAME_LIMIT = 30;
  const BAR_TAG = "ytmusic-player-bar";
  const ROW_TAG = "ytmusic-responsive-list-item-renderer";
  const QUEUE_TAG = "ytmusic-player-queue-item";
  const CONTROL_ID = "fivehearts-hearts";
  const ROW_CLASS = "fivehearts-row";
  const FILLED = "♥";
  const EMPTY = "♡";
  const SORT_CHOICES = [
    ["playlist", "Playlist order"],
    ["hearts-high", "Hearts, high first"],
    ["hearts-low", "Hearts, low first"],
    ["title", "Title A to Z"],
    ["artist", "Artist A to Z"],
  ];
  const FILTER_CHOICES = [
    ["all", "All songs"],
    ["unrated", "Not rated"],
    ["rated", "Rated"],
    ["three", "3 hearts or more"],
    ["five", "5 hearts only"],
  ];

  function emptyLibrary() {
    return { version: 1, categories: [], ratings: {} };
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function isCategoryList(value) {
    return Array.isArray(value) && value.every((name) => typeof name === "string" && name !== "");
  }

  // Returns { library, ok }. ok is false when the stored text cannot be read safely.
  function load(storage) {
    let text;
    try {
      text = storage.getItem(STORAGE_KEY);
    } catch (error) {
      return { library: emptyLibrary(), ok: false };
    }
    if (text === null || text === undefined) {
      return { library: emptyLibrary(), ok: true };
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return { library: emptyLibrary(), ok: false };
    }
    if (!isPlainObject(parsed) || typeof parsed.version !== "number" || parsed.version > 1) {
      return { library: emptyLibrary(), ok: false };
    }
    // A wrong shape is refused rather than repaired, so that a later save cannot overwrite it.
    if (parsed.categories !== undefined && !isCategoryList(parsed.categories)) {
      return { library: emptyLibrary(), ok: false };
    }
    if (parsed.ratings !== undefined && !isPlainObject(parsed.ratings)) {
      return { library: emptyLibrary(), ok: false };
    }
    const library = Object.assign(emptyLibrary(), parsed);
    library.version = 1;
    return { library, ok: true };
  }

  // Refuses to write unless the library was loaded without error.
  function save(storage, library, ok) {
    if (ok !== true) {
      return false;
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(library));
    return true;
  }

  function clampHearts(value) {
    const whole = Math.floor(Number(value));
    if (!Number.isFinite(whole)) {
      return 0;
    }
    return Math.min(5, Math.max(0, whole));
  }

  // Returns a new library; the argument is not changed.
  function setHearts(library, videoId, category, hearts) {
    const level = clampHearts(hearts);
    const ratings = Object.assign({}, library.ratings);
    const song = Object.assign({}, isPlainObject(ratings[videoId]) ? ratings[videoId] : {});
    if (level === 0) {
      delete song[category];
    } else {
      song[category] = level;
    }
    if (Object.keys(song).length === 0) {
      delete ratings[videoId];
    } else {
      ratings[videoId] = song;
    }
    return Object.assign({}, library, { ratings });
  }

  function getHearts(library, videoId, category) {
    const ratings = library && library.ratings;
    if (!isPlainObject(ratings) || !Object.prototype.hasOwnProperty.call(ratings, videoId)) {
      return 0;
    }
    const song = ratings[videoId];
    if (!isPlainObject(song)) {
      return 0;
    }
    return clampHearts(song[category]);
  }

  // Clicking the current level clears the rating; any other level sets it.
  function nextHearts(current, clicked) {
    const target = clampHearts(clicked);
    return clampHearts(current) === target ? 0 : target;
  }

  function videoIdFrom(href) {
    if (typeof href !== "string" || href === "") {
      return null;
    }
    let url;
    try {
      url = new URL(href, "https://music.youtube.com/");
    } catch (error) {
      return null;
    }
    return url.searchParams.get("v") || null;
  }

  // The player's own id wins; the watch URL is the fallback.
  function currentSongId(playerVideoId, href) {
    if (typeof playerVideoId === "string" && playerVideoId !== "") {
      return playerVideoId;
    }
    return videoIdFrom(href);
  }

  // The first watch link that names a song gives the row's song id.
  function songIdFromHrefs(hrefs) {
    if (!Array.isArray(hrefs)) {
      return null;
    }
    for (const href of hrefs) {
      if (typeof href === "string" && href.includes("watch")) {
        const id = videoIdFrom(href);
        if (id !== null) {
          return id;
        }
      }
    }
    return null;
  }

  // A queue item's song id is the videoId in its component data.
  function queueSongId(data) {
    if (data && typeof data === "object" && typeof data.videoId === "string" && data.videoId !== "") {
      return data.videoId;
    }
    return null;
  }

  // "overall" first, then the stored names in order, without repeats.
  function categoryNames(library) {
    const names = [CATEGORY];
    const list = library && Array.isArray(library.categories) ? library.categories : [];
    for (const name of list) {
      if (typeof name === "string" && name !== CATEGORY && !names.includes(name)) {
        names.push(name);
      }
    }
    return names;
  }

  // Returns { library, error }; the argument is not changed.
  function addCategory(library, name) {
    if (typeof name !== "string" || name.trim() === "") {
      return { library, error: "A category needs a name." };
    }
    const trimmed = name.trim();
    if ([...trimmed].length > CATEGORY_NAME_LIMIT) {
      return { library, error: "A name has at most 30 characters." };
    }
    const key = trimmed.toLowerCase();
    if (categoryNames(library).some((existing) => existing.toLowerCase() === key)) {
      return { library, error: "There already is a category with this name." };
    }
    const categories = (Array.isArray(library.categories) ? library.categories : []).concat([trimmed]);
    return { library: Object.assign({}, library, { categories }), error: null };
  }

  // Hearts are 0 to 5, and 0 means not rated. An unknown key keeps every row.
  function matchesFilter(hearts, key) {
    if (key === "unrated") {
      return hearts === 0;
    }
    if (key === "rated") {
      return hearts >= 1;
    }
    if (key === "three") {
      return hearts >= 3;
    }
    if (key === "five") {
      return hearts === 5;
    }
    return true;
  }

  function textOf(value) {
    return String(value ?? "");
  }

  function byPlaylist(a, b) {
    return a.index - b.index;
  }

  function byText(field) {
    return (a, b) => textOf(a[field]).localeCompare(textOf(b[field]), undefined, { sensitivity: "base" }) || byPlaylist(a, b);
  }

  // Returns a new array; the argument and its items are not changed. Ties keep the playlist order.
  function orderSongs(items, key) {
    let compare = byPlaylist;
    if (key === "hearts-high") {
      compare = (a, b) => b.hearts - a.hearts || byPlaylist(a, b);
    } else if (key === "hearts-low") {
      compare = (a, b) => a.hearts - b.hearts || byPlaylist(a, b);
    } else if (key === "title") {
      compare = byText("title");
    } else if (key === "artist") {
      compare = byText("artist");
    }
    return items.slice().sort(compare);
  }

  // The stored shape, as JSON text for the export file.
  function exportText(library) {
    return JSON.stringify(
      {
        version: 1,
        categories: Array.isArray(library.categories) ? library.categories : [],
        ratings: isPlainObject(library.ratings) ? library.ratings : {},
      },
      null,
      2,
    );
  }

  // Returns { library, error }; error is a string when the text is not a fivehearts ratings file.
  function parseImport(text) {
    if (typeof text !== "string") {
      return { library: null, error: "The file is not text." };
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return { library: null, error: "The file is not valid JSON." };
    }
    if (!isPlainObject(parsed)) {
      return { library: null, error: "The file does not hold an object." };
    }
    if (typeof parsed.version !== "number" || parsed.version > 1) {
      return { library: null, error: "The file has an unknown version." };
    }
    if (parsed.categories !== undefined && !isCategoryList(parsed.categories)) {
      return { library: null, error: "The categories are not a list of names." };
    }
    if (parsed.ratings !== undefined && !isPlainObject(parsed.ratings)) {
      return { library: null, error: "The ratings are not an object." };
    }
    return {
      library: {
        version: 1,
        categories: parsed.categories !== undefined ? parsed.categories : [],
        ratings: parsed.ratings !== undefined ? parsed.ratings : {},
      },
      error: null,
    };
  }

  // Returns { library }; neither argument is changed. A rating already set in local is kept.
  function mergeLibrary(local, imported) {
    const categories = (Array.isArray(local.categories) ? local.categories : []).slice();
    const known = new Set(categoryNames({ categories }).map((name) => name.toLowerCase()));
    for (const name of Array.isArray(imported.categories) ? imported.categories : []) {
      if (typeof name !== "string") {
        continue;
      }
      const trimmed = name.trim();
      if (trimmed === "" || [...trimmed].length > CATEGORY_NAME_LIMIT) {
        continue;
      }
      const key = trimmed.toLowerCase();
      if (known.has(key)) {
        continue;
      }
      known.add(key);
      categories.push(trimmed);
    }

    const ratings = {};
    const localRatings = isPlainObject(local.ratings) ? local.ratings : {};
    for (const songId of Object.keys(localRatings)) {
      const song = localRatings[songId];
      ratings[songId] = isPlainObject(song) ? Object.assign({}, song) : song;
    }
    const importedRatings = isPlainObject(imported.ratings) ? imported.ratings : {};
    for (const songId of Object.keys(importedRatings)) {
      const song = importedRatings[songId];
      if (!isPlainObject(song)) {
        continue;
      }
      for (const category of Object.keys(song)) {
        const value = song[category];
        if (typeof value !== "number" || !Number.isFinite(value)) {
          continue;
        }
        const level = Math.floor(value);
        if (level < 1 || level > 5 || getHearts(local, songId, category) !== 0) {
          continue;
        }
        const target = isPlainObject(ratings[songId]) ? ratings[songId] : {};
        ratings[songId] = Object.assign({}, target, { [category]: level });
      }
    }

    return { library: Object.assign({}, local, { categories, ratings }) };
  }

  if (typeof module !== "undefined") { module.exports = { load, save, setHearts, getHearts, nextHearts, currentSongId, songIdFromHrefs, queueSongId, categoryNames, addCategory, matchesFilter, orderSongs, exportText, parseImport, mergeLibrary }; }

  // Page code: runs only inside the browser.
  function storageOrNull() {
    try {
      return window.localStorage;
    } catch (error) {
      return null;
    }
  }

  // YouTube's own player knows the song even when the URL no longer names it.
  function playingVideoId() {
    try {
      const player = document.getElementById("movie_player");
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
  function stopEvents(element, types) {
    for (const type of types) {
      element.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    }
  }

  // The saved choice is used only while it is still a name in the library.
  function readCategory(storage, library) {
    try {
      const text = storage.getItem(CATEGORY_KEY);
      if (typeof text === "string" && categoryNames(library).includes(text)) {
        return text;
      }
    } catch (error) {
      // Storage was blocked; overall is used.
    }
    return "overall";
  }

  function startPage() {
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
    const state = { library: loaded.library, ok: loaded.ok, drawnId: undefined, category: "overall", sort: "playlist", filter: "all" };
    state.category = readCategory(store, state.library);

    function persistCategory() {
      try {
        store.setItem(CATEGORY_KEY, state.category);
      } catch (error) {
        // Storage was blocked or full; the choice still applies on this page.
      }
    }

    function draw(control, songId) {
      const hearts = songId ? getHearts(state.library, songId, state.category) : 0;
      const buttons = control.querySelectorAll("button[data-hearts]");
      for (const button of buttons) {
        const level = Number(button.dataset.hearts);
        button.textContent = level <= hearts ? FILLED : EMPTY;
        button.disabled = !songId;
      }
    }

    // Sets the hearts for a song from a clicked level, then redraws every control.
    function rate(songId, clicked) {
      const current = getHearts(state.library, songId, state.category);
      state.library = setHearts(state.library, songId, state.category, nextHearts(current, clicked));
      try {
        save(store, state.library, state.ok);
      } catch (error) {
        // Storage was blocked or full; the in-memory rating still shows.
      }
      // A click may change the bar even when the playing song did not change.
      state.drawnId = undefined;
      refreshAll();
    }

    function appendButtons(control, handler) {
      for (let level = 1; level <= 5; level += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.hearts = String(level);
        button.setAttribute("aria-label", "Rate " + level + " of 5 hearts");
        button.addEventListener("click", handler);
        control.appendChild(button);
      }
    }

    function onClick(event) {
      const songId = readSongId();
      if (!songId) {
        return;
      }
      rate(songId, Number(event.currentTarget.dataset.hearts));
    }

    function ensureControl(bar) {
      const existing = bar.querySelector("#" + CONTROL_ID);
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
      appendQueueButton(more);
      bar.appendChild(control);
      return { control, created: true };
    }

    function fillOptions(select) {
      for (const name of categoryNames(state.library)) {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
      }
    }

    // Every control redraws for the chosen category, so the bar must redraw even when the song did not change.
    function chooseCategory(name) {
      state.category = name;
      persistCategory();
      state.drawnId = undefined;
      refreshAll();
    }

    function onNewCategory() {
      const answer = window.prompt("New category name");
      if (answer === null) {
        return;
      }
      const result = addCategory(state.library, answer);
      if (result.error !== null) {
        window.alert(result.error);
        return;
      }
      state.library = result.library;
      try {
        save(store, state.library, state.ok);
      } catch (error) {
        // Storage was blocked or full; the category still shows in memory.
      }
      chooseCategory(answer.trim());
    }

    // The select stays on the panel; the New category button goes into the More group.
    function appendChooser(control, more) {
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
    }

    // Rebuilds the options only when they differ from the library, so the observer does not loop.
    function syncChooser(bar) {
      const select = bar.querySelector("#" + CONTROL_ID + " select.fivehearts-category");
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

    function buildSelect(className, label, choices) {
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

    function appendViewSelects(more) {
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
    function syncViewSelects(bar) {
      const sortSelect = bar.querySelector("#" + CONTROL_ID + " select.fivehearts-sort");
      if (sortSelect) {
        sortSelect.value = state.sort;
      }
      const filterSelect = bar.querySelector("#" + CONTROL_ID + " select.fivehearts-filter");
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
    function finishImport(text) {
      const result = parseImport(text);
      if (result.error !== null) {
        window.alert("This file is not a fivehearts ratings file.");
        return;
      }
      state.library = mergeLibrary(state.library, result.library).library;
      try {
        save(store, state.library, state.ok);
      } catch (error) {
        // Storage was blocked or full; the imported ratings still show in memory.
      }
      state.drawnId = undefined;
      refreshAll();
    }

    function appendTransfer(more) {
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

    function wait(ms) {
      return new Promise((resolve) => {
        setTimeout(resolve, ms);
      });
    }

    function normalizedText(el) {
      return el.textContent.replace(/\s+/g, " ").trim();
    }

    function playerStateNow() {
      const player = document.getElementById("movie_player");
      return player && typeof player.getPlayerState === "function" ? player.getPlayerState() : -1;
    }

    // The open menu's "Play next" item, taken as the deepest match so that the click lands on the item itself.
    function openPlayNext() {
      for (const dropdown of document.querySelectorAll("tp-yt-iron-dropdown")) {
        if (dropdown.getClientRects().length === 0) {
          continue;
        }
        const matches = Array.from(dropdown.querySelectorAll("*")).filter((el) => normalizedText(el) === PLAY_NEXT);
        if (matches.length > 0) {
          return matches[matches.length - 1];
        }
      }
      return null;
    }

    async function findPlayNext(timeoutMs) {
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
    function clickPlayNext(item) {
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
    async function queueRow(row) {
      const menu = row.querySelector('button[aria-label="Action menu"]');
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
    function shownRowsToQueue() {
      const playing = playingVideoId();
      return songRows().filter((row) => row.style.display !== "none" && songIdOf(row) !== playing);
    }

    async function queueShown(button) {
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

    function appendQueueButton(more) {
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

    function sync() {
      const bar = document.querySelector(BAR_TAG);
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
    function songIdOf(el) {
      if (el.localName === ROW_TAG) {
        return songIdFromHrefs(Array.from(el.querySelectorAll('a[href*="watch"]'), (a) => a.getAttribute("href")));
      }
      return queueSongId(el.data);
    }

    function onRowClick(event) {
      const button = event.currentTarget;
      const songId = songIdOf(button.parentNode.parentNode);
      if (!songId) {
        return;
      }
      rate(songId, Number(button.dataset.hearts));
    }

    function addRowControl(el) {
      const control = document.createElement("div");
      control.className = ROW_CLASS;
      // Rating must not start the row or queue item playing.
      stopEvents(control, ["click", "dblclick", "pointerdown", "mousedown"]);
      appendButtons(control, onRowClick);
      el.appendChild(control);
      return control;
    }

    function syncListElement(el) {
      const songId = songIdOf(el);
      const existing = el.querySelector(":scope > ." + ROW_CLASS);
      if (!songId) {
        if (existing) {
          existing.remove();
        }
        return;
      }
      const control = existing || addRowControl(el);
      const shown = String(getHearts(state.library, songId, state.category));
      if (control.dataset.song === songId && control.dataset.hearts === shown && control.dataset.category === state.category) {
        return;
      }
      control.dataset.song = songId;
      control.dataset.hearts = shown;
      control.dataset.category = state.category;
      draw(control, songId);
    }

    function syncListElements() {
      for (const el of document.querySelectorAll(ROW_TAG + ", " + QUEUE_TAG)) {
        syncListElement(el);
      }
    }

    function textFrom(row, selector) {
      const el = row.querySelector(selector);
      return el ? el.textContent.trim() : "";
    }

    function titleOf(row) {
      return textFrom(row, ".title-column yt-formatted-string");
    }

    function artistOf(row) {
      return textFrom(row, ".secondary-flex-columns yt-formatted-string, .secondary-flex-columns a");
    }

    // Only song rows are sorted and filtered; queue items are left alone.
    function songRows() {
      return Array.from(document.querySelectorAll(ROW_TAG)).filter((row) => songIdOf(row) !== null);
    }

    // A song keeps the index it had at first sight in its list container, so a replaced row goes back to its place.
    // originalIndex maps container -> Map(songId -> index); nextIndex numbers new songs.
    const originalIndex = new WeakMap();
    let nextIndex = 0;

    function applyListView() {
      const groups = new Map();
      for (const row of songRows()) {
        const parent = row.parentElement;
        if (!parent) {
          continue;
        }
        const songId = songIdOf(row);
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
          index: indexes.get(songId),
          row,
        };
        const shown = matchesFilter(item.hearts, state.filter) ? "" : "none";
        if (row.style.display !== shown) {
          row.style.display = shown;
        }
        if (!groups.has(parent)) {
          groups.set(parent, []);
        }
        groups.get(parent).push(item);
      }
      for (const [parent, items] of groups) {
        const members = new Set(items.map((item) => item.row));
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

    function refreshAll() {
      sync();
      syncListElements();
      applyListView();
    }

    // Another tab changed the library or the category, or cleared the storage (key null): read them again.
    function onStorage(event) {
      if (store === null) {
        return;
      }
      if (event.key !== STORAGE_KEY && event.key !== CATEGORY_KEY && event.key !== null) {
        return;
      }
      const reloaded = load(store);
      state.library = reloaded.library;
      state.ok = reloaded.ok;
      state.category = readCategory(store, state.library);
      state.drawnId = undefined;
      refreshAll();
    }

    window.addEventListener("storage", onStorage);
    const observer = new MutationObserver(refreshAll);
    observer.observe(document.body, { subtree: true, childList: true });
    refreshAll();
  }

  if (typeof document !== "undefined") {
    if (document.body) {
      startPage();
    } else {
      document.addEventListener("DOMContentLoaded", startPage, { once: true });
    }
  }
})();
