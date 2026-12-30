import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { build } from "../build.ts";
import { ICONS_KEY } from "../src/icons.ts";
import { COLUMNS_KEY } from "../src/table-columns.ts";
import { RATING_CLASS } from "../src/hearts-control.ts";
import { SETTINGS_KEY } from "../src/settings.ts";
import { CLOSE_EVENT } from "../src/sync-protocol.ts";
import { clearMessage, emptyLibrary, setHearts } from "../src/library.ts";
import { SYNC_STATE_KEY } from "../src/sync-engine.ts";
import { makePayload } from "../src/sync-rules.ts";
import type { Reply, Request } from "../src/sync-protocol.ts";
import { DETAILS_KEY } from "../src/details.ts";
import { MISS_WINDOW_MS } from "../src/detail-misses.ts";
import { queueData } from "./fixtures.ts";

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-page-"));

before(async () => {
  await build(outDir);
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

const LIBRARY_KEY = "fivehearts.library.v1";
// Song rows get rating groups only off the home page, so the row tests load a playlist.
const PLAYLIST_URL = "https://music.youtube.com/playlist?list=PL1";
const SPARKLE_ROW =
  '<ytmusic-responsive-list-item-renderer><div class="title-column">' +
  '<yt-formatted-string><a href="watch?v=abc123">Sparkle</a></yt-formatted-string></div>' +
  "</ytmusic-responsive-list-item-renderer>";

test("the built script adds five hearts to a song row and stores a click", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar>' +
      '<ytmusic-responsive-list-item-renderer><a href="watch?v=abc123">Song</a>' +
      "</ytmusic-responsive-list-item-renderer></body></html>",
    { url: PLAYLIST_URL, runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const { document } = dom.window;

    const row = document.querySelector<HTMLElement>("ytmusic-responsive-list-item-renderer");
    assert.ok(row);
    assert.equal(row.querySelectorAll("button[data-hearts]").length, 5);

    assert.ok(document.querySelector("#fivehearts-hearts"));

    const fourth = row.querySelector<HTMLButtonElement>('button[data-hearts="4"]');
    assert.ok(fourth);
    fourth.click();

    const stored = dom.window.localStorage.getItem(LIBRARY_KEY);
    assert.ok(stored !== null);
    const library = JSON.parse(stored) as { ratings: unknown; loved: { abc123: { overall: number } } };
    assert.deepEqual(library.ratings, { abc123: { overall: 4 } });
    const first = library.loved.abc123.overall;
    assert.ok(Math.abs(first - Date.now() / 1000) < 60);

    // A change of hearts keeps the first date and sets the change date to now.
    const kept = { ...library, loved: { abc123: { overall: 100 } } };
    dom.window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(kept));
    dom.window.dispatchEvent(new dom.window.StorageEvent("storage", { key: LIBRARY_KEY }));
    row.querySelector<HTMLButtonElement>('button[data-hearts="2"]')?.click();
    const after = JSON.parse(dom.window.localStorage.getItem(LIBRARY_KEY) ?? "null") as {
      ratings: unknown;
      loved: unknown;
      changed: { abc123: { overall: number } };
    };
    assert.deepEqual(after.ratings, { abc123: { overall: 2 } });
    assert.deepEqual(after.loved, kept.loved);
    assert.ok(Math.abs(after.changed.abc123.overall - Date.now() / 1000) < 60);
  } finally {
    dom.window.close();
  }
});

test("the group sits 16 px above the window's bottom, or above the player bar when the bar shows", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { document } = dom.window;
    const bar = document.querySelector("ytmusic-player-bar") as HTMLElement;
    Object.defineProperty(bar, "offsetHeight", { value: 72 });
    dom.window.eval(bundle);
    const group = document.getElementById("fivehearts-hearts") as HTMLElement;
    assert.equal(group.style.getPropertyValue("--fh-bottom"), "88px");
    assert.equal(group.querySelectorAll("button[data-hearts]").length, 0);

    // The observer runs after a microtask and its flush on the next turn, so the bar's removal is read after a few turns.
    bar.remove();
    document.body.append(document.createElement("div"));
    await wait(50);
    assert.equal(group.style.getPropertyValue("--fh-bottom"), "16px");
  } finally {
    dom.window.close();
  }
});

test("a song row's heart buttons carry the title the row prints", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-responsive-list-item-renderer><div class="title-column">' +
      '<yt-formatted-string><a href="watch?v=abc123">Sparkle</a></yt-formatted-string></div>' +
      "</ytmusic-responsive-list-item-renderer></body></html>",
    { url: PLAYLIST_URL, runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const fourth = dom.window.document.querySelector('ytmusic-responsive-list-item-renderer button[data-hearts="4"]');
    assert.equal(fourth?.getAttribute("aria-label"), "Rate 4 of 5 hearts: Sparkle");
  } finally {
    dom.window.close();
  }
});

