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
  // The value of each sync enable call, in order.
  enables: boolean[];
};

// The menu renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Builds the menu on a fresh page with a host stub that records the Show songs and reset calls.
// With options.sync set, the host reports sync as that value; otherwise storage counts as blocked.
function setup(options: { sync?: boolean } = {}) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { shows: [], resets: 0, plays: 0, enables: [] };
  const state = { names: ["overall"], active: "overall" };
  // The stored sync state; enable writes it, and enabled reads it back.
  const store = { on: options.sync === true };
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
    sync:
      options.sync === undefined
        ? null
        : {
            enabled: () => store.on,
            enable: (on) => {
              log.enables.push(on);
              store.on = on;
            },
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
async function withMenu(
  run: (page: ReturnType<typeof setup>) => void | Promise<void>,
  options: { sync?: boolean } = {},
): Promise<void> {
  const page = setup(options);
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

test("the sync checkbox and Danger are found in Settings, not in the main list, and Reset total views is only in Danger", async () => {
  await withMenu(async ({ $, doc }) => {
    $(".fivehearts-logo").click();
    await flush();
    assert.equal(doc.querySelector(".fivehearts-sync"), null);
    assert.equal(doc.querySelector(".fivehearts-to-danger"), null);
    $(".fivehearts-to-settings").click();
    await flush();
    assert.ok(doc.querySelector(".fivehearts-sync"));
    assert.ok(doc.querySelector(".fivehearts-to-danger"));
    assert.equal(doc.querySelector(".fivehearts-reset-plays"), null);
    $(".fivehearts-to-danger").click();
    await flush();
    assert.ok(doc.querySelector(".fivehearts-reset-plays"));
  });
});

test("after Settings › and Danger ›, the reset button exists and a click asks the host to reset", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    $(".fivehearts-to-danger").click();
    await flush();
    const reset = $(".fivehearts-reset");
    assert.equal(reset.textContent, "Reset everything");
    assert.equal(reset.hasAttribute("disabled"), false);
    reset.click();
    assert.equal(log.resets, 1);
  });
});

test("in Danger, Reset total views calls the host's resetPlays once and not resetEverything", async () => {
  await withMenu(async ({ $, log }) => {
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-to-settings").click();
    await flush();
    $(".fivehearts-to-danger").click();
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
    $(".fivehearts-to-danger").click();
    await flush();
    assert.ok(doc.querySelector(".fivehearts-reset"));
    $(".fivehearts-logo").click();
    await flush();
    $(".fivehearts-logo").click();
    await flush();
    assert.equal(doc.querySelector(".fivehearts-reset"), null);
    assert.equal(doc.querySelector(".fivehearts-sync"), null);
    assert.ok(doc.querySelector(".fivehearts-to-settings"));
    assert.ok(doc.querySelector(".fivehearts-show-songs"));
  });
});

test("the sync checkbox matches the stored state after each change while the menu stays open", async () => {
  await withMenu(
    async ({ $, dom, log, menu }) => {
      $(".fivehearts-logo").click();
      await flush();
      $(".fivehearts-to-settings").click();
      await flush();
      for (const on of [true, false]) {
        const box = $<HTMLInputElement>(".fivehearts-sync");
        box.checked = on;
        box.dispatchEvent(new dom.window.Event("change"));
        await flush();
        // A redraw while the menu stays open must not write the old state back into the checkbox.
        menu.status(on ? "Sync on" : "Sync off");
        await flush();
        assert.equal($<HTMLInputElement>(".fivehearts-sync").checked, on);
      }
      assert.deepEqual(log.enables, [true, false]);
    },
    { sync: false },
  );
});

test("with sync reported on, the reset button is disabled and the hint is shown", async () => {
  await withMenu(
    async ({ $, doc, log }) => {
      $(".fivehearts-logo").click();
      await flush();
      $(".fivehearts-to-settings").click();
      await flush();
      $(".fivehearts-to-danger").click();
      await flush();
      const reset = $(".fivehearts-reset") as HTMLButtonElement;
      assert.equal(reset.disabled, true);
      const hints = Array.from(doc.querySelectorAll(".fivehearts-note")).map((node) => node.textContent);
      assert.ok(hints.includes("Turn off Sync with browser account first."));
      reset.click();
      assert.equal(log.resets, 0);
    },
    { sync: true },
  );
});
