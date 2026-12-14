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
import { clearMessage } from "../src/library.ts";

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

    // The observer runs after a microtask, so the bar's removal is read after one turn.
    bar.remove();
    document.body.append(document.createElement("div"));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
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

    window.prompt = () => "Chill";
    (document.querySelector('button[aria-label="Rename Calm"]') as HTMLButtonElement).click();
    await settle();
    assert.deepEqual(readIcons(), { Chill: "bolt" });

    window.confirm = () => true;
    (document.querySelector('button[aria-label="Delete Chill"]') as HTMLButtonElement).click();
    await settle();
    assert.deepEqual(readIcons(), {});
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
