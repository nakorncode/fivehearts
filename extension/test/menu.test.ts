import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { GROUP_GAP, createMenu, groupBottom, type MenuHost } from "../src/menu.ts";
import type { IconPreset } from "../src/icons.ts";
import { POPOVER_CLASS, UI_CLASS } from "../src/style.ts";

type Log = {
  // The number of arguments each Show songs click passed to the host; the menu must pass none.
  shows: number[];
  // How many times the host was asked to reset everything.
  resets: number;
  // How many times the host was asked to reset the play counts.
  plays: number;
  // The [category, preset] pairs the host was asked to set.
  icons: Array<[string, string]>;
  // How many times the host was asked to sync now.
  syncs: number;
};

// The menu renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Builds the menu on a fresh page with a host stub that records the Show songs and reset calls.
function setup() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { shows: [], resets: 0, plays: 0, icons: [], syncs: 0 };
  const state: { names: string[]; active: string; icons: Record<string, IconPreset>; sync: string } = {
    names: ["overall"],
    active: "overall",
    icons: {},
    sync: "Sync is off",
  };
  const host: MenuHost = {
    categories: () => state.names,
    active: () => state.active,
    icons: () => state.icons,
    setIcon: (name, preset) => {
      log.icons.push([name, preset]);
      state.icons = { ...state.icons, [name]: preset };
    },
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
    settings: () => ({ askBeforeClear: true }),
    setAskBeforeClear: () => {},
    syncStatus: () => state.sync,
    syncNow: () => {
      log.syncs += 1;
    },
    canReplaceCloud: () => false,
    replaceCloud: () => {},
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

test("the group bottom is 16 px without the player bar and the bar's height plus 16 px with it", () => {
  assert.equal(GROUP_GAP, 16);
  assert.equal(groupBottom(0), 16);
  assert.equal(groupBottom(72), 88);
});

test("the group has no heart buttons, carries the UI class, and its round button shows the solid heart", async () => {
  await withMenu(async ({ $, doc, menu }) => {
    await flush();
    assert.equal(menu.root, doc.getElementById("fivehearts-hearts"));
    assert.ok(menu.root.classList.contains(UI_CLASS));
    assert.equal(menu.root.querySelectorAll("button[data-hearts]").length, 0);
    const logo = $(".fivehearts-logo");
    assert.equal(logo.getAttribute("aria-label"), "Open the fivehearts menu");
    assert.equal(logo.textContent, "");
    assert.equal(logo.querySelector("svg path")?.getAttribute("fill"), "currentColor");
    assert.equal($(".fivehearts-chip").textContent, "Overall");
  });
});

test("the round button shows the active category's icon, and the menu panel carries the popover class", async () => {
  await withMenu(async ({ $, doc, state, menu }) => {
    state.names.push("fun");
    state.icons = { fun: "moon" };
    state.active = "fun";
    menu.refresh();
    await flush();
    const logo = $(".fivehearts-logo");
    // The moon's first path is filled in the solid form.
    assert.equal(logo.querySelector("svg path")?.getAttribute("d")?.startsWith("M19.6 14.6"), true);
    assert.equal(logo.querySelector("svg path")?.getAttribute("fill"), "currentColor");
    $(".fivehearts-logo").click();
    await flush();
    assert.ok(doc.querySelector(`.fivehearts-menu.${POPOVER_CLASS}`));
  });
});

test("choosing a preset from a category row calls setIcon and closes the strip", async () => {
  await withMenu(async ({ $, doc, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-create").click();
    await flush();
    const rows = Array.from(doc.querySelectorAll<HTMLElement>(".fivehearts-row"));
    assert.equal(rows[0]!.querySelector("button.fivehearts-icon-toggle"), null);
    rows[1]!.querySelector<HTMLButtonElement>("button.fivehearts-icon-toggle")!.click();
    await flush();
    assert.equal(rows[1]!.querySelectorAll("button.fivehearts-icon-choice").length, 15);
    rows[1]!.querySelector<HTMLButtonElement>('button[aria-label="Use the moon icon"]')!.click();
    await flush();
    assert.deepEqual(log.icons, [["fun", "moon"]]);
    const after = Array.from(doc.querySelectorAll<HTMLElement>(".fivehearts-row"));
    assert.equal(after[1]!.querySelectorAll("button.fivehearts-icon-choice").length, 0);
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

test("the Settings view shows the Cloud sync title, the sync status and a Sync now button", async () => {
  await withMenu(async ({ $, doc, byText }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    assert.ok(byText(".fivehearts-title", "Cloud sync"));
    assert.equal($(".fivehearts-sync-status").textContent, "Sync is off");
    assert.equal($(".fivehearts-sync-now").textContent, "Sync now");
    assert.equal(doc.querySelector(".fivehearts-sync-now")?.className, "fivehearts-item fivehearts-sync-now");
  });
});

test("the sync status is read from the host on each refresh", async () => {
  await withMenu(async ({ $, state, menu, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    assert.equal($(".fivehearts-sync-status").textContent, "Sync is off");
    state.sync = "Synced 14:30";
    menu.refresh();
    await flush();
    assert.equal($(".fivehearts-sync-status").textContent, "Synced 14:30");
    assert.equal(log.syncs, 0);
  });
});

test("Sync now calls the host's syncNow once and no other host callback", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    $(".fivehearts-sync-now").click();
    assert.equal(log.syncs, 1);
    assert.equal(log.resets, 0);
    assert.equal(log.plays, 0);
    assert.deepEqual(log.shows, []);
    assert.deepEqual(log.icons, []);
  });
});
