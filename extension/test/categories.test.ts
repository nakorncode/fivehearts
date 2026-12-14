import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { build } from "../build.ts";
import { ratedCount, removeCategory, renameCategory } from "../src/library.ts";

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-categories-"));
const KEY = "fivehearts.library.v1";

before(async () => {
  await build(outDir);
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

const library = { version: 1, categories: ["fun", "slow"], ratings: { a: { fun: 3, overall: 2 }, b: { fun: 1 }, c: { slow: 4 } } };

test("removing a category drops its ratings and keeps the others", () => {
  assert.equal(ratedCount(library, "fun"), 2);
  const next = removeCategory(library, "fun");
  assert.deepEqual(next.categories, ["slow"]);
  assert.deepEqual(next.ratings, { a: { overall: 2 }, c: { slow: 4 } });
  assert.equal(removeCategory(library, "overall"), library);
});

function page(stored: object | null) {
  const dom = new JSDOM("<!doctype html><html><body><ytmusic-player-bar></ytmusic-player-bar></body></html>", {
    url: "https://music.youtube.com/playlist?list=PL1",
    runScripts: "outside-only",
  });
  if (stored) {
    dom.window.localStorage.setItem(KEY, JSON.stringify(stored));
  }
  const run = () => dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
  const saved = () => JSON.parse(dom.window.localStorage.getItem(KEY) ?? "null") as typeof library | null;
  return { dom, run, saved, document: dom.window.document };
}

const press = (document: Document, label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
// The menu renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

test("renaming moves the hearts and refuses a taken or empty name", () => {
  const next = renameCategory(library, "fun", " Party ");
  assert.deepEqual(next.library.categories, ["Party", "slow"]);
  assert.deepEqual(next.library.ratings, { a: { overall: 2, Party: 3 }, b: { Party: 1 }, c: { slow: 4 } });
  for (const name of ["", "SLOW", "Overall", "__proto__"]) {
    assert.notEqual(renameCategory(library, "fun", name).error, null, name);
  }
  assert.notEqual(renameCategory(library, "overall", "x").error, null);
  assert.deepEqual(renameCategory(library, "fun", "Fun").library.categories, ["Fun", "slow"]);
});

test("renaming never overwrites hearts stored under an unlisted name", () => {
  const hidden = { ...library, ratings: { ...library.ratings, a: { overall: 2, fun: 3, old: 5 } } };
  const result = renameCategory(hidden, "fun", "old");
  assert.notEqual(result.error, null);
  assert.deepEqual(result.library, hidden);
});

test("a name that objects already have works as a category", () => {
  const named = renameCategory(library, "fun", "constructor");
  assert.equal(named.error, null);
  assert.deepEqual(renameCategory(named.library, "constructor", "fun").library.ratings, library.ratings);
});

test("the rename button keeps the renamed category active", async () => {
  const { dom, run, saved, document } = page(library);
  try {
    dom.window.localStorage.setItem("fivehearts.category.v1", "fun");
    dom.window.prompt = () => "party";
    run();
    await flush();
    press(document, "Rename fun");
    await flush();
    assert.deepEqual(saved()!.categories, ["party", "slow"]);
    assert.equal(dom.window.localStorage.getItem("fivehearts.category.v1"), "party");
  } finally {
    dom.window.close();
  }
});

test("choosing a category changes the hearts shown on the page", async () => {
  const { dom, run, document } = page(library);
  try {
    const row = document.createElement("ytmusic-responsive-list-item-renderer");
    row.innerHTML = '<a href="watch?v=a">A</a>';
    document.body.append(row);
    run();
    await flush();
    // A heart is solid when its button draws the solid icon; the rows draw icons, not text.
    const filled = () =>
      Array.from(row.querySelectorAll<HTMLButtonElement>("button[data-hearts]"), (button) =>
        button.dataset.icon?.endsWith("-solid") ? "♥" : "♡",
      ).join("");
    assert.equal(filled(), "♥♥♡♡♡");
    Array.from(document.querySelectorAll<HTMLButtonElement>(".fivehearts-pick")).find((pick) => pick.textContent === "fun")!.click();
    await flush();
    assert.equal(filled(), "♥♥♥♡♡");
  } finally {
    dom.window.close();
  }
});

test("the menu opens from the logo and closes on Escape or a click outside", async () => {
  const { dom, run, document } = page(library);
  try {
    run();
    await flush();
    const logo = document.querySelector<HTMLButtonElement>(".fivehearts-logo")!;
    const menu = document.querySelector<HTMLElement>(".fivehearts-menu")!;
    assert.equal(menu.hidden, true);
    logo.click();
    await flush();
    assert.equal(menu.hidden, false);
    logo.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    assert.equal(menu.hidden, true);
    logo.click();
    document.body.click();
    await flush();
    assert.equal(menu.hidden, true);
    logo.click();
    const stops = document.body.appendChild(document.createElement("button"));
    stops.addEventListener("click", (event) => event.stopPropagation());
    stops.click();
    await flush();
    assert.equal(menu.hidden, true);
  } finally {
    dom.window.close();
  }
});

test("delete asks first and removes only that category", async () => {
  const { dom, run, saved, document } = page(library);
  try {
    let answer = false;
    dom.window.confirm = () => answer;
    run();
    await flush();
    press(document, "Delete fun");
    await flush();
    assert.deepEqual(saved(), library);
    answer = true;
    press(document, "Delete fun");
    await flush();
    assert.deepEqual(saved()!.categories, ["slow"]);
  } finally {
    dom.window.close();
  }
});

test("deleting keeps what another tab saved while the question was open", async () => {
  const { dom, run, saved, document } = page(library);
  try {
    dom.window.confirm = () => {
      dom.window.localStorage.setItem(KEY, JSON.stringify({ ...library, ratings: { ...library.ratings, d: { slow: 5 } } }));
      return true;
    };
    run();
    await flush();
    press(document, "Delete fun");
    await flush();
    assert.deepEqual(saved()!.ratings, { a: { overall: 2 }, c: { slow: 4 }, d: { slow: 5 } });
  } finally {
    dom.window.close();
  }
});