test("clearing a song's hearts asks first: cancel keeps the hearts and both dates, confirm clears them", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const stored = {
    version: 1,
    categories: [],
    ratings: { abc123: { overall: 4 } },
    loved: { abc123: { overall: 1700000000 } },
    changed: { abc123: { overall: 1700000100 } },
  };
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, {
    url: PLAYLIST_URL,
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(stored));
    const asked: string[] = [];
    let answer = false;
    window.confirm = (message?: string) => {
      asked.push(message ?? "");
      return answer;
    };
    window.eval(bundle);
    const fourth = window.document.querySelector<HTMLButtonElement>('button[data-hearts="4"]');
    assert.ok(fourth);

    fourth.click();
    assert.deepEqual(asked, [clearMessage("Sparkle", "overall")]);
    assert.deepEqual(JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null"), stored);

    answer = true;
    fourth.click();
    assert.equal(asked.length, 2);
    const cleared = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null") as Record<string, unknown>;
    assert.deepEqual(cleared.ratings, {});
    assert.equal(Object.hasOwn(cleared, "loved"), false);
    assert.equal(Object.hasOwn(cleared, "changed"), false);
  } finally {
    dom.window.close();
  }
});

test("a change of level sets the change date in seconds, and a first set sets the first date", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, {
    url: PLAYLIST_URL,
    runScripts: "outside-only",
  });
  try {
    dom.window.eval(bundle);
    dom.window.document.querySelector<HTMLButtonElement>('button[data-hearts="3"]')?.click();
    const library = JSON.parse(dom.window.localStorage.getItem(LIBRARY_KEY) ?? "null") as {
      loved: { abc123: { overall: number } };
      changed: { abc123: { overall: number } };
    };
    assert.ok(Math.abs(library.changed.abc123.overall - Date.now() / 1000) < 60);
    assert.ok(Math.abs(library.loved.abc123.overall - Date.now() / 1000) < 60);
  } finally {
    dom.window.close();
  }
});

test("the player bar gets five hearts after the dislike button, filled to the playing song's hearts", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-player-bar><div class="title">Sparkle</div>' +
      "<ytmusic-like-button-renderer></ytmusic-like-button-renderer>" +
      "<ytmusic-dislike-button-renderer></ytmusic-dislike-button-renderer></ytmusic-player-bar></body></html>",
    { url: "https://music.youtube.com/watch?v=abc123", runScripts: "outside-only" },
  );
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version: 1, categories: [], ratings: { abc123: { overall: 3 } } }));
    window.eval(bundle);
    const { document } = window;
    const dislike = document.querySelector("ytmusic-dislike-button-renderer") as Element;
    const control = dislike.nextElementSibling as HTMLElement;
    assert.ok(control.classList.contains("fh-player-hearts"));
    assert.equal(document.querySelectorAll("#fivehearts-hearts [data-hearts]").length, 0);
    const buttons = Array.from(control.querySelectorAll<HTMLButtonElement>("button"));
    assert.equal(buttons.length, 5);
    assert.deepEqual(
      buttons.map((button) => button.dataset.icon),
      ["heart-solid", "heart-solid", "heart-solid", "heart-outline", "heart-outline"],
    );
    assert.ok(buttons.every((button) => !button.disabled));

    buttons[4]?.click();
    const library = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null") as { ratings: unknown };
    assert.deepEqual(library.ratings, { abc123: { overall: 5 } });
  } finally {
    dom.window.close();
  }
});

test("the player bar's hearts are disabled when no song is playing", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-player-bar><ytmusic-like-button-renderer></ytmusic-like-button-renderer>' +
      "<ytmusic-dislike-button-renderer></ytmusic-dislike-button-renderer></ytmusic-player-bar></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const control = dom.window.document.querySelector(".fh-player-hearts") as HTMLElement;
    const buttons = Array.from(control.querySelectorAll<HTMLButtonElement>("button"));
    assert.equal(buttons.length, 5);
    assert.ok(buttons.every((button) => button.disabled));
  } finally {
    dom.window.close();
  }
});

test("a row's control and the player bar's hearts use the shared UI class and one row stylesheet", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, {
    url: PLAYLIST_URL,
    runScripts: "outside-only",
  });
  try {
    dom.window.eval(bundle);
    const { document } = dom.window;
    const control = document.querySelector("ytmusic-responsive-list-item-renderer .fivehearts-row") as HTMLElement;
    assert.ok(control.classList.contains("fh-ui"));
    const styles = document.querySelectorAll("#fivehearts-row-style");
    assert.equal(styles.length, 1);
    assert.match(styles[0]?.textContent ?? "", /\.fh-player-hearts/);
  } finally {
    dom.window.close();
  }
});

