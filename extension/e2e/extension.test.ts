// Loads the built extension in a real Chromium on a local page that imitates YouTube Music.
// Nothing leaves the machine. Needs `npx playwright install chromium` once.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type BrowserContext, type Page } from "playwright";
import { build } from "../build.ts";
import { EMPTY, FILLED } from "../src/library.ts";
import { queueData } from "../test/fixtures.ts";

const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");
const SONGS = [
  queueData("aaaaaaaaaaa", "Sparkle", "RADWIMPS", "Your Name", "8:54"),
  queueData("bbbbbbbbbbb", "前前前世", "RADWIMPS", "Your Name", "4:46"),
  queueData("ccccccccccc", "เพลงทดสอบ", "A & B", "X", "3:00"),
];
const FIXTURE = `<!doctype html><meta charset="utf-8"><body style="background:#030303;color:#fff">
<ytmusic-app></ytmusic-app><ytmusic-player-bar></ytmusic-player-bar><ytmusic-player-queue id="queue"></ytmusic-player-queue>
${SONGS.map(() => "<ytmusic-player-queue-item></ytmusic-player-queue-item>").join("")}
<div id="movie_player"></div>
<script>const songs=${JSON.stringify(SONGS).replaceAll("<", "\\u003c")};
document.querySelectorAll("ytmusic-player-queue-item").forEach((node, index) => (node.data = songs[index]));
// Stand-ins for the app's own queue.
const entry = (data) => ({ playlistPanelVideoRenderer: data });
const state = { items: [], selectedItemIndex: -1, automixItems: [], nextQueueItemId: 1 };
const app = document.querySelector("ytmusic-app");
app.networkManager = { fetch: async (_path, { videoIds }) => ({ queueDatas: videoIds.map((id) => ({ content: entry(songs.find((song) => song.videoId === id)) })) }) };
app.addEventListener("yt-navigate", (event) => {
  const id = event.detail.endpoint.watchEndpoint.videoId;
  document.getElementById("movie_player").getVideoData = () => ({ video_id: id });
  Object.assign(state, { items: [entry(songs.find((song) => song.videoId === id))], selectedItemIndex: 0, automixItems: [{}] });
});
const queue = document.getElementById("queue");
queue.queue = { store: { store: { getState: () => ({ queue: state }) } } };
queue.dispatch = ({ type, payload }) => {
  if (type === "REMOVE_ITEM") state.items.splice(payload, 1);
  if (type === "ADD_ITEMS") state.items.splice(payload.index, 0, ...payload.items);
  if (type === "SET_INDEX") state.selectedItemIndex = payload;
};
window.queuedIds = () => state.items.map((item) => item.playlistPanelVideoRenderer.videoId);</script>`;

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-e2e-"));
const extension = path.join(temp, "extension");
const errors: string[] = [];
let context: BrowserContext;
let page: Page;

before(async () => {
  await build(extension);
  context = await chromium.launchPersistentContext(path.join(temp, "profile"), {
    // The full Chromium; the headless shell cannot load extensions.
    channel: "chromium",
    viewport: { width: 1280, height: 720 },
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      // Routing does not see the browser's own requests, such as autofill; these stop them.
      "--host-resolver-rules=MAP * ~NOTFOUND",
      "--no-proxy-server",
    ],
  });
  await context.route(/^https?:/, (route) =>
    route.request().url().startsWith("https://music.youtube.com/")
      ? route.fulfill({ contentType: "text/html; charset=utf-8", body: FIXTURE })
      : route.abort(),
  );
  page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("https://music.youtube.com/");
  await page.locator("#fivehearts-hearts").waitFor({ state: "attached" });
});

after(async () => {
  await context?.close();
  fs.rmSync(temp, { recursive: true, force: true });
});

const library = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.library.v1") ?? "null"));

test("a song in the queue can be rated", async () => {
  await page.getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle" }).click();
  assert.deepEqual((await library()).ratings, { aaaaaaaaaaa: { overall: 4 } });
  await page.screenshot({ path: path.join(SHOTS, "hearts.png") });
});

