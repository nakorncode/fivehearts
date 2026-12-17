// Loads the built extension in a real Chromium on a local page that imitates YouTube Music.
// Nothing leaves the machine. Needs `npx playwright install chromium` once.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type BrowserContext, type Locator, type Page } from "playwright";
import { build } from "../build.ts";
import { CATEGORY_KEY } from "../src/library.ts";
import { FIXTURE, PLAYLIST_URL } from "./fixture-page.ts";

const SHOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "screenshots");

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
  // The tests load a playlist page, where song rows get rating groups; the home page gives its song rows none.
  await page.goto(PLAYLIST_URL);
  await page.locator("#fivehearts-hearts").waitFor({ state: "attached" });
});

after(async () => {
  await context?.close();
  fs.rmSync(temp, { recursive: true, force: true });
});

// A heart is an icon: a solid heart has its body filled, an outline heart has none.
const isSolid = (heart: Locator) => heart.evaluate((node) => node.querySelector("path")?.getAttribute("fill") === "currentColor");
const library = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.library.v1") ?? "null"));

test("a song in the queue can be rated", async () => {
  await page.getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle" }).click();
  assert.deepEqual((await library()).ratings, { aaaaaaaaaaa: { overall: 4 } });
  await page.screenshot({ path: path.join(SHOTS, "hearts.png") });
});

test("the player bar has five hearts after the dislike button, and the floating group has none", async () => {
  // No song is playing yet, so the player bar's hearts are empty and disabled.
  assert.equal(await page.locator("#fivehearts-hearts [data-hearts]").count(), 0);
  const barHearts = page.locator(".fh-player-hearts button");
  assert.equal(await barHearts.count(), 5);
  assert.equal(await barHearts.first().isDisabled(), true);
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
// The header's name also holds its resize handle's label, so the header is found through its sort button.
const columnHeader = (name: string) =>
  songTable().locator("thead th").filter({ has: page.getByRole("button", { name, exact: true }) });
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

// Opens the Settings view, where the two resets sit. The menu is opened only when closed, from the main list.
async function openSettings(): Promise<void> {
  if ((await menuLogo().getAttribute("aria-expanded")) !== "true") {
    await menuLogo().click();
  }
  await page.locator("button.fivehearts-to-settings").click();
  await page.locator("button.fivehearts-reset:not(.fivehearts-reset-plays)").waitFor({ state: "attached" });
}

async function closeTable(): Promise<void> {
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#fivehearts-table").count(), 0);
}

test("Show songs opens the table on All, 1 to 5, sorted by Song ascending", async () => {
  await openTable();
  const category = songTable().getByRole("combobox", { name: "Category" });
  // All is the first option of the category select, with the value "", and it is the one selected when the table opens.
  assert.equal(await category.evaluate((node: HTMLSelectElement) => node.options[0]?.textContent), "All");
  assert.equal(await category.evaluate((node: HTMLSelectElement) => node.options[0]?.value), "");
  assert.equal(await category.evaluate((node: HTMLSelectElement) => node.selectedOptions[0]?.textContent), "All");
  assert.equal(await songTable().getByRole("combobox", { name: "Lowest hearts" }).inputValue(), "1");
  assert.equal(await songTable().getByRole("combobox", { name: "Highest hearts" }).inputValue(), "5");
  assert.equal(await columnHeader("Song").getAttribute("aria-sort"), "ascending");
  assert.equal(await columnHeader("Overall").getAttribute("aria-sort"), "none");
  assert.deepEqual(await tableTitles(), ["Sparkle", "前前前世"]);
  assert.equal(await songTable().locator(".fivehearts-table-showing").textContent(), "Showing 2 of 2");
  await page.screenshot({ path: path.join(SHOTS, "table.png") });
  await closeTable();
});

test("the sorted header shows an up triangle, a click turns it into a down triangle, and the other headers show none", async () => {
  await openTable();
  // The triangle is drawn by borders on the header button's ::after, so it is read from the computed style.
  // The header name stays the same, so the column lookups of the other tests still match.
  const headerButton = (text: string) =>
    songTable()
      .locator("thead th button")
      .filter({ hasText: new RegExp(`^${text}$`) });
  const triangleOf = (text: string) =>
    headerButton(text).evaluate((node) => {
      const after = getComputedStyle(node, "::after");
      if (after.borderBottomWidth !== "0px") return "up";
      if (after.borderTopWidth !== "0px") return "down";
      return "none";
    });
  assert.equal(await triangleOf("Song"), "up");
  await headerButton("Song").click();
  assert.equal(await triangleOf("Song"), "down");
  assert.equal(await triangleOf("Artist"), "none");
  // A second click restores Song ascending, which the tests after this one expect.
  await headerButton("Song").click();
  assert.equal(await triangleOf("Song"), "up");
  await closeTable();
});

test("a heart in the table rates that row's category, and the active category does not change", async () => {
  await openTable();
  const activeBefore = await page.evaluate((key) => localStorage.getItem(key), CATEGORY_KEY);
  // Sparkle has 4 Overall hearts from the first test; heart 3 sets it to 3 and the row stays in the table.
  await songTable().getByRole("button", { name: "Rate 3 of 5 hearts: Sparkle, Overall" }).click();
  assert.equal(await isSolid(songTable().getByRole("button", { name: "Rate 3 of 5 hearts: Sparkle, Overall" })), true);
  assert.equal(await isSolid(songTable().getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle, Overall" })), false);
  assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 3);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), CATEGORY_KEY), activeBefore);
  // Sets Sparkle back to 4 hearts, which the tests after this one expect.
  await songTable().getByRole("button", { name: "Rate 4 of 5 hearts: Sparkle, Overall" }).click();
  assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 4);
  await closeTable();
});