test("the menu sets, renames and deletes a category icon, and the icons are kept under their own key", async () => {
  // The menu draws after a turn of the event loop, so each click is followed by one.
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version: 1, categories: ["Calm"], ratings: {} }));
    window.eval(bundle);
    const { document } = window;
    const readIcons = () => JSON.parse(window.localStorage.getItem(ICONS_KEY) ?? "null") as unknown;

    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    const calmRow = Array.from(document.querySelectorAll(".fivehearts-row")).find((row) =>
      row.querySelector('[aria-label="Rename Calm"]'),
    );
    (calmRow?.querySelector(".fivehearts-icon-toggle") as HTMLButtonElement).click();
    await settle();
    (document.querySelector('button[aria-label="Use the bolt icon"]') as HTMLButtonElement).click();
    await settle();
    assert.deepEqual(readIcons(), { Calm: "bolt" });
    const library = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null") as Record<string, unknown>;
    assert.equal(Object.hasOwn(library, "icons"), false);

    const readWidths = () => JSON.parse(window.localStorage.getItem("fivehearts.columnwidths.v1") ?? "null") as unknown;
    window.localStorage.setItem("fivehearts.columnwidths.v1", JSON.stringify({ "category:Calm": 90 }));
    window.prompt = () => "Chill";
    (document.querySelector('button[aria-label="Rename Calm"]') as HTMLButtonElement).click();
    await settle();
    assert.deepEqual(readIcons(), { Chill: "bolt" });
    assert.deepEqual(readWidths(), { "category:Chill": 90 }, "the renamed category keeps its column width");

    window.confirm = () => true;
    (document.querySelector('button[aria-label="Delete Chill"]') as HTMLButtonElement).click();
    await settle();
    assert.deepEqual(readIcons(), {});
    assert.deepEqual(readWidths(), {});
  } finally {
    dom.window.close();
  }
});

test("Reset everything deletes the icons and the column choice, names them in the confirm text, and the page shows the defaults with no reload", async () => {
  // The menu and the table draw after a turn of the event loop, so each click is followed by one.
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version: 1, categories: ["Calm"], ratings: {} }));
    window.localStorage.setItem(COLUMNS_KEY, JSON.stringify(["artist"]));
    window.eval(bundle);
    const { document } = window;
    const readIcons = () => window.localStorage.getItem(ICONS_KEY);
    const openMenu = async () => {
      const panel = document.querySelector(".fivehearts-menu");
      if (panel === null || panel.hasAttribute("hidden")) {
        (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
        await settle();
      }
    };
    const calmToggle = () => {
      const row = Array.from(document.querySelectorAll(".fivehearts-row")).find((item) =>
        item.querySelector('[aria-label="Rename Calm"]'),
      );
      return row?.querySelector(".fivehearts-icon-toggle") as HTMLButtonElement;
    };
    const headers = () =>
      Array.from(document.querySelectorAll("#fivehearts-table th")).map((th) => (th.textContent ?? "").trim());

    // The default heart is what the toggle shows before any icon is set.
    await openMenu();
    const defaultToggle = calmToggle().innerHTML;
    calmToggle().click();
    await settle();
    (document.querySelector('button[aria-label="Use the bolt icon"]') as HTMLButtonElement).click();
    await settle();
    assert.equal(readIcons(), JSON.stringify({ Calm: "bolt" }));

    // The table hides Artist while the column choice is stored.
    await openMenu();
    (document.querySelector(".fivehearts-show-songs") as HTMLButtonElement).click();
    await settle();
    assert.equal(headers().includes("Artist"), false);
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
    await settle();

    await openMenu();
    (document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();
    let asked = "";
    window.prompt = (message?: string) => {
      asked = message ?? "";
      return "delete everything";
    };
    (document.querySelector(".fivehearts-reset:not(.fivehearts-reset-plays)") as HTMLButtonElement).click();
    await settle();

    assert.match(
      asked,
      /This deletes every rating, category, song detail, date, category icon and column choice on this device\. It cannot be undone\./,
    );
    assert.equal(readIcons(), null);
    assert.equal(window.localStorage.getItem(COLUMNS_KEY), null);

    // The reset deleted the categories too. Close and reopen the menu to reach its main view, then create Calm again.
    await openMenu();
    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    await openMenu();
    window.prompt = () => "Calm";
    (document.querySelector(".fivehearts-create") as HTMLButtonElement).click();
    await settle();
    // The page forgot the old bolt icon at once, so the new Calm shows the default heart.
    assert.equal(calmToggle().innerHTML, defaultToggle);

    (document.querySelector(".fivehearts-show-songs") as HTMLButtonElement).click();
    await settle();
    assert.equal(headers().includes("Artist"), true);
  } finally {
    dom.window.close();
  }
});

test("the home page gives no song row a rating group, and removes the ones already there", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-responsive-list-item-renderer><div class="title-column">' +
      '<yt-formatted-string><a href="watch?v=abc123">Sparkle</a></yt-formatted-string></div>' +
      '<div class="fivehearts-row"></div></ytmusic-responsive-list-item-renderer></body></html>',
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const { document } = dom.window;
    assert.equal(document.querySelectorAll("ytmusic-responsive-list-item-renderer .fivehearts-row").length, 0);
    assert.equal(document.querySelectorAll("button[data-hearts]").length, 0);
  } finally {
    dom.window.close();
  }
});