test("the logo button opens the menu, where a category can be created", async () => {
  await page.getByRole("button", { name: "fivehearts menu" }).click();
  page.once("dialog", (dialog) => void dialog.accept("slow"));
  await page.locator(".fivehearts-create").click();
  await page.getByRole("button", { name: "Rename slow" }).waitFor();
  await page.screenshot({ path: path.join(SHOTS, "menu.png") });
});

test("the song table lists the chosen songs, and Play selected plays the checked one", async () => {
  // The test before leaves the menu open. Overall is the category the table opens with, so the song is rated there.
  await page.getByRole("button", { name: "Overall", exact: true }).click();
  await page.getByRole("button", { name: "Rate 2 of 5 hearts: 前前前世" }).click();
  // Rating outside the menu closed it.
  await page.getByRole("button", { name: "fivehearts menu" }).click();
  await page.locator(".fivehearts-show-songs").click();
  const table = page.getByRole("dialog", { name: "Songs" });
  await table.waitFor();
  await page.locator("#fivehearts-table tbody tr", { hasText: "Sparkle" }).waitFor();
  assert.equal(await page.locator("#fivehearts-table tbody tr").count(), 2);
  await page.screenshot({ path: path.join(SHOTS, "songs.png") });
  await page.getByRole("checkbox", { name: "Select Sparkle" }).check();
  await page.getByRole("button", { name: "Play selected (1)" }).click();
  await page.locator(".fivehearts-table-result", { hasText: "Playing 1 songs" }).waitFor();
  assert.deepEqual(await page.evaluate("window.queuedIds()"), ["aaaaaaaaaaa"]);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#fivehearts-table").count(), 0);
});

// The table keeps its sort and filter for this page, so the tests below run in order and each one leaves the table closed.
// Sparkle sorts first by name and last by Overall hearts (4 against 2), so the order checks tell the sorts apart.
const menuLogo = () => page.getByRole("button", { name: "fivehearts menu" });
const songTable = () => page.getByRole("dialog", { name: "Songs" });
const columnHeader = (name: string) => songTable().getByRole("columnheader", { name, exact: true });
const columnButton = (name: string) => songTable().getByRole("button", { name, exact: true });
const tableTitles = () => page.locator("#fivehearts-table tbody tr td:nth-child(2)").allTextContents();

// Opens the table from the menu. The menu may still be open from the test before, so it is opened only when closed.
async function openTable(titles: string[] = ["Sparkle", "前前前世"]): Promise<void> {
  if ((await menuLogo().getAttribute("aria-expanded")) !== "true") {
    await menuLogo().click();
  }
  await page.locator(".fivehearts-show-songs").click();
  await songTable().waitFor();
  // The titles come from the app after the table opens; the rows are in order only once they are there.
  for (const title of titles) {
    await page.locator("#fivehearts-table tbody tr", { hasText: title }).waitFor();
  }
}

// Opens the Settings view, where the sync checkbox sits. The menu is opened only when closed, from the main list.
async function openSettings(): Promise<void> {
  if ((await menuLogo().getAttribute("aria-expanded")) !== "true") {
    await menuLogo().click();
  }
  await page.locator("button.fivehearts-to-settings").click();
  await page.locator("input.fivehearts-sync").waitFor({ state: "attached" });
}

// Opens the Danger view from Settings, where the two resets sit.
async function openDanger(): Promise<void> {
  await openSettings();
  await page.locator("button.fivehearts-to-danger").click();
  await page.locator("button.fivehearts-reset").waitFor({ state: "attached" });
}

async function closeTable(): Promise<void> {
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#fivehearts-table").count(), 0);
}

test("Show songs opens the table on Overall, 1 to 5, sorted by Song ascending", async () => {
  await openTable();
  const category = songTable().getByRole("combobox", { name: "Category" });
  assert.equal(await category.evaluate((node: HTMLSelectElement) => node.selectedOptions[0]?.textContent), "Overall");
  assert.equal(await songTable().getByRole("combobox", { name: "Lowest hearts" }).inputValue(), "1");
  assert.equal(await songTable().getByRole("combobox", { name: "Highest hearts" }).inputValue(), "5");
  assert.equal(await columnHeader("Song").getAttribute("aria-sort"), "ascending");
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "none");
  assert.deepEqual(await tableTitles(), ["Sparkle", "前前前世"]);
  await closeTable();
});

