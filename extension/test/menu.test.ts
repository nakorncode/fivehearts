import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createMenu, type MenuHost } from "../src/menu.ts";

type Log = {
  // The number of arguments each Show songs click passed to the host; the menu must pass none.
  shows: number[];
  // How many times the host was asked to reset everything.
  resets: number;
  // How many times the host was asked to reset the play counts.
  plays: number;
};

// The menu renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Builds the menu on a fresh page with a host stub that records the Show songs and reset calls.
function setup() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { shows: [], resets: 0, plays: 0 };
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
    resetEverything: () => {
      log.resets += 1;
    },
    resetPlays: () => {
      log.plays += 1;
    },
  };
  const menu = createMenu(host);
  menu.refresh();
  const doc = dom.window.document;
  const $ = <E extends Element = HTMLElement>(selector: string) => doc.querySelector<E>(selector)!;
  const byText = (selector: string, text: string) =>
    Array.from(doc.querySelectorAll<HTMLElement>(selector)).find((el) => el.textContent === text)!;
  return { dom, doc, log, state, menu, $, byText };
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

test("the resets are found in Settings, not in the main list, and there is no Danger entry", async () => {
  await withMenu(async ({ $, doc }) => {
    $(".fivehearts-logo").click();
    await flush();
    assert.equal(doc.querySelector(".fivehearts-reset-plays"), null);
    assert.equal(doc.querySelector(".fivehearts-reset"), null);
    $(".fivehearts-to-settings").click();
    await flush();
    assert.ok(doc.querySelector(".fivehearts-reset-plays"));
    assert.ok(doc.querySelector(".fivehearts-reset"));
    assert.equal(doc.body.textContent?.includes("Danger"), false);
  });
});

test("the reset buttons are red text on the reset class and have no filled background", async () => {
  await withMenu(async ({ $, doc }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    assert.equal($(".fivehearts-reset-plays").className, "fivehearts-item fivehearts-reset fivehearts-reset-plays");
    assert.equal(
      $(".fivehearts-reset:not(.fivehearts-reset-plays)").className,
      "fivehearts-item fivehearts-reset",
    );
    const css = Array.from(doc.head.querySelectorAll("style"))
      .map((style) => style.textContent)
      .join("\n");
    const rule = /\.fivehearts-reset \{([^}]*)\}/.exec(css);
    assert.ok(rule, "the style text has a rule for the reset class");
    assert.match(rule[1], /color: #ff6b6b;/);
    assert.doesNotMatch(rule[1], /background/);
  });
});

test("after Settings ›, the reset everything button exists and a click asks the host to reset", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    const reset = $(".fivehearts-reset:not(.fivehearts-reset-plays)");
    assert.equal(reset.textContent, "Reset everything");
    assert.equal(reset.hasAttribute("disabled"), false);
    reset.click();
    assert.equal(log.resets, 1);
  });
});

test("in Settings, Reset total views calls the host's resetPlays once and not resetEverything", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    $(".fivehearts-reset-plays").click();
    assert.equal(log.plays, 1);
    assert.equal(log.resets, 0);
  });
});

test("after closing and reopening the logo, the main view is shown again", async () => {
  await withMenu(async ({ $, doc }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    assert.ok(doc.querySelector(".fivehearts-reset"));
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-logo").click();
    await flush();
    assert.equal(doc.querySelector(".fivehearts-reset"), null);
    assert.ok(doc.querySelector(".fivehearts-to-settings"));
    assert.ok(doc.querySelector(".fivehearts-show-songs"));
  });
});

test("the status line uses the fivehearts-status class and shows the text the menu sets", async () => {
  await withMenu(async ({ $, doc, menu }) => {
    $(".fivehearts-logo").click();
    await flush();
    menu.status("Exported");
    await flush();
    assert.equal($(".fivehearts-status").textContent, "Exported");
    assert.equal(doc.querySelector("[class*='fivehearts-sync']"), null);
  });
});