test("clicking the title of Sparkle in the table plays it", async () => {
  // Opens a playlist page first; the page reload also clears the app's queue, so the queue holds only what this test plays.
  await page.goto(PLAYLIST_URL);
  await menuLogo().waitFor();
  await openTable();
  await songTable().getByRole("button", { name: "Play Sparkle", exact: true }).click();
  await page.locator(".fivehearts-table-result", { hasText: "Playing 1 songs" }).waitFor();
  assert.deepEqual(await page.evaluate("window.queuedIds()"), ["aaaaaaaaaaa"]);
  await closeTable();
});

test("a press inside the table's panel keeps it open, and a press on the backdrop closes it", async () => {
  await openTable();
  // The footer's summary text sits inside the panel and is not a button, so this press changes nothing.
  await songTable().locator(".fivehearts-table-summary").click();
  assert.equal(await page.locator("#fivehearts-table").count(), 1);
  // (2, 2) lies outside the centred panel, so the press lands on the backdrop and closes the table.
  await page.mouse.click(2, 2);
  assert.equal(await page.locator("#fivehearts-table").count(), 0);
});

test("the Selected pair shows Play selected and Play selected shuffled, with their counts", async () => {
  await openTable();
  await songTable().getByRole("button", { name: "Play selected (0)" }).waitFor();
  await songTable().getByRole("button", { name: "Play selected shuffled (0)" }).waitFor();
  await songTable().locator("tbody input[type=checkbox]").first().check();
  await songTable().getByRole("button", { name: "Play selected (1)" }).waitFor();
  await songTable().getByRole("button", { name: "Play selected shuffled (1)" }).waitFor();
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

test("Play all matching shuffled queues every matching song once", async () => {
  await openTable();
  await songTable().getByRole("button", { name: "Play all matching shuffled (2)" }).click();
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
    await page.locator(".fivehearts-status", { hasText: NOTICE }).waitFor({ state: "attached" });
    assert.equal(await isSolid(heart), true);
    await page.getByRole("button", { name: "fivehearts menu" }).click();
    await page.locator(".fivehearts-status", { hasText: NOTICE }).waitFor();
    await page.screenshot({ path: path.join(SHOTS, "notice.png") });

    await page.evaluate(() => localStorage.removeItem("filler"));
    await page.getByRole("button", { name: "Rate 2 of 5 hearts: เพลงทดสอบ" }).click();
    assert.ok((await library()).ratings.ccccccccccc);
    const status = await page.locator(".fivehearts-status").textContent();
    assert.doesNotMatch(status ?? "", /Not saved/);
  } finally {
    await page.evaluate(() => localStorage.removeItem("filler"));
  }
});

test("Reset everything removes this device's ratings", async () => {
  try {
    // Rates Sparkle 5 hearts, so the reset has a rating to remove.
    await page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" }).click();
    const saved = await library();
    assert.equal(saved.ratings.aaaaaaaaaaa.overall, 5);

    // Reset everything asks for the typed phrase. A wrong answer deletes nothing and shows the notice.
    await openSettings();
    await page.locator("button.fivehearts-reset:not(.fivehearts-reset-plays)").waitFor();
    await page.locator("button.fivehearts-reset-plays").waitFor();
    await page.screenshot({ path: path.join(SHOTS, "settings.png") });
    page.once("dialog", (dialog) => void dialog.accept("delete"));
    await page.locator("button.fivehearts-reset:not(.fivehearts-reset-plays)").click();
    await page.locator(".fivehearts-status", {
      hasText: "Nothing was deleted. Type \"delete everything\" exactly, in lowercase with no extra words or spaces, to confirm.",
    }).waitFor({ state: "attached" });
    assert.deepEqual((await library()).ratings, saved.ratings);

    // The exact phrase deletes this device's ratings.
    page.once("dialog", (dialog) => void dialog.accept("delete everything"));
    await page.locator("button.fivehearts-reset:not(.fivehearts-reset-plays)").click();
    await page.waitForFunction(() => localStorage.getItem("fivehearts.library.v1") === null);
    const heart = page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" });
    assert.equal(await isSolid(heart), false);

    // Reset everything is always enabled, and no hint shows.
    assert.equal(await page.locator("button.fivehearts-reset:not(.fivehearts-reset-plays)").isDisabled(), false);
    assert.equal(await page.getByText("Turn off Sync with browser account first.").count(), 0);
  } finally {
    // Closes the menu, so the next test starts with it closed. The menu may be open on any view,
    // so it is closed from there.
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
      // A change in the page, as the player bar makes on a song change, so the page redraws the player bar's hearts.
      document.body.append(document.createElement("span"));
      document.body.lastElementChild?.remove();
    }, videoId);
    await page.waitForTimeout(1200);
  };
  // Rates the song the player reports, with the five hearts of the player bar.
  const rateCurrent = (hearts: number) => page.locator(".fh-player-hearts button").nth(hearts - 1).click();
  const playsKey = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.plays.v1") ?? "null"));
  try {
    // Rates song A through the current-song hearts, so the table lists it without the earlier tests.
    await playSong("aaaaaaaaaaa");
    await rateCurrent(4);
    assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 4);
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
    await columnHeader("Total played").waitFor();
    await columnHeader("Last played").waitFor();
    const songA = page.locator("#fivehearts-table tbody tr", { hasText: "Sparkle" });
    assert.equal((await songA.locator("td:nth-child(5)").textContent())?.trim(), "1");
    await page.screenshot({ path: path.join(SHOTS, "plays.png") });
    await closeTable();

    // Reset total views asks for the typed phrase; the exact phrase removes the play counts and leaves the ratings.
    const ratings = (await library()).ratings;
    await openSettings();
    page.once("dialog", (dialog) => void dialog.accept("delete views"));
    await page.locator("button.fivehearts-reset-plays").click();
    await page.waitForFunction(() => localStorage.getItem("fivehearts.plays.v1") === null);
    assert.deepEqual((await library()).ratings, ratings);

    // Back to the main list, then closes the menu.
    await page.locator("button.fivehearts-back").click();
    if ((await menuLogo().getAttribute("aria-expanded")) === "true") {
      await menuLogo().click();
    }
    assert.equal(await menuLogo().getAttribute("aria-expanded"), "false");
  } finally {
    // Restores the fixture's player, which reported no song until this test set one.
    await page.evaluate(() => {
      const player = document.getElementById("movie_player") as HTMLElement & { getVideoData?: () => unknown };
      delete player.getVideoData;
    });
  }
});

