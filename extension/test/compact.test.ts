import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { build } from "../build.ts";
import { listData, queueData } from "./fixtures.ts";

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-compact-"));

before(async () => {
  await build(outDir);
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

test("the compact tab lists the queue, stores a rating and hides again", async () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar>" +
      "<ytmusic-player-queue-item></ytmusic-player-queue-item><ytmusic-player-queue-item></ytmusic-player-queue-item></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const { document } = dom.window;
    const items = document.querySelectorAll("ytmusic-player-queue-item");
    Object.assign(items[0]!, { data: queueData("one", "First", "A", "X", "1:00") });
    Object.assign(items[1]!, { data: queueData("two", "Second", "B", "Y", "2:00") });
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));

    const panel = document.querySelector<HTMLElement>("#fivehearts-compact")!;
    assert.equal(panel.hidden, true);
    const [classic, compact] = document.querySelectorAll<HTMLButtonElement>("#fivehearts-views button");
    compact!.click();
    assert.equal(panel.hidden, false);
    assert.equal(panel.querySelectorAll("tbody tr").length, 2);

    panel.querySelector<HTMLButtonElement>('tr[data-song="two"] button[data-hearts="3"]')!.click();
    const stored = JSON.parse(dom.window.localStorage.getItem("fivehearts.library.v1")!) as { ratings: unknown };
    assert.deepEqual(stored.ratings, { two: { overall: 3 } });
    assert.equal(panel.querySelector('tr[data-song="two"] button[data-hearts="3"]')!.textContent, "♥");

    // The page observer must settle instead of redrawing for ever.
    const first = panel.querySelector("tbody tr");
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(panel.querySelector("tbody tr"), first);

    // The page may replace an element with an equal one; play must reach the new one.
    const replacement = document.createElement("ytmusic-player-queue-item");
    Object.assign(replacement, { data: queueData("one", "First", "A", "X", "1:00") });
    const playButton = document.createElement("ytmusic-play-button-renderer");
    let played = 0;
    playButton.addEventListener("click", () => (played += 1));
    replacement.append(playButton);
    items[0]!.replaceWith(replacement);
    await new Promise((resolve) => setTimeout(resolve, 50));
    panel.querySelector<HTMLButtonElement>('tr[data-song="one"] button[aria-label="Play First"]')!.click();
    assert.equal(played, 1);

    classic!.click();
    assert.equal(panel.hidden, true);
  } finally {
    dom.window.close();
  }
});

test("the page source ignores the classic filter and skips hidden pages", () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar>" +
      '<div><ytmusic-responsive-list-item-renderer style="display: none"></ytmusic-responsive-list-item-renderer></div>' +
      "<div hidden><ytmusic-responsive-list-item-renderer></ytmusic-responsive-list-item-renderer></div></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const { document } = dom.window;
    const [shown, old] = document.querySelectorAll("ytmusic-responsive-list-item-renderer");
    Object.assign(shown!, { data: listData("one", [[{ text: "First" }]]) });
    Object.assign(old!, { data: listData("two", [[{ text: "Second" }]]) });
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
    document.querySelectorAll<HTMLButtonElement>("#fivehearts-views button")[1]!.click();
    const songs = Array.from(document.querySelectorAll<HTMLElement>("#fivehearts-compact tbody tr"), (line) => line.dataset.song);
    assert.deepEqual(songs, ["one"]);
  } finally {
    dom.window.close();
  }
});

test("a queue song shows the plays seen on a list row of the same song", () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar><ytmusic-player-queue-item></ytmusic-player-queue-item>" +
      "<ytmusic-responsive-list-item-renderer></ytmusic-responsive-list-item-renderer></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const { document } = dom.window;
    Object.assign(document.querySelector("ytmusic-player-queue-item")!, { data: queueData("one", "First", "A", "X", "1:00") });
    Object.assign(document.querySelector("ytmusic-responsive-list-item-renderer")!, {
      data: listData("one", [[{ text: "First" }], [{ text: "Song • A • 5M plays" }]]),
    });
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
    document.querySelectorAll<HTMLButtonElement>("#fivehearts-views button")[1]!.click();
    assert.match(document.querySelector('#fivehearts-compact tr[data-song="one"]')!.textContent ?? "", /5M/);
  } finally {
    dom.window.close();
  }
});