test("a row with fixed columns gets its rating group before the first of them, not after the checkbox column", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-responsive-list-item-renderer><div class="title-column">' +
      '<yt-formatted-string><a href="watch?v=abc123">Sparkle</a></yt-formatted-string></div>' +
      '<div class="fixed-columns"><div class="fixed-column">3:20</div>' +
      '<yt-checkbox-renderer class="fixed-column">box</yt-checkbox-renderer></div>' +
      "</ytmusic-responsive-list-item-renderer></body></html>",
    { url: PLAYLIST_URL, runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const { document } = dom.window;
    const group = document.querySelector(".fixed-columns > .fivehearts-row");
    assert.ok(group, "the rating group is a child of the fixed columns");
    assert.equal(group.nextElementSibling?.textContent, "3:20");
    assert.equal(document.querySelectorAll("ytmusic-responsive-list-item-renderer > .fivehearts-row").length, 0);
  } finally {
    dom.window.close();
  }
});

test("a rating group added before the row's columns were rendered moves in front of them", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-responsive-list-item-renderer><div class="title-column">' +
      '<yt-formatted-string><a href="watch?v=abc123">Sparkle</a></yt-formatted-string></div>' +
      '<div class="fixed-columns"></div></ytmusic-responsive-list-item-renderer></body></html>',
    { url: PLAYLIST_URL, runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const { document } = dom.window;
    const columns = document.querySelector(".fixed-columns");
    assert.ok(columns);
    columns.innerHTML = '<div class="fixed-column">3:20</div><yt-checkbox-renderer class="fixed-column">box</yt-checkbox-renderer>';
    // The observer's flush runs on a later turn than the change, so the test waits a few turns.
    await wait(50);
    const group = document.querySelector(".fixed-columns > .fivehearts-row");
    assert.ok(group, "the rating group moved into the fixed columns");
    assert.equal(group.nextElementSibling?.textContent, "3:20");
    assert.equal(document.querySelectorAll("ytmusic-responsive-list-item-renderer .fivehearts-row").length, 1);
  } finally {
    dom.window.close();
  }
});

test("the home page keeps the player queue's rating groups, since only song rows lose theirs", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-player-queue-item></ytmusic-player-queue-item></body></html>',
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const queueItem = dom.window.document.querySelector("ytmusic-player-queue-item") as HTMLElement & { data?: unknown };
    queueItem.data = { videoId: "qqqqqqqqqqq", title: "Queued" };
    dom.window.eval(bundle);
    const { document } = dom.window;
    assert.equal(document.querySelectorAll("ytmusic-player-queue-item > .fivehearts-row.fh-rating").length, 1);
  } finally {
    dom.window.close();
  }
});

test("every song row's rating group carries the fh-rating class as well as fivehearts-row", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, {
    url: PLAYLIST_URL,
    runScripts: "outside-only",
  });
  try {
    dom.window.eval(bundle);
    const control = dom.window.document.querySelector("ytmusic-responsive-list-item-renderer .fivehearts-row");
    assert.ok(control?.classList.contains("fivehearts-row"));
    assert.ok(control?.classList.contains(RATING_CLASS));
  } finally {
    dom.window.close();
  }
});

test("--fh-bar is the player bar's height in pixels, is set again on resize, and is 0px with no bar", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    const bar = window.document.querySelector("ytmusic-player-bar") as HTMLElement;
    let height = 72;
    Object.defineProperty(bar, "offsetHeight", { get: () => height });
    window.eval(bundle);
    const root = window.document.documentElement;
    assert.equal(root.style.getPropertyValue("--fh-bar"), "72px");

    height = 80;
    window.dispatchEvent(new window.Event("resize"));
    assert.equal(root.style.getPropertyValue("--fh-bar"), "80px");

    bar.remove();
    window.dispatchEvent(new window.Event("resize"));
    assert.equal(root.style.getPropertyValue("--fh-bar"), "0px");
  } finally {
    dom.window.close();
  }
});

test("with askBeforeClear off, clearing a song's hearts clears at once and does not ask", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const stored = {
    version: 1,
    categories: [],
    ratings: { abc123: { overall: 4 } },
    loved: { abc123: { overall: 1700000000 } },
    changed: { abc123: { overall: 1700000100 } },
  };
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, {
    url: PLAYLIST_URL,
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(stored));
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ askBeforeClear: false }));
    let asked = 0;
    window.confirm = () => {
      asked += 1;
      return false;
    };
    window.eval(bundle);
    window.document.querySelector<HTMLButtonElement>('button[data-hearts="4"]')?.click();
    assert.equal(asked, 0);
    const cleared = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null") as Record<string, unknown>;
    assert.deepEqual(cleared.ratings, {});
  } finally {
    dom.window.close();
  }
});

test("Settings has the ask-before-clearing checkbox, checked from the setting, and a change saves it", async () => {
  // The menu draws after a turn of the event loop, so each click is followed by one.
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.eval(bundle);
    const { document } = window;
    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    (document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();

    const box = document.querySelector<HTMLInputElement>("input.fivehearts-ask-clear");
    assert.ok(box);
    assert.equal(box.checked, true);
    assert.ok(box.closest("label"));

    box.click();
    await settle();
    assert.deepEqual(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "null"), { askBeforeClear: false });
    assert.equal(document.querySelector<HTMLInputElement>("input.fivehearts-ask-clear")?.checked, false);
  } finally {
    dom.window.close();
  }
});