test("leftover sync keys are removed on load and the ratings stay", async () => {
  // Rates Sparkle 5 hearts, so there is a rating to keep through the reload.
  await page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" }).click();
  assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 5);

  // Sets the two keys that an earlier version of the extension left in the page's local storage.
  await page.evaluate(() => {
    localStorage.setItem("fivehearts.sync.v1", "on");
    localStorage.setItem("fivehearts.syncbase.v1", "{}");
  });
  await page.reload();
  await page.waitForFunction(() => localStorage.getItem("fivehearts.sync.v1") === null);
  await page.waitForFunction(() => localStorage.getItem("fivehearts.syncbase.v1") === null);
  assert.deepEqual(
    await page.evaluate(() => [localStorage.getItem("fivehearts.sync.v1"), localStorage.getItem("fivehearts.syncbase.v1")]),
    [null, null],
  );
  const heart = page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" });
  assert.equal(await isSolid(heart), true);
  assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 5);
  assert.deepEqual(errors, []);
});

test("Ask before clearing a song's hearts is on by default, and turning it off clears a heart with no confirm", async () => {
  // Sparkle has 5 Overall hearts from the test before, so a click on heart 5 would clear it.
  const heart = page.getByRole("button", { name: "Rate 5 of 5 hearts: Sparkle" });
  const closeMenu = async (): Promise<void> => {
    if ((await menuLogo().getAttribute("aria-expanded")) === "true") {
      await menuLogo().click();
    }
  };
  const askBox = () => page.getByRole("checkbox", { name: "Ask before clearing a song's hearts" });
  await openSettings();
  assert.equal(await askBox().isChecked(), true);
  await page.locator("button.fivehearts-back").click();
  await closeMenu();

  // With the box on, a clear asks first; the dismissed prompt keeps the five hearts.
  // The prompt blocks the page, so the handler is set before the click, as the reset checks do.
  let asked = false;
  page.once("dialog", (dialog) => {
    asked = true;
    void dialog.dismiss();
  });
  await heart.click();
  assert.equal(asked, true);
  assert.equal((await library()).ratings.aaaaaaaaaaa.overall, 5);

  // With the box off, the same click clears the heart and no prompt shows.
  await openSettings();
  await askBox().uncheck();
  await page.locator("button.fivehearts-back").click();
  await closeMenu();
  let prompted = false;
  const onDialog = (dialog: { dismiss: () => Promise<void> }) => {
    prompted = true;
    void dialog.dismiss();
  };
  page.on("dialog", onDialog);
  try {
    await heart.click();
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem("fivehearts.library.v1") ?? "null")?.ratings?.aaaaaaaaaaa?.overall ?? 0) === 0);
    assert.equal(prompted, false);
    assert.equal(await isSolid(heart), false);
  } finally {
    page.off("dialog", onDialog);
  }
});