test("rating stores details, and Rated lists known and unknown songs", () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar><ytmusic-player-queue-item></ytmusic-player-queue-item></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const { document, localStorage } = dom.window;
    localStorage.setItem("fivehearts.library.v1", JSON.stringify({ version: 1, categories: [], ratings: { old: { overall: 5 } } }));
    Object.assign(document.querySelector("ytmusic-player-queue-item")!, { data: queueData("one", "First", "A", "X", "1:00") });
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
    document.querySelectorAll<HTMLButtonElement>("#fivehearts-views button")[1]!.click();
    const panel = document.querySelector<HTMLElement>("#fivehearts-compact")!;
    const star = (level: number) => panel.querySelector<HTMLButtonElement>(`tr[data-song="one"] button[data-hearts="${level}"]`)!;
    star(3).click();
    assert.match(localStorage.getItem("fivehearts.songs.v1")!, /"title":"First"/);

    const source = panel.querySelector<HTMLSelectElement>('select[aria-label="Table source"]')!;
    source.value = "rated";
    source.dispatchEvent(new dom.window.Event("change"));
    const rows = () => Array.from(panel.querySelectorAll<HTMLElement>("tbody tr"), (line) => line.dataset.song);
    assert.deepEqual(rows(), ["old", "one"]);
    assert.match(panel.querySelector('tr[data-song="old"]')!.textContent ?? "", /old/);

    star(3).click();
    assert.deepEqual(rows(), ["old"]);
    assert.equal(localStorage.getItem("fivehearts.songs.v1"), "{}");
  } finally {
    dom.window.close();
  }
});

test("unreadable ratings leave the stored details alone", () => {
  const dom = new JSDOM(
    "<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar><ytmusic-player-queue-item></ytmusic-player-queue-item></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    const { document, localStorage } = dom.window;
    localStorage.setItem("fivehearts.library.v1", "{broken");
    localStorage.setItem("fivehearts.songs.v1", '{"old":{"title":"Kept"}}');
    Object.assign(document.querySelector("ytmusic-player-queue-item")!, { data: queueData("one", "First", "A", "X", "1:00") });
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
    assert.equal(localStorage.getItem("fivehearts.songs.v1"), '{"old":{"title":"Kept"}}');
  } finally {
    dom.window.close();
  }
});

test("Rated sorts and filters with unreadable details, and rating still works", () => {
  const dom = new JSDOM("<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar></body></html>", {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { document, localStorage } = dom.window;
    const ratings = { constructor: { overall: 2 }, other: { overall: 4 } };
    localStorage.setItem("fivehearts.library.v1", JSON.stringify({ version: 1, categories: [], ratings }));
    localStorage.setItem("fivehearts.songs.v1", "{broken");
    dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
    document.querySelectorAll<HTMLButtonElement>("#fivehearts-views button")[1]!.click();
    const panel = document.querySelector<HTMLElement>("#fivehearts-compact")!;
    const source = panel.querySelector<HTMLSelectElement>('select[aria-label="Table source"]')!;
    source.value = "rated";
    source.dispatchEvent(new dom.window.Event("change"));
    const rows = () => Array.from(panel.querySelectorAll<HTMLElement>("tbody tr"), (line) => line.dataset.song);
    Array.from(panel.querySelectorAll<HTMLButtonElement>("th button")).at(-1)!.click();
    assert.deepEqual(rows(), ["other", "constructor"]);
    assert.doesNotMatch(panel.querySelector("tbody")!.textContent ?? "", /undefined/);

    const hearts = panel.querySelector<HTMLSelectElement>('select[aria-label="Heart filter"]')!;
    hearts.value = "three";
    hearts.dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(rows(), ["other"]);

    panel.querySelector<HTMLButtonElement>('tr[data-song="other"] button[data-hearts="5"]')!.click();
    assert.match(localStorage.getItem("fivehearts.library.v1")!, /"other":\{"overall":5\}/);
    assert.equal(localStorage.getItem("fivehearts.songs.v1"), "{broken");

    const search = panel.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = "nothing";
    search.dispatchEvent(new dom.window.Event("input"));
    assert.deepEqual(rows(), []);
  } finally {
    dom.window.close();
  }
});