test("Reset everything brings the ask-before-clearing setting back to on", async () => {
  // The menu draws after a turn of the event loop, so each click is followed by one.
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify({ version: 1, categories: [], ratings: {} }));
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ askBeforeClear: false }));
    window.eval(bundle);
    const { document } = window;
    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    (document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();
    assert.equal(document.querySelector<HTMLInputElement>("input.fivehearts-ask-clear")?.checked, false);

    window.prompt = () => "delete everything";
    (document.querySelector(".fivehearts-reset:not(.fivehearts-reset-plays)") as HTMLButtonElement).click();
    await settle();
    assert.equal(window.localStorage.getItem(SETTINGS_KEY), null);
    assert.equal(document.querySelector<HTMLInputElement>("input.fivehearts-ask-clear")?.checked, true);
  } finally {
    dom.window.close();
  }
});

test("with no extension answering the bridge, the page starts, the menu renders and the sync line says syncing", async () => {
  // The menu draws after a turn of the event loop, so the click is followed by one.
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { window } = dom;
    assert.doesNotThrow(() => window.eval(bundle));
    const { document } = window;
    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    (document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();
    assert.equal(document.querySelector(".fivehearts-sync-status")?.textContent, "Syncing...");
  } finally {
    dom.window.close();
  }
});

// A window with a fake relay: every request the page posts is recorded and answered by `respond` on the next turn.
function withFakeRelay(window: JSDOM["window"], respond: (request: Request) => Reply): Request[] {
  const requests: Request[] = [];
  const target = window as unknown as { postMessage: (message: unknown, origin: string) => void };
  target.postMessage = (message: unknown) => {
    const { source, id, request } = message as { source: string; id: string; request: Request };
    if (source !== "fivehearts-page") {
      return;
    }
    requests.push(request);
    const reply = respond(request);
    setTimeout(() => {
      const event = new window.MessageEvent("message", { data: { source: "fivehearts-relay", id, reply } });
      Object.defineProperty(event, "source", { value: window });
      window.dispatchEvent(event);
    }, 0);
  };
  return requests;
}

function cloudAt(version: number, data: string | null): (request: Request) => Reply {
  return (request) => {
    switch (request.type) {
      case "status":
        return { ok: true, configured: true, device: "Test PC" };
      case "version":
        return { ok: true, version };
      case "read":
        return { ok: true, version, data, time: null, by: null };
      case "write":
        return { ok: true, written: true };
    }
  };
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

test("Replace cloud copy asks first: a declined confirmation sends no write", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM("<!doctype html><html><body>" + SPARKLE_ROW + "</body></html>", { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    const requests = withFakeRelay(window, cloudAt(5, "not a payload"));
    const asked: string[] = [];
    window.confirm = (message?: string) => {
      asked.push(message ?? "");
      return false;
    };
    window.eval(bundle);
    await wait(150);
    assert.deepEqual(requests.map((request) => request.type), ["status", "version", "read"]);

    const { document } = window;
    (document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await wait(50);
    (document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await wait(50);
    assert.equal(document.querySelector(".fivehearts-sync-status")?.textContent, "Cloud copy is unreadable");
    const replace = document.querySelector<HTMLButtonElement>("button.fivehearts-sync-replace");
    assert.ok(replace);
    replace.click();
    await wait(150);

    assert.deepEqual(asked, ["Replace the cloud copy with this device's ratings and settings (0 songs)? The unreadable copy is lost, and your other devices will sync to the new one."]);
    assert.deepEqual(requests.map((request) => request.type), ["status", "version", "read"]);
  } finally {
    dom.window.close();
  }
});

test("one heart makes no request until the tab is hidden, then one push; the interval, focus and storage events send none", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    const requests = withFakeRelay(window, cloudAt(0, null));
    window.eval(bundle);
    await wait(150);
    assert.deepEqual(requests.map((request) => request.type), ["status", "version"]);

    // Three one-second ticks of the plays interval, five focus events and a storage event of another key.
    await wait(1100);
    for (let count = 0; count < 5; count += 1) {
      window.dispatchEvent(new window.Event("focus"));
    }
    window.dispatchEvent(new window.StorageEvent("storage", { key: "fivehearts.plays.v1" }));
    window.document.body.appendChild(window.document.createElement("div"));
    await wait(150);
    assert.equal(requests.length, 2);

    const heart = window.document.querySelector<HTMLButtonElement>('button[data-hearts="3"]');
    assert.ok(heart);
    heart.click();
    heart.click();
    await wait(150);
    assert.equal(requests.length, 2, "the change waits for the push delay");

    window.document.dispatchEvent(new window.Event("visibilitychange"));
    await wait(150);
    assert.deepEqual(requests.map((request) => request.type), ["status", "version", "status", "version", "write"]);
    const write = requests[4];
    assert.ok(write !== undefined && write.type === "write");
    assert.equal(write.expected, 0);

    window.dispatchEvent(new window.Event("pagehide"));
    await wait(150);
    assert.equal(requests.length, 5);
    assert.deepEqual(JSON.parse(window.localStorage.getItem(SYNC_STATE_KEY) ?? "null"), { base: 1, dirty: false, edit: 1 });
  } finally {
    dom.window.close();
  }
});

test("pagehide sends a pending change as a close event at once, through the bridge, and keeps the device dirty", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    const requests = withFakeRelay(window, cloudAt(0, null));
    window.eval(bundle);
    await wait(150);
    const closes: unknown[] = [];
    window.addEventListener(CLOSE_EVENT, (event) => closes.push((event as CustomEvent<unknown>).detail));
    const heart = window.document.querySelector<HTMLButtonElement>('button[data-hearts="3"]');
    assert.ok(heart);
    heart.click();
    heart.click();
    await wait(150);

    window.dispatchEvent(new window.Event("pagehide"));
    assert.equal(closes.length, 1);
    const sent = JSON.parse(String(closes[0])) as { type: string; expected: number };
    assert.equal(sent.type, "write");
    assert.equal(sent.expected, 0);
    await wait(150);
    assert.equal(requests.some((request) => request.type === "write"), false);
    assert.equal((JSON.parse(window.localStorage.getItem(SYNC_STATE_KEY) ?? "null") as { dirty: boolean }).dirty, true);
  } finally {
    dom.window.close();
  }
});