test("a column header sorts the table, and a second click on it reverses the order", async () => {
  await openTable();
  await columnButton("Overall").click();
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "ascending");
  assert.equal(await columnHeader("Song").getAttribute("aria-sort"), "none");
  assert.deepEqual(await tableTitles(), ["前前前世", "Sparkle"]);

  await columnButton("Overall").click();
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "descending");
  assert.deepEqual(await tableTitles(), ["Sparkle", "前前前世"]);

  // Leaves the table sorted by Overall ascending for the play test after this one.
  await columnButton("Overall").click();
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "ascending");
  assert.deepEqual(await tableTitles(), ["前前前世", "Sparkle"]);
  await closeTable();
});

test("Play selected plays the two checked songs in the table's sort order", async () => {
  await openTable();
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "ascending");
  // Checked Sparkle first, but the table lists 前前前世 first, so the queue must follow the table.
  await songTable().getByRole("checkbox", { name: "Select Sparkle" }).check();
  await songTable().getByRole("checkbox", { name: "Select 前前前世" }).check();
  await songTable().getByRole("button", { name: "Play selected (2)" }).click();
  await page.locator(".fivehearts-table-result", { hasText: "Playing 2 songs" }).waitFor();
  assert.deepEqual(await page.evaluate("window.queuedIds()"), ["bbbbbbbbbbb", "aaaaaaaaaaa"]);
  await closeTable();
});

test("Play all matching, shuffled queues every matching song once", async () => {
  await openTable();
  await songTable().getByRole("button", { name: "Play all matching, shuffled (2)" }).click();
  await page.locator(".fivehearts-table-result", { hasText: "Playing 2 songs" }).waitFor();
  // The order is random, so only the set of songs is checked: each matching song once.
  const queued: string[] = await page.evaluate("window.queuedIds()");
  assert.deepEqual([...queued].sort(), ["aaaaaaaaaaa", "bbbbbbbbbbb"]);
  await closeTable();
});

test("changing Highest hearts narrows the table and clears the selection", async () => {
  await openTable();
  await songTable().getByRole("checkbox", { name: "Select 前前前世" }).check();
  await songTable().getByRole("button", { name: "Play selected (1)" }).waitFor();
  // Highest 3 hides Sparkle (4 hearts) and keeps 前前前世 (2 hearts), so the one checked song is cleared.
  await songTable().getByRole("combobox", { name: "Highest hearts" }).selectOption("3");
  await songTable().getByRole("button", { name: "Play selected (0)" }).waitFor();
  assert.equal(await songTable().locator(".fivehearts-table-summary").textContent(), "1 songs, 0 selected");
  assert.equal(await songTable().getByRole("checkbox", { name: "Select 前前前世" }).isChecked(), false);
  assert.equal(await songTable().getByRole("button", { name: "Play selected (0)" }).isDisabled(), true);
  // Back to Highest 5, so the rest of the file sees both songs again.
  await songTable().getByRole("combobox", { name: "Highest hearts" }).selectOption("5");
  await page.locator(".fivehearts-table-summary", { hasText: "2 songs, 0 selected" }).waitFor();
  await closeTable();
});

