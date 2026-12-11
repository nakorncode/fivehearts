import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { build } from "../build.ts";

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-page-"));

before(async () => {
  await build(outDir);
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

test("the built script adds five hearts to a song row and stores a click", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM(
    '<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar>' +
      '<ytmusic-responsive-list-item-renderer><a href="watch?v=abc123">Song</a>' +
      "</ytmusic-responsive-list-item-renderer></body></html>",
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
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

    const stored = dom.window.localStorage.getItem("fivehearts.library.v1");
    assert.ok(stored !== null);
    const library = JSON.parse(stored) as { ratings: unknown; loved: { abc123: { overall: number } } };
    assert.deepEqual(library.ratings, { abc123: { overall: 4 } });
    const first = library.loved.abc123.overall;
    assert.ok(Math.abs(first - Date.now() / 1000) < 60);

    // A change of hearts keeps the first date.
    const kept = { ...library, loved: { abc123: { overall: 100 } } };
    dom.window.localStorage.setItem("fivehearts.library.v1", JSON.stringify(kept));
    dom.window.dispatchEvent(new dom.window.StorageEvent("storage", { key: "fivehearts.library.v1" }));
    row.querySelector<HTMLButtonElement>('button[data-hearts="2"]')?.click();
    assert.deepEqual(JSON.parse(dom.window.localStorage.getItem("fivehearts.library.v1") ?? ""), {
      ...kept,
      ratings: { abc123: { overall: 2 } },
    });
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
    { url: "https://music.youtube.com/", runScripts: "outside-only" },
  );
  try {
    dom.window.eval(bundle);
    const fourth = dom.window.document.querySelector('ytmusic-responsive-list-item-renderer button[data-hearts="4"]');
    assert.equal(fourth?.getAttribute("aria-label"), "Rate 4 of 5 hearts: Sparkle");
  } finally {
    dom.window.close();
  }
});

test("reopening Browse while a fetch runs still shows it and cannot start a second one", () => {
  const bundle = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  const dom = new JSDOM('<!doctype html><html><body><ytmusic-app></ytmusic-app><div id="queue"></div></body></html>', {
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  try {
    const { document, localStorage } = dom.window;
    localStorage.setItem("fivehearts.library.v1", JSON.stringify({ version: 1, categories: [], ratings: { abc123: { overall: 4 } } }));
    let fetches = 0;
    Object.assign(document.querySelector("ytmusic-app")!, {
      networkManager: { fetch: () => ((fetches += 1), new Promise(() => {})) },
    });
    Object.assign(document.getElementById("queue")!, { dispatch: () => {}, queue: { store: { store: { getState: () => ({}) } } } });
    dom.window.eval(bundle);
    const click = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!.click();
    const openBrowse = () => {
      click(".fivehearts-logo");
      click(".fivehearts-open-browse");
    };

    openBrowse();
    click(".fivehearts-play");
    click(".fivehearts-play");
    click(".fivehearts-logo");
    openBrowse();
    click(".fivehearts-play");

    assert.equal(document.querySelector(".fivehearts-result")?.textContent, "Fetching…");
    assert.equal(document.querySelector<HTMLButtonElement>(".fivehearts-play")?.disabled, true);
    assert.equal(fetches, 1);
  } finally {
    dom.window.close();
  }
});