test("a page restored from the back/forward cache syncs at once, and a first show does not sync again", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    const requests = withFakeRelay(window, cloudAt(0, null));
    window.eval(bundle);
    await wait(150);
    const versions = () => requests.filter((request) => request.type === "version").length;
    const started = versions();

    window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: false }));
    await wait(150);
    assert.equal(versions(), started);

    window.dispatchEvent(new window.PageTransitionEvent("pageshow", { persisted: true }));
    await wait(150);
    assert.equal(versions(), started + 1);
  } finally {
    dom.window.close();
  }
});

test("a fresh device with an empty library pulls the cloud copy, and pushes nothing afterwards", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    const { window } = dom;
    const cloudLibrary = setHearts(emptyLibrary(), "abcdefghijk", "overall", 4, 100);
    const requests = withFakeRelay(window, cloudAt(3, makePayload({ library: cloudLibrary, settings: { askBeforeClear: false } })));
    window.eval(bundle);
    await wait(150);
    

    const stored = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? "null") as { ratings: unknown };
    assert.deepEqual(stored.ratings, { abcdefghijk: { overall: 4 } });
    assert.deepEqual(JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "null"), { askBeforeClear: false });
    assert.deepEqual(JSON.parse(window.localStorage.getItem(SYNC_STATE_KEY) ?? "null"), { base: 3, dirty: false, edit: 0 });

    window.dispatchEvent(new window.Event("pagehide"));
    await wait(150);
    assert.equal(requests.some((request) => request.type === "write"), false);
  } finally {
    dom.window.close();
  }
});

test("a library of another tab and a settings change of another tab are read without marking the device dirty", async () => {
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.localStorage.setItem(SYNC_STATE_KEY, JSON.stringify({ base: 1, dirty: false }));
    const requests = withFakeRelay(window, cloudAt(1, null));
    window.eval(bundle);
    await wait(150);

    const remote = setHearts(emptyLibrary(), "abc123", "overall", 5, 100);
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(remote));
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ askBeforeClear: false }));
    window.dispatchEvent(new window.StorageEvent("storage", { key: LIBRARY_KEY }));
    window.dispatchEvent(new window.StorageEvent("storage", { key: SETTINGS_KEY }));
    window.dispatchEvent(new window.Event("pagehide"));
    await wait(150);

    assert.deepEqual(JSON.parse(window.localStorage.getItem(SYNC_STATE_KEY) ?? "null"), { base: 1, dirty: false });
    assert.equal(requests.some((request) => request.type === "write"), false);
    (window.document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    (window.document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();
    assert.equal(window.document.querySelector<HTMLInputElement>("input.fivehearts-ask-clear")?.checked, false);
  } finally {
    dom.window.close();
  }
});

test("a library that could not be read sends no request and writes no sync state", async () => {
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.localStorage.setItem(LIBRARY_KEY, "{broken");
    const requests = withFakeRelay(window, cloudAt(5, null));
    window.eval(bundle);
    window.dispatchEvent(new window.Event("focus"));
    window.dispatchEvent(new window.Event("pagehide"));
    await wait(150);

    assert.deepEqual(requests, []);
    assert.equal(window.localStorage.getItem(SYNC_STATE_KEY), null);
    assert.equal(window.localStorage.getItem(LIBRARY_KEY), "{broken");
    (window.document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
    await settle();
    (window.document.querySelector(".fivehearts-to-settings") as HTMLButtonElement).click();
    await settle();
    assert.equal(window.document.querySelector(".fivehearts-sync-status")?.textContent, "Sync stopped: the saved ratings could not be read");
  } finally {
    dom.window.close();
  }
});