test("a save the browser refuses shows a notice and keeps the heart; a later save clears the notice", async () => {
  const NOTICE = "Not saved: browser storage is full or blocked";
  const filler = await page.evaluate(() => {
    // Finds the longest value the browser accepts, then writes that length.
    let low = 0;
    let high = 2 ** 24;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      try {
        localStorage.setItem("filler", "x".repeat(middle));
        low = middle;
      } catch (error) {
        high = middle - 1;
      }
    }
    localStorage.setItem("filler", "x".repeat(low));
    return low;
  });
  assert.ok(filler > 0);
  try {
    const heart = page.getByRole("button", { name: "Rate 1 of 5 hearts: เพลงทดสอบ" });
    await heart.click();
    await page.locator(".fivehearts-sync-status", { hasText: NOTICE }).waitFor({ state: "attached" });
    assert.equal(await heart.textContent(), FILLED);
    await page.getByRole("button", { name: "fivehearts menu" }).click();
    await page.locator(".fivehearts-sync-status", { hasText: NOTICE }).waitFor();
    await page.screenshot({ path: path.join(SHOTS, "notice.png") });

    await page.evaluate(() => localStorage.removeItem("filler"));
    await page.getByRole("button", { name: "Rate 2 of 5 hearts: เพลงทดสอบ" }).click();
    assert.ok((await library()).ratings.ccccccccccc);
    const status = await page.locator(".fivehearts-sync-status").textContent();
    assert.doesNotMatch(status ?? "", /Not saved/);
  } finally {
    await page.evaluate(() => localStorage.removeItem("filler"));
  }
});

test("Danger reset removes this device's ratings, and turning sync on afterwards brings them back", async () => {
  try {
    // Rates Sparkle 5 hearts, so the reset has a rating to remove.
    await page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" }).click();
    const saved = await library();
    assert.equal(saved.ratings.aaaaaaaaaaa.overall, 5);

    // Turns sync on from Settings; the status then shows Synced.
    await openSettings();
    await page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click());
    await page.locator(".fivehearts-sync-status", { hasText: "Synced" }).waitFor({ state: "attached" });

    // With sync on, Reset everything is disabled and the hint explains why.
    await page.locator("button.fivehearts-to-danger").click();
    assert.equal(await page.locator("button.fivehearts-reset").isDisabled(), true);
    await page.getByText("Turn off Sync with browser account first.").waitFor();
    await page.screenshot({ path: path.join(SHOTS, "danger.png") });

    // Back to Settings, then turns sync off.
    await page.locator("button.fivehearts-back").click();
    await page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click());
    await page.waitForFunction(() => localStorage.getItem("fivehearts.sync.v1") === "off");

    // Reset everything asks for the typed phrase. A wrong answer deletes nothing and shows the notice.
    await page.locator("button.fivehearts-to-danger").click();
    page.once("dialog", (dialog) => void dialog.accept("delete"));
    await page.locator("button.fivehearts-reset").click();
    await page.locator(".fivehearts-sync-status", {
      hasText: "Nothing was deleted. Type \"delete everything\" exactly, in lowercase with no extra words or spaces, to confirm.",
    }).waitFor({ state: "attached" });
    assert.deepEqual((await library()).ratings, saved.ratings);

    // The exact phrase deletes this device's ratings.
    page.once("dialog", (dialog) => void dialog.accept("delete everything"));
    await page.locator("button.fivehearts-reset").click();
    await page.waitForFunction(() => localStorage.getItem("fivehearts.library.v1") === null);
    const heart = page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" });
    assert.equal(await heart.textContent(), EMPTY);

    // Back to Settings, then turns sync on again: the synced copy brings the ratings back.
    await page.locator("button.fivehearts-back").click();
    await page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click());
    await page.locator(".fivehearts-sync-status", { hasText: "Synced" }).waitFor({ state: "attached" });
    await page.waitForFunction(() => localStorage.getItem("fivehearts.library.v1") !== null);
    assert.deepEqual((await library()).ratings, saved.ratings);
  } finally {
    // Leaves sync off for the next test, then closes the menu, so the next test starts with it closed.
    // The menu may be open on any view and a failed step may leave it in Danger, so it is closed first:
    // opening it again shows the main list, and openSettings() then reaches the checkbox.
    if ((await menuLogo().getAttribute("aria-expanded")) === "true") {
      await menuLogo().click();
    }
    if ((await page.evaluate(() => localStorage.getItem("fivehearts.sync.v1"))) === "on") {
      await openSettings();
      await page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click());
      await page.waitForFunction(() => localStorage.getItem("fivehearts.sync.v1") === "off");
    }
    if ((await menuLogo().getAttribute("aria-expanded")) === "true") {
      await menuLogo().click();
    }
  }
});