test("a playlist page gives each song row a rating group of five hearts, and a click on one rates that song", async () => {
  await page.goto(PLAYLIST_URL);
  const rowHearts = () =>
    page.locator("ytmusic-responsive-list-item-renderer").getByRole("button", { name: /^Rate \d of 5 hearts: Playlist song$/ });
  await rowHearts().first().waitFor();
  assert.equal(await rowHearts().count(), 5);
  // The row is the song ccccccccccc, which has no Overall hearts after the reset, so heart 4 sets it to 4 rather than clearing it.
  await rowHearts().nth(3).click();
  assert.equal((await library()).ratings.ccccccccccc.overall, 4);
  assert.equal(await isSolid(rowHearts().nth(3)), true);
});

test("the home page gives its song rows no rating group", async () => {
  await page.goto("https://music.youtube.com/");
  await page.getByRole("button", { name: "fivehearts menu" }).waitFor();
  // The row is on the page, so the zero below is about the home page and not a missing row.
  assert.equal(await page.locator("ytmusic-responsive-list-item-renderer").count(), 1);
  assert.equal(await page.locator("ytmusic-responsive-list-item-renderer .fivehearts-row").count(), 0);
});

test("the song table stops above the player bar, and the bar stays visible", async () => {
  await page.goto(PLAYLIST_URL);
  await menuLogo().waitFor();
  // Sparkle has no hearts left after the checks above, so the table may not list it; only the table's box matters here.
  await openTable([]);
  const table = await page.locator("#fivehearts-table").boundingBox();
  const bar = await page.locator("ytmusic-player-bar").boundingBox();
  assert.ok(table !== null && bar !== null);
  assert.equal(Math.round(bar.height), 72);
  assert.equal(Math.round(table.y + table.height), Math.round(bar.y));
  await closeTable();
});