test("when storage refuses the cloud copy, the device is not recorded as synced", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    const { window } = dom;
    const cloudLibrary = setHearts(emptyLibrary(), "abcdefghijk", "overall", 4, 100);
    const requests = withFakeRelay(window, cloudAt(3, makePayload({ library: cloudLibrary, settings: { askBeforeClear: true } })));
    const original = window.Storage.prototype.setItem;
    window.Storage.prototype.setItem = function (key: string, value: string) {
      if (key === LIBRARY_KEY) {
        throw new Error("quota");
      }
      original.call(this, key, value);
    };
    window.eval(bundle);
    await wait(150);

    assert.equal(requests.some((request) => request.type === "read"), true);
    assert.equal(window.localStorage.getItem(SYNC_STATE_KEY), null);
    assert.equal(requests.some((request) => request.type === "write"), false);
  } finally {
    dom.window.close();
  }
});

// Gives the page a fake app queue. The ids in `gone` get no song back; `other` maps an asked id to the version the app answers with.
// Every request's video ids are recorded in `calls`.
function fakeQueue(window: JSDOM["window"], calls: string[][], gone: string[] = [], other: Record<string, string> = {}): void {
  const { document } = window;
  const app = document.createElement("ytmusic-app") as HTMLElement & { networkManager: unknown };
  app.networkManager = {
    fetch: async (_path: string, body: { videoIds: string[] }) => {
      // A copy, so the array is this test's own: the page's arrays come from another realm.
      calls.push([...body.videoIds]);
      return {
        queueDatas: body.videoIds.map((id) => ({
          content: gone.includes(id)
            ? null
            : { playlistPanelVideoRenderer: queueData(other[id] ?? id, `Title ${id}`, "Artist", "Album", "1:00") },
        })),
      };
    },
  };
  document.body.append(app);
  const queue = document.createElement("div") as unknown as HTMLElement & { dispatch: unknown; queue: unknown };
  queue.id = "queue";
  queue.dispatch = () => undefined;
  queue.queue = { store: { store: { getState: () => ({ queue: { items: [], selectedItemIndex: -1, automixItems: [], nextQueueItemId: 1 } }) } } };
  document.body.append(queue);
}

// Opens the song table from the menu and lets its details answer arrive.
async function openSongs(window: JSDOM["window"]): Promise<void> {
  const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
  (window.document.querySelector(".fivehearts-logo") as HTMLButtonElement).click();
  await settle();
  (window.document.querySelector(".fivehearts-show-songs") as HTMLButtonElement).click();
  await wait(20);
}

// Shuts the song table with Escape.
function closeSongs(window: JSDOM["window"]): void {
  window.document.getElementById("fivehearts-table")?.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
}

test("a song answered with another version is saved under the asked id too, so a later page asks nothing", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const url = "https://music.youtube.com/";
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url, runScripts: "outside-only" });
  const calls: string[][] = [];
  try {
    dom.window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(setHearts(emptyLibrary(), "ask", "overall", 3)));
    dom.window.eval(bundle);
    fakeQueue(dom.window, calls, [], { ask: "other" });
    await openSongs(dom.window);
    assert.deepEqual(calls, [["ask"]]);
    const details = JSON.parse(dom.window.localStorage.getItem(DETAILS_KEY) ?? "null") as Record<string, { title: string }>;
    assert.equal(details.ask?.title, "Title ask");
    assert.equal(details.other?.title, "Title ask");

    const later = new JSDOM('<!doctype html><html><body></body></html>', { url, runScripts: "outside-only" });
    try {
      later.window.localStorage.setItem(LIBRARY_KEY, dom.window.localStorage.getItem(LIBRARY_KEY) ?? "");
      later.window.localStorage.setItem(DETAILS_KEY, dom.window.localStorage.getItem(DETAILS_KEY) ?? "");
      later.window.eval(bundle);
      const laterCalls: string[][] = [];
      fakeQueue(later.window, laterCalls, [], { ask: "other" });
      await openSongs(later.window);
      assert.deepEqual(laterCalls, []);
    } finally {
      later.window.close();
    }
  } finally {
    dom.window.close();
  }
});

test("a song the app cannot load is not asked again within 24 hours, is asked again after, and nothing is noted while offline", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    let clock = 1_000_000_000_000;
    dom.window.Date.now = () => clock;
    dom.window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(setHearts(emptyLibrary(), "gone", "overall", 3)));
    dom.window.eval(bundle);
    const calls: string[][] = [];
    fakeQueue(dom.window, calls, ["gone"]);

    await openSongs(dom.window);
    assert.deepEqual(calls, [["gone"]]);
    closeSongs(dom.window);
    await openSongs(dom.window);
    assert.equal(calls.length, 1);

    clock += MISS_WINDOW_MS;
    closeSongs(dom.window);
    await openSongs(dom.window);
    assert.deepEqual(calls, [["gone"], ["gone"]]);
  } finally {
    dom.window.close();
  }
});

