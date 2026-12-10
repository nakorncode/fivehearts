import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { JSDOM } from "jsdom";
import { build } from "../build.ts";
import { ratedCount, removeCategory } from "../src/library.ts";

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
    url: "https://music.youtube.com/",
    runScripts: "outside-only",
  });
  if (stored) {
    dom.window.localStorage.setItem(KEY, JSON.stringify(stored));
  }
  const run = () => dom.window.eval(fs.readFileSync(path.join(outDir, "content.js"), "utf8"));
  const saved = () => JSON.parse(dom.window.localStorage.getItem(KEY) ?? "null") as typeof library | null;
  return { dom, run, saved, document: dom.window.document };
}

test("Remove category asks first", () => {
  const { dom, run, saved, document } = page(library);
  try {
    dom.window.localStorage.setItem("fivehearts.category.v1", "fun");
    let answer = false;
    dom.window.confirm = () => answer;
    run();
    const remove = document.querySelector<HTMLButtonElement>(".fivehearts-remove-category")!;
    remove.click();
    assert.deepEqual(saved(), library);
    answer = true;
    remove.click();
    assert.deepEqual(saved()!.categories, ["slow"]);
  } finally {
    dom.window.close();
  }
});

test("removing keeps what another tab saved while the question was open", () => {
  const { dom, run, saved, document } = page(library);
  try {
    dom.window.localStorage.setItem("fivehearts.category.v1", "fun");
    dom.window.confirm = () => {
      dom.window.localStorage.setItem(KEY, JSON.stringify({ ...library, ratings: { ...library.ratings, d: { slow: 5 } } }));
      return true;
    };
    run();
    document.querySelector<HTMLButtonElement>(".fivehearts-remove-category")!.click();
    assert.deepEqual(saved()!.ratings, { a: { overall: 2 }, c: { slow: 4 }, d: { slow: 5 } });
  } finally {
    dom.window.close();
  }
});

test("the suggestion box leaves when another tab adds a category", () => {
  const { dom, run, document } = page(null);
  try {
    run();
    dom.window.localStorage.setItem(KEY, JSON.stringify(library));
    dom.window.dispatchEvent(new dom.window.StorageEvent("storage", { key: KEY }));
    assert.equal(document.querySelector("#fivehearts-presets"), null);
  } finally {
    dom.window.close();
  }
});

test("the suggestion box adds the ticked categories once", () => {
  const { dom, run, saved, document } = page(null);
  try {
    run();
    const box = document.querySelector("#fivehearts-presets")!;
    box.querySelector<HTMLInputElement>('input[value="slow"]')!.checked = false;
    box.querySelector("button")!.click();
    assert.deepEqual(saved()!.categories, ["fun", "deep meaning", "focus"]);
    assert.equal(document.querySelector("#fivehearts-presets"), null);
    assert.equal(dom.window.localStorage.getItem("fivehearts.presets.v1"), "answered");
  } finally {
    dom.window.close();
  }
});
