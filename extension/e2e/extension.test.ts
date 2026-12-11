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
import { FILLED } from "../src/library.ts";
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

test("Play by hearts fetches the rated songs and makes them the queue in order", async () => {
  await page.getByRole("button", { name: "Overall", exact: true }).click();
  await page.getByRole("button", { name: "Rate 2 of 5 hearts: 前前前世" }).click();
  // Rating outside the menu closed it.
  await page.getByRole("button", { name: "fivehearts menu" }).click();
  await page.locator(".fivehearts-open-browse").click();
  await page.locator("select.fivehearts-from").selectOption("overall");
  await page.locator(".fivehearts-count", { hasText: "2 songs" }).waitFor();
  await page.screenshot({ path: path.join(SHOTS, "browse.png") });
  // Shuffle is the default, so the order is set to a fixed one before the check.
  await page.locator("select.fivehearts-order").selectOption("title");
  await page.locator(".fivehearts-play").click();
  await page.locator(".fivehearts-result", { hasText: "Playing 2 songs" }).waitFor();
  assert.deepEqual(await page.evaluate("window.queuedIds()"), ["aaaaaaaaaaa", "bbbbbbbbbbb"]);
});

test("the song table lists the chosen songs, and Play selected plays the checked one", async () => {
  // The test before leaves the menu open on its browse page; go back to the first page first.
  if (!(await page.locator("#fivehearts-hearts .fivehearts-menu").isVisible())) {
    await page.getByRole("button", { name: "fivehearts menu" }).click();
  }
  if (await page.locator(".fivehearts-back").isVisible()) {
    await page.locator(".fivehearts-back").click();
  }
  await page.locator(".fivehearts-open-browse").click();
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

test("ratings come back from the browser's sync store after the site data is cleared", async () => {
  const saved = await library();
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