test("a song the app cannot load is not noted while offline, so it is asked again once online", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    dom.window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(setHearts(emptyLibrary(), "gone", "overall", 3)));
    Object.defineProperty(dom.window.navigator, "onLine", { value: false, configurable: true });
    dom.window.eval(bundle);
    const calls: string[][] = [];
    fakeQueue(dom.window, calls, ["gone"]);

    await openSongs(dom.window);
    assert.deepEqual(calls, [["gone"]]);
    closeSongs(dom.window);

    Object.defineProperty(dom.window.navigator, "onLine", { value: true, configurable: true });
    await openSongs(dom.window);
    assert.deepEqual(calls, [["gone"], ["gone"]]);
  } finally {
    dom.window.close();
  }
});

test("Refresh details asks again for a song that is saved, and keeps what another tab saved", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: "https://music.youtube.com/", runScripts: "outside-only" });
  try {
    dom.window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(setHearts(emptyLibrary(), "mine", "overall", 3)));
    dom.window.eval(bundle);
    const calls: string[][] = [];
    fakeQueue(dom.window, calls);
    await openSongs(dom.window);
    const saved = JSON.parse(dom.window.localStorage.getItem(DETAILS_KEY) ?? "{}");
    saved.elsewhere = { title: "From another tab", artist: "", album: "" };
    dom.window.localStorage.setItem(DETAILS_KEY, JSON.stringify(saved));

    const button = Array.from(dom.window.document.querySelectorAll("#fivehearts-table button")).find((el) => el.textContent === "Refresh details");
    (button as HTMLButtonElement).click();
    await wait(20);
    assert.deepEqual(calls, [["mine"], ["mine"]]);
    const after = JSON.parse(dom.window.localStorage.getItem(DETAILS_KEY) ?? "{}");
    assert.equal(after.elsewhere?.title, "From another tab");
  } finally {
    dom.window.close();
  }
});

// Song rows are drawn again only when they change, so a change outside them leaves their drawing alone.
test("a change outside the song rows does not sync a row again", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.eval(bundle);
    const { document } = window;
    // The page's own first draw of the row settles before the count starts.
    await wait(50);

    const row = document.querySelector<HTMLElement>("ytmusic-responsive-list-item-renderer");
    assert.ok(row);
    let lookups = 0;
    const querySelector = row.querySelector.bind(row);
    row.querySelector = ((selector: string) => {
      lookups += 1;
      return querySelector(selector);
    }) as typeof row.querySelector;

    document.body.append(document.createElement("div"));
    await wait(50);
    assert.equal(lookups, 0);
  } finally {
    dom.window.close();
  }
});

test("a row whose link changes to another rated song redraws its hearts", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.localStorage.setItem(
      LIBRARY_KEY,
      JSON.stringify({ version: 1, categories: [], ratings: { abc123: { overall: 4 }, def456: { overall: 2 } }, loved: {}, changed: {} }),
    );
    window.eval(bundle);
    const { document } = window;
    await wait(50);
    const icons = () => Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-hearts]")).map((button) => button.dataset.icon);
    assert.deepEqual(icons(), [
      "heart-solid",
      "heart-solid",
      "heart-solid",
      "heart-solid",
      "heart-outline",
    ]);

    const link = document.querySelector("ytmusic-responsive-list-item-renderer a") as HTMLAnchorElement;
    link.setAttribute("href", "watch?v=def456");
    await wait(50);
    assert.deepEqual(icons(), [
      "heart-solid",
      "heart-solid",
      "heart-outline",
      "heart-outline",
      "heart-outline",
    ]);
  } finally {
    dom.window.close();
  }
});

test("a change of a row's title text updates the heart buttons' names", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.eval(bundle);
    const { document } = window;
    await wait(50);
    const title = document.querySelector("ytmusic-responsive-list-item-renderer yt-formatted-string a")?.firstChild as Text;
    assert.ok(title);
    title.data = "Breeze";
    await wait(50);
    const fourth = document.querySelector('ytmusic-responsive-list-item-renderer button[data-hearts="4"]');
    assert.equal(fourth?.getAttribute("aria-label"), "Rate 4 of 5 hearts: Breeze");
  } finally {
    dom.window.close();
  }
});

test("after a move to the home page, a row loses its rating group on the next change", async () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${SPARKLE_ROW}</body></html>`, { url: PLAYLIST_URL, runScripts: "outside-only" });
  try {
    const { window } = dom;
    window.eval(bundle);
    const { document } = window;
    await wait(50);
    const row = document.querySelector("ytmusic-responsive-list-item-renderer") as HTMLElement;
    assert.ok(row.querySelector(".fivehearts-row"));

    window.history.pushState({}, "", "/");
    document.body.append(document.createElement("div"));
    await wait(50);
    assert.equal(row.querySelectorAll(".fivehearts-row").length, 0);
  } finally {
    dom.window.close();
  }
});
