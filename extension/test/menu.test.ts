import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createMenu, type MenuHost } from "../src/menu.ts";

type Log = {
  // The number of arguments each Show songs click passed to the host; the menu must pass none.
  shows: number[];
};

// The menu renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Builds the menu on a fresh page with a host stub that records the Show songs clicks.
function setup() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { shows: [] };
  const state = { names: ["overall"], active: "overall" };
  const host: MenuHost = {
    categories: () => state.names,
    active: () => state.active,
    choose: (name) => {
      state.active = name;
      menu.refresh();
    },
    create: () => {
      state.names.push("fun");
      menu.refresh();
    },
    rename: () => {},
    remove: () => {},
    exportRatings: () => {},
    importText: () => {},
    showSongs: (...args: unknown[]) => {
      log.shows.push(args.length);
    },
    sync: null,
  };
  const menu = createMenu(host);
  menu.refresh();
  const doc = dom.window.document;
  const $ = <E extends Element = HTMLElement>(selector: string) => doc.querySelector<E>(selector)!;
  const byText = (selector: string, text: string) =>
    Array.from(doc.querySelectorAll<HTMLElement>(selector)).find((el) => el.textContent === text)!;
  return { dom, doc, log, state, $, byText };
}

// Runs the check on a fresh menu and always closes the page afterwards.
async function withMenu(run: (page: ReturnType<typeof setup>) => void | Promise<void>): Promise<void> {
  const page = setup();
  try {
    await run(page);
  } finally {
    page.dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

test("the menu lists Show songs and no Play by hearts, Back button or browse panel", async () => {
  await withMenu(async ({ $, doc }) => {
    $(".fivehearts-logo").click();
    await flush();
    assert.equal($(".fivehearts-show-songs").textContent, "Show songs ›");
    assert.equal(doc.querySelector(".fivehearts-open-browse"), null);
    assert.equal(doc.querySelector(".fivehearts-back"), null);
    assert.equal(doc.querySelector(".fivehearts-browse"), null);
    assert.equal(doc.querySelector(".fivehearts-play"), null);
  });
});

test("Overall is shown by its name while its value stays overall", async () => {
  await withMenu(async ({ byText, doc }) => {
    await flush();
    assert.equal(byText(".fivehearts-pick", "Overall").getAttribute("aria-pressed"), "true");
    assert.equal(doc.querySelectorAll(".fivehearts-pick").length, 1);
  });
});

test("Show songs opens the table with no argument, so no filter comes from the menu", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-show-songs").click();
    assert.deepEqual(log.shows, [0]);
  });
});

test("the chip shows Overall, then the name of a category that becomes active", async () => {
  await withMenu(async ({ $, byText }) => {
    await flush();
    assert.equal($(".fivehearts-chip").textContent, "Overall");
    $(".fivehearts-logo").click();
    $(".fivehearts-create").click();
    await flush();
    byText(".fivehearts-pick", "fun").click();
    await flush();
    assert.equal($(".fivehearts-chip").textContent, "fun");
  });
});