test("the heart icons keep their size when the page shrinks svg elements", async () => {
  // The fixture's page rules shrink every svg in the player bar and in the song rows to 8px; the icon classes must win.
  await page.goto(PLAYLIST_URL);
  const rowIcon = page.locator("ytmusic-responsive-list-item-renderer .fh-rating button svg").first();
  const barIcon = page.locator("#fivehearts-hearts button svg").first();
  await rowIcon.waitFor();
  await barIcon.waitFor();
  const rowBox = await rowIcon.boundingBox();
  const barBox = await barIcon.boundingBox();
  assert.ok(rowBox !== null && barBox !== null);
  assert.deepEqual([Math.round(rowBox.width), Math.round(rowBox.height)], [18, 18]);
  assert.deepEqual([Math.round(barBox.width), Math.round(barBox.height)], [22, 22]);
});

test("on hover, the row's rating group ends before the selection checkbox starts", async () => {
  await page.goto(PLAYLIST_URL);
  await page.locator("ytmusic-responsive-list-item-renderer").hover();
  // The checkbox shows only on hover, so a null box here means the hover did not show it.
  const group = await page.locator("ytmusic-responsive-list-item-renderer .fh-rating").first().boundingBox();
  const checkbox = await page.locator("ytmusic-responsive-list-item-renderer yt-checkbox-renderer").boundingBox();
  assert.ok(group !== null && checkbox !== null);
  assert.ok(group.x + group.width <= checkbox.x, `group ends at ${group.x + group.width}, checkbox starts at ${checkbox.x}`);
});

test("a rating group left behind the duration is moved back, clear of the hover checkbox", async () => {
  await page.goto(PLAYLIST_URL);
  const row = page.locator("ytmusic-responsive-list-item-renderer");
  await row.locator(".fh-rating").waitFor();
  // The order seen on the live site: the duration first, then the group under the checkbox.
  await row.locator(".fh-rating").evaluate((group) => group.parentElement?.append(group));
  await row.locator(".fixed-columns > .fh-rating + div.fixed-column").waitFor();
  await row.hover();
  const group = await row.locator(".fh-rating").boundingBox();
  const checkbox = await row.locator("yt-checkbox-renderer").boundingBox();
  assert.ok(group !== null && checkbox !== null);
  assert.ok(group.x + group.width <= checkbox.x, `group ends at ${group.x + group.width}, checkbox starts at ${checkbox.x}`);
});

// The column widths saved on this device.
const widthsSaved = () => page.evaluate(() => JSON.parse(localStorage.getItem("fivehearts.columnwidths.v1") ?? "null"));

