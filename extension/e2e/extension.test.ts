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
import { queueData } from "../test/fixtures.ts";

const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");
const SONGS = [
  queueData("aaaaaaaaaaa", "Sparkle", "RADWIMPS", "Your Name", "8:54"),
  queueData("bbbbbbbbbbb", "前前前世", "RADWIMPS", "Your Name", "4:46"),
  queueData("ccccccccccc", "เพลงทดสอบ", "A & B", "X", "3:00"),
];
const FIXTURE = `<!doctype html><meta charset="utf-8"><body style="background:#030303;color:#fff">
<ytmusic-app></ytmusic-app><ytmusic-player-bar></ytmusic-player-bar>
${SONGS.map(() => "<ytmusic-player-queue-item></ytmusic-player-queue-item>").join("")}
<script>const songs=${JSON.stringify(SONGS).replaceAll("<", "\\u003c")};
document.querySelectorAll("ytmusic-player-queue-item").forEach((node, index) => (node.data = songs[index]));</script>`;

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
  await page.locator("#fivehearts-views").waitFor();
});

after(async () => {
  await context?.close();
  fs.rmSync(temp, { recursive: true, force: true });
});

const library = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.library.v1") ?? "null"));

test("a new user is offered categories, and can rate in the compact table", async () => {
  await page.locator("#fivehearts-presets button", { hasText: "Add" }).click();
  await page.locator("#fivehearts-views button", { hasText: "Compact" }).click();
  // The same name is on the control in the app's own queue, behind the table.
  assert.equal(await page.getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle" }).count(), 2);
  await page.locator("#fivehearts-compact").getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle" }).click();
  assert.equal(await page.locator("#fivehearts-compact tbody tr").count(), 3);
  assert.equal(await page.locator("#fivehearts-compact tbody a", { hasText: "Your Name" }).count(), 2);
  assert.deepEqual((await library()).ratings, { aaaaaaaaaaa: { overall: 4 } });
  await page.screenshot({ path: path.join(SHOTS, "compact.png") });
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