test("song plays are counted on this device, shown in the song table, and cleared by Reset total views", async () => {
  // Sets the song the fixture's player reports, then waits past one of the page's one-second samples.
  const playSong = async (videoId: string): Promise<void> => {
    await page.evaluate((id) => {
      const player = document.getElementById("movie_player") as HTMLElement & { getVideoData?: () => unknown };
      player.getVideoData = () => ({ video_id: id });
      // A change in the page, as the player bar makes on a song change, so the page redraws its current-song hearts.
      document.body.append(document.createElement("span"));
      document.body.lastElementChild?.remove();
    }, videoId);
    await page.waitForTimeout(1200);
  };
  // Rates the song the player reports, with the current-song hearts of the menu.
  const rateCurrent = (hearts: number) => page.locator(`.fivehearts-current button[data-hearts="${hearts}"]`).click();
  const playsKey = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.plays.v1") ?? "null"));
  try {
    // Rates song A through the current-song hearts, so the table lists it without the earlier tests.
    await playSong("aaaaaaaaaaa");
    await rateCurrent(4);
    // Earlier tests play songs through the app's queue, and the fixture's player follows those plays, so counts
    // from them are cleared first. The song seen is A now, so B and then A are each counted once after the clear.
    await page.evaluate(() => localStorage.removeItem("fivehearts.plays.v1"));
    await playSong("bbbbbbbbbbb");
    await playSong("aaaaaaaaaaa");
    const counts = await playsKey();
    assert.deepEqual(Object.keys(counts).sort(), ["aaaaaaaaaaa", "bbbbbbbbbbb"]);
    assert.equal(counts.aaaaaaaaaaa.total, 1);
    assert.equal(counts.bbbbbbbbbbb.total, 1);
    assert.equal(typeof counts.aaaaaaaaaaa.last, "number");
    assert.ok(counts.aaaaaaaaaaa.last > 0);
    assert.ok(counts.bbbbbbbbbbb.last > 0);

    // The table shows the new columns; Plays is the fifth cell of a row (checkbox, Song, Artist, Album, Plays).
    await openTable(["Sparkle"]);
    await columnHeader("Plays here").waitFor();
    await columnHeader("Last played here").waitFor();
    const songA = page.locator("#fivehearts-table tbody tr", { hasText: "Sparkle" });
    assert.equal((await songA.locator("td:nth-child(5)").textContent())?.trim(), "1");
    await page.screenshot({ path: path.join(SHOTS, "plays.png") });
    await closeTable();

    // Reset total views asks for the typed phrase; the exact phrase removes the play counts and leaves the ratings.
    const ratings = (await library()).ratings;
    await openDanger();
    page.once("dialog", (dialog) => void dialog.accept("delete views"));
    await page.locator("button.fivehearts-reset-plays").click();
    await page.waitForFunction(() => localStorage.getItem("fivehearts.plays.v1") === null);
    assert.deepEqual((await library()).ratings, ratings);

    // Back to Settings, then back to the main list, then closes the menu.
    await page.locator("button.fivehearts-back").click();
    await page.locator("button.fivehearts-back").click();
    if ((await menuLogo().getAttribute("aria-expanded")) === "true") {
      await menuLogo().click();
    }
    assert.equal(await menuLogo().getAttribute("aria-expanded"), "false");
    assert.notEqual(await page.evaluate(() => localStorage.getItem("fivehearts.sync.v1")), "on");
  } finally {
    // Restores the fixture's player, which reported no song until this test set one.
    await page.evaluate(() => {
      const player = document.getElementById("movie_player") as HTMLElement & { getVideoData?: () => unknown };
      delete player.getVideoData;
    });
  }
});

test("ratings come back from the browser's sync store after the site data is cleared", async () => {
  const saved = await library();
  await openSettings();
  await page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click());
  await page.locator(".fivehearts-sync-status", { hasText: "Synced" }).waitFor({ state: "attached" });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("fivehearts.sync.v1", "on");
  });
  await page.reload();
  await page.waitForFunction(() => localStorage.getItem("fivehearts.library.v1") !== null);
  assert.deepEqual(await library(), saved);
  assert.deepEqual(errors, []);
});
