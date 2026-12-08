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
  const CATEGORY = "overall";
  const BAR_TAG = "ytmusic-player-bar";
  const CONTROL_ID = "fivehearts-hearts";
  const FILLED = "♥";
  const EMPTY = "♡";

  function emptyLibrary() {
    return { version: 1, categories: [], ratings: {} };
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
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
    if (parsed.categories !== undefined && !Array.isArray(parsed.categories)) {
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

  if (typeof module !== "undefined") { module.exports = { load, save, setHearts, getHearts, nextHearts, currentSongId }; }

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
    const state = { library: loaded.library, ok: loaded.ok, drawnId: undefined };

    function draw(control, songId) {
      const hearts = songId ? getHearts(state.library, songId, CATEGORY) : 0;
      const buttons = control.querySelectorAll("button");
      for (const button of buttons) {
        const level = Number(button.dataset.hearts);
        button.textContent = level <= hearts ? FILLED : EMPTY;
        button.disabled = !songId;
      }
    }

    function onClick(event) {
      const button = event.currentTarget;
      const songId = readSongId();
      if (!songId) {
        return;
      }
      const current = getHearts(state.library, songId, CATEGORY);
      const next = nextHearts(current, Number(button.dataset.hearts));
      state.library = setHearts(state.library, songId, CATEGORY, next);
      try {
        save(store, state.library, state.ok);
      } catch (error) {
        // Storage was blocked or full; the in-memory rating still shows.
      }
      state.drawnId = songId;
      draw(button.parentNode, songId);
    }

    function ensureControl(bar) {
      const existing = bar.querySelector("#" + CONTROL_ID);
      if (existing) {
        return { control: existing, created: false };
      }
      const control = document.createElement("div");
      control.id = CONTROL_ID;
      // The player bar handles clicks itself and would navigate away from the song.
      control.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      for (let level = 1; level <= 5; level += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.hearts = String(level);
        button.setAttribute("aria-label", "Rate " + level + " of 5 hearts");
        button.addEventListener("click", onClick);
        control.appendChild(button);
      }
      bar.appendChild(control);
      return { control, created: true };
    }

    function sync() {
      const bar = document.querySelector(BAR_TAG);
      if (!bar) {
        return;
      }
      const { control, created } = ensureControl(bar);
      const songId = readSongId();
      if (!created && songId === state.drawnId) {
        return;
      }
      state.drawnId = songId;
      draw(control, songId);
    }

    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, childList: true });
    sync();
  }

  if (typeof document !== "undefined") {
    if (document.body) {
      startPage();
    } else {
      document.addEventListener("DOMContentLoaded", startPage, { once: true });
    }
  }
})();