test("dragging a column edge resizes the column with a col-resize cursor, and the width survives a reload", async () => {
  await page.goto(PLAYLIST_URL);
  await menuLogo().waitFor();
  await openTable([]);
  const handle = songTable().getByRole("separator", { name: "Resize Artist" });
  await handle.waitFor();
  assert.equal(await handle.evaluate((node) => getComputedStyle(node).cursor), "col-resize");
  const before = await columnHeader("Artist").boundingBox();
  const edge = await handle.boundingBox();
  assert.ok(before !== null && edge !== null);
  const x = edge.x + edge.width / 2;
  const y = edge.y + edge.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 100, { steps: 6 });
  // The pointer has left the handle, but the cursor stays col-resize while the drag runs.
  const cursor = await page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x + 90, y + 100]);
  assert.equal(cursor, "col-resize");
  await page.mouse.up();
  const after = await columnHeader("Artist").boundingBox();
  assert.ok(after !== null);
  // The Artist column was 180 pixels and moved 90 to the right.
  assert.equal(Math.round(after.width), 270);
  assert.equal(await handle.getAttribute("aria-valuenow"), "270");
  assert.equal(await columnHeader("Artist").getAttribute("aria-sort"), "none", "the drag does not sort the column");
  assert.deepEqual(await widthsSaved(), { artist: 270 });
  await page.goto(PLAYLIST_URL);
  await menuLogo().waitFor();
  await openTable([]);
  const reloaded = await columnHeader("Artist").boundingBox();
  assert.ok(reloaded !== null);
  assert.equal(Math.round(reloaded.width), 270);
  // A drag released outside the window still ends, and does not close the table.
  const next = await handle.boundingBox();
  assert.ok(next !== null);
  await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2);
  await page.mouse.down();
  await page.mouse.move(-50, -50, { steps: 4 });
  await page.mouse.up();
  await page.mouse.move(x, y);
  assert.equal(await songTable().count(), 1);
  assert.equal(await handle.getAttribute("aria-valuenow"), "60");
  assert.deepEqual(await widthsSaved(), { artist: 60 });
  assert.equal(await page.locator("#fivehearts-table.fivehearts-table-resizing").count(), 0);
  // The open Columns menu lies over the header, so no resize handle shows through it. A narrow Song column puts its
  // handle under the menu.
  await closeTable();
  await page.evaluate(() => localStorage.setItem("fivehearts.columnwidths.v1", JSON.stringify({ title: 100 })));
  await openTable([]);
  await columnButton("Columns").click();
  const covered = await page.evaluate(() => {
    const menu = document.querySelector(".fivehearts-table-menu")!.getBoundingClientRect();
    return Array.from(document.querySelectorAll(".fivehearts-table-resize"), (node) => {
      const box = node.getBoundingClientRect();
      const px = box.left + box.width / 2;
      const py = box.top + box.height / 2;
      const inside = px > menu.left && px < menu.right && py > menu.top && py < menu.bottom;
      return inside ? document.elementFromPoint(px, py)!.closest(".fivehearts-table-menu") !== null : null;
    }).filter((value) => value !== null);
  });
  assert.ok(covered.length > 0, "the menu overlaps at least one handle");
  assert.ok(covered.every(Boolean), "the menu is above the handles");
  await page.keyboard.press("Escape");
  await page.evaluate(() => localStorage.removeItem("fivehearts.columnwidths.v1"));
  await closeTable();
});

test("a very long title is cut with an ellipsis, its column stays at its set width, and the hearts fit", async () => {
  const LONG_TITLE = "An extremely long song title that keeps going past any reasonable column width so that it must be cut short by the table itself and not stretch the column at all";
  // The song ccccccccccc is rated on the playlist page; its details are kept under its id, and the page reads them on load.
  await page.evaluate((title) => {
    const key = "fivehearts.details.v1";
    const map = JSON.parse(localStorage.getItem(key) ?? "{}");
    map.ccccccccccc = { title, artist: "A & B", album: "X" };
    localStorage.setItem(key, JSON.stringify(map));
  }, LONG_TITLE);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(PLAYLIST_URL);
  await menuLogo().waitFor();
  await openTable([LONG_TITLE]);
  const row = songTable().locator("tbody tr", { hasText: LONG_TITLE });
  const titleCell = row.locator("td").nth(1);
  const songHeader = await columnHeader("Song").boundingBox();
  const titleBox = await titleCell.boundingBox();
  assert.ok(songHeader !== null && titleBox !== null);
  // The Song column keeps its default 280 pixels, however long the title is.
  assert.ok(songHeader.width <= 281, `Song header is ${songHeader.width} pixels wide`);
  assert.ok(titleBox.width <= 281, `title cell is ${titleBox.width} pixels wide`);
  const cut = await row.locator("td button.fh-title-play").evaluate((node) => node.scrollWidth > node.clientWidth);
  assert.equal(cut, true, "the title play button cuts the text");
  assert.equal(await titleCell.getAttribute("title"), LONG_TITLE);
  const hearts = await row.locator(".fh-rating").first().evaluate((group) => {
    const cell = group.closest("td")!;
    return group.getBoundingClientRect().right <= cell.getBoundingClientRect().right + 0.5;
  });
  assert.equal(hearts, true, "the first rating group fits in its column");
  await page.screenshot({ path: path.join(SHOTS, "table-widths.png") });
  await closeTable();
  await page.setViewportSize({ width: 1280, height: 720 });
});
