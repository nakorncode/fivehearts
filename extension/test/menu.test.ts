import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createMenu, type MenuHost } from "../src/menu.ts";
import type { Order } from "../src/play.ts";
import type { TableFilter } from "../src/table-dialog.ts";

type Log = {
  counts: Array<[string, number, number]>;
  plays: Array<[string, number, number, Order]>;
  shows: TableFilter[];
};

// Builds the menu on a fresh page with a host stub that records the count and play arguments.
function setup() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { counts: [], plays: [], shows: [] };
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
    count: (category, lowest, highest) => {
      log.counts.push([category, lowest, highest]);
      return 3;
    },
    play: (category, lowest, highest, order) => {
      log.plays.push([category, lowest, highest, order]);
      return Promise.resolve("Played");
    },
    showSongs: (filter) => {
      log.shows.push(filter);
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
function withMenu(run: (page: ReturnType<typeof setup>) => void): void {
  const page = setup();
  try {
    run(page);
  } finally {
    page.dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

test("the browse entry and the back button have the plain labels", () => {
  withMenu(({ $ }) => {
    assert.equal($(".fivehearts-open-browse").textContent, "Play by hearts ›");
    $(".fivehearts-open-browse").click();
    assert.equal($(".fivehearts-back").textContent, "‹ Back");
  });
});

test("Overall is shown by its name while its value stays overall", () => {
  withMenu(({ $, byText, doc }) => {
    assert.equal(byText(".fivehearts-pick", "Overall").getAttribute("aria-pressed"), "true");
    $(".fivehearts-open-browse").click();
    const option = $<HTMLOptionElement>(".fivehearts-from option");
    assert.equal(option.textContent, "Overall");
    assert.equal(option.value, "overall");
    assert.equal(doc.querySelectorAll(".fivehearts-pick").length, 1);
  });
});

test("Between is the default and passes 1 and 5", () => {
  withMenu(({ $, byText, log }) => {
    $(".fivehearts-open-browse").click();
    assert.equal(byText(".fivehearts-mode", "Between").getAttribute("aria-pressed"), "true");
    assert.equal(byText(".fivehearts-mode", "Exactly").getAttribute("aria-pressed"), "false");
    assert.deepEqual(log.counts.at(-1), ["overall", 1, 5]);
    $(".fivehearts-play").click();
    assert.deepEqual(log.plays.at(-1), ["overall", 1, 5, "shuffle"]);
  });
});

test("Exactly with 3 passes 3 as both bounds", () => {
  withMenu(({ $, byText, log, dom }) => {
    $(".fivehearts-open-browse").click();
    byText(".fivehearts-mode", "Exactly").click();
    assert.equal(byText(".fivehearts-mode", "Exactly").getAttribute("aria-pressed"), "true");
    assert.equal($<HTMLElement>(".fivehearts-exact").closest("label")!.hidden, false);
    assert.equal($<HTMLElement>(".fivehearts-lowest").closest("label")!.hidden, true);
    assert.equal($<HTMLSelectElement>(".fivehearts-exact").value, "5");
    const exact = $<HTMLSelectElement>(".fivehearts-exact");
    exact.value = "3";
    exact.dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(log.counts.at(-1), ["overall", 3, 3]);
    $(".fivehearts-play").click();
    assert.deepEqual(log.plays.at(-1), ["overall", 3, 3, "shuffle"]);
  });
});

test("the sort select starts on shuffle", () => {
  withMenu(({ $ }) => {
    $(".fivehearts-open-browse").click();
    assert.equal($<HTMLSelectElement>(".fivehearts-order").value, "shuffle");
  });
});

test("Show songs opens the table with the category, the bounds and the sort", () => {
  withMenu(({ $, log }) => {
    $(".fivehearts-open-browse").click();
    const songs = $(".fivehearts-show-songs");
    assert.equal(songs.textContent, "Show songs ›");
    songs.click();
    assert.deepEqual(log.shows.at(-1), { category: "overall", lowest: 1, highest: 5, order: "shuffle" });
  });
});

test("the chip shows Overall, then the name of a category that becomes active", () => {
  withMenu(({ $, byText }) => {
    assert.equal($(".fivehearts-chip").textContent, "Overall");
    $(".fivehearts-logo").click();
    $(".fivehearts-create").click();
    byText(".fivehearts-pick", "fun").click();
    assert.equal($(".fivehearts-chip").textContent, "fun");
  });
});
