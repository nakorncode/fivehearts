import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createSyncDialog, formatWhen, songCount, type ConflictInfo } from "../src/sync-dialog.ts";
import type { Library } from "../src/library.ts";
import type { Choice } from "../src/sync-rules.ts";

// A fixed instant, built from local parts so that the expected text does not depend on the time zone.
const CLOUD_TIME = new Date(2026, 11, 14, 9, 5).getTime();
const INFO: ConflictInfo = { localSongs: 12, cloudSongs: 40, cloudTime: CLOUD_TIME, cloudBy: "Desk" };
const BARE: ConflictInfo = { localSongs: 12, cloudSongs: 40, cloudTime: null, cloudBy: null };

// Builds the dialog on a fresh page and always closes the page afterwards.
async function withDialog(
  run: (page: { dom: JSDOM; doc: Document; ask: ReturnType<typeof createSyncDialog>["ask"] }) => void | Promise<void>,
): Promise<void> {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const doc = dom.window.document;
  const dialog = createSyncDialog(doc);
  try {
    await run({ dom, doc, ask: dialog.ask });
  } finally {
    dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

// Clicks the first button that matches the selector.
const click = (doc: Document, selector: string) => doc.querySelector<HTMLButtonElement>(selector)!.click();

// The text of the lines under the heading: the two count lines, not the hints.
const countLines = (doc: Document) =>
  [...doc.querySelectorAll<HTMLElement>("#fivehearts-sync-dialog .fivehearts-sync-panel > p")].map((line) => line.textContent);

test("the three choices come first in order with their labels and hints, then Decide later", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    const buttons = [...doc.querySelectorAll<HTMLButtonElement>("#fivehearts-sync-dialog button")];
    assert.deepEqual(
      buttons.map((button) => button.textContent),
      ["Merge", "Use cloud", "Keep this device", "Decide later"],
    );
    assert.deepEqual(
      buttons.map((button) => button.className),
      ["fivehearts-merge", "fivehearts-use-cloud", "fivehearts-keep-device", "fivehearts-cancel"],
    );
    assert.deepEqual(
      [...doc.querySelectorAll(".fivehearts-sync-hint")].map((hint) => hint.textContent),
      [
        "Keep this device's hearts and add what only the cloud has",
        "Replace this device's hearts with the cloud copy",
        "Replace the cloud copy with this device's hearts",
      ],
    );
    click(doc, ".fivehearts-cancel");
    assert.equal(await answer, null);
  });
});

test("the dialog is a modal role=dialog with the UI class, the id and an aria-label", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    const root = doc.getElementById("fivehearts-sync-dialog")!;
    assert.equal(root.getAttribute("role"), "dialog");
    assert.equal(root.getAttribute("aria-modal"), "true");
    assert.equal(root.getAttribute("aria-label"), "Sync conflict");
    assert.ok(root.classList.contains("fh-ui"));
    assert.equal(root.querySelector("h2")?.textContent, "This device and the cloud both changed");
    click(doc, ".fivehearts-cancel");
    assert.equal(await answer, null);
  });
});

test("the counts line and the saved line show the time and the device when the cloud gives them", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    assert.deepEqual(countLines(doc), ["This device: 12 songs", "Cloud: 40 songs, saved 2026-12-14 09:05 by Desk"]);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});

test("the saved line leaves out the time and the device when the cloud gives neither", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(BARE);
    assert.deepEqual(countLines(doc), ["This device: 12 songs", "Cloud: 40 songs"]);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});

test("the saved line keeps only the part the cloud gives", async () => {
  await withDialog(async ({ doc, ask }) => {
    const timeOnly = ask({ ...BARE, cloudTime: CLOUD_TIME });
    assert.equal(countLines(doc)[1], "Cloud: 40 songs, saved 2026-12-14 09:05");
    click(doc, ".fivehearts-cancel");
    await timeOnly;
    const deviceOnly = ask({ ...BARE, cloudBy: "Laptop" });
    assert.equal(countLines(doc)[1], "Cloud: 40 songs, by Laptop");
    click(doc, ".fivehearts-cancel");
    await deviceOnly;
  });
});

test("each choice button resolves its choice and removes the dialog", async () => {
  const cases: Array<[string, Choice]> = [
    [".fivehearts-merge", "merge"],
    [".fivehearts-use-cloud", "cloud"],
    [".fivehearts-keep-device", "local"],
  ];
  for (const [selector, choice] of cases) {
    await withDialog(async ({ doc, ask }) => {
      const answer = ask(INFO);
      click(doc, selector);
      assert.equal(await answer, choice);
      assert.equal(doc.getElementById("fivehearts-sync-dialog"), null);
      assert.equal(doc.querySelectorAll(".fh-ui[role='dialog']").length, 0);
    });
  }
});

test("Decide later resolves null and removes the dialog", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    click(doc, ".fivehearts-cancel");
    assert.equal(await answer, null);
    assert.equal(doc.getElementById("fivehearts-sync-dialog"), null);
  });
});

test("Escape resolves null and removes the dialog, whether the key comes from inside or outside", async () => {
  await withDialog(async ({ dom, doc, ask }) => {
    const first = ask(INFO);
    doc.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(await first, null);
    assert.equal(doc.getElementById("fivehearts-sync-dialog"), null);

    const second = ask(INFO);
    doc.getElementById("fivehearts-sync-dialog")!.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    assert.equal(await second, null);
    assert.equal(doc.getElementById("fivehearts-sync-dialog"), null);
  });
});

test("a click on the backdrop resolves null and removes the dialog", async () => {
  await withDialog(async ({ dom, doc, ask }) => {
    const answer = ask(INFO);
    const root = doc.getElementById("fivehearts-sync-dialog")!;
    root.dispatchEvent(new dom.window.MouseEvent("mousedown", { bubbles: true }));
    root.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.equal(await answer, null);
    assert.equal(doc.getElementById("fivehearts-sync-dialog"), null);
  });
});

test("a press that begins inside the panel and ends on the backdrop does not close the dialog", async () => {
  await withDialog(async ({ dom, doc, ask }) => {
    const answer = ask(INFO);
    const root = doc.getElementById("fivehearts-sync-dialog")!;
    const heading = root.querySelector("h2")!;
    heading.dispatchEvent(new dom.window.MouseEvent("mousedown", { bubbles: true }));
    root.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.equal(doc.getElementById("fivehearts-sync-dialog") !== null, true);
    click(doc, ".fivehearts-cancel");
    assert.equal(await answer, null);
  });
});

test("nothing is chosen by default and focus starts on Decide later", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    assert.equal(doc.activeElement, doc.querySelector(".fivehearts-cancel"));
    const pressed = doc.querySelectorAll("#fivehearts-sync-dialog [aria-pressed='true']");
    assert.equal(pressed.length, 0);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});

test("focus returns to the element that had it before the dialog opened", async () => {
  await withDialog(async ({ doc, ask }) => {
    const opener = doc.createElement("button");
    doc.body.append(opener);
    opener.focus();
    assert.equal(doc.activeElement, opener);
    const answer = ask(INFO);
    assert.notEqual(doc.activeElement, opener);
    click(doc, ".fivehearts-keep-device");
    assert.equal(await answer, "local");
    assert.equal(doc.activeElement, opener);
  });
});

test("a second ask resolves the first with null and leaves exactly one dialog", async () => {
  await withDialog(async ({ doc, ask }) => {
    const first = ask(INFO);
    const second = ask(BARE);
    assert.equal(await first, null);
    assert.equal(doc.querySelectorAll("#fivehearts-sync-dialog").length, 1);
    assert.deepEqual(countLines(doc), ["This device: 12 songs", "Cloud: 40 songs"]);
    click(doc, ".fivehearts-merge");
    assert.equal(await second, "merge");
    assert.equal(doc.querySelectorAll("#fivehearts-sync-dialog").length, 0);
  });
});

test("songCount counts the songs with a heart of 1 or more in some category", () => {
  const library: Library = {
    version: 1,
    categories: ["fun"],
    ratings: {
      a: { overall: 1 },
      b: { overall: 0, fun: 4 },
      c: { overall: 0, fun: 2 },
    },
  };
  assert.equal(songCount(library), 3);
});

test("songCount is zero for empty ratings and for songs with only invalid values", () => {
  const empty: Library = { version: 1, categories: [], ratings: {} };
  assert.equal(songCount(empty), 0);
  const invalid = {
    version: 1,
    categories: [],
    ratings: {
      d: { overall: 0, fun: -2 },
      e: { overall: Number.NaN },
      f: { overall: "3" },
      g: {},
      h: null,
    },
  } as unknown as Library;
  assert.equal(songCount(invalid), 0);
});

test("formatWhen zero-pads every part of the local time", () => {
  assert.equal(formatWhen(new Date(2026, 0, 5, 9, 4).getTime()), "2026-01-05 09:04");
  assert.equal(formatWhen(new Date(2026, 11, 31, 23, 59).getTime()), "2026-12-31 23:59");
});

test("the saved line leaves out a time that is not a valid date", async () => {
  await withDialog(async ({ doc, ask }) => {
    for (const cloudTime of [Number.NaN, Number.POSITIVE_INFINITY, 1e20]) {
      const answer = ask({ ...BARE, cloudTime, cloudBy: "Desk" });
      assert.equal(countLines(doc)[1], "Cloud: 40 songs, by Desk");
      click(doc, ".fivehearts-cancel");
      await answer;
    }
  });
});

test("songCount is zero when the ratings are not an object", () => {
  assert.equal(songCount({ version: 1, categories: [], ratings: null } as unknown as Library), 0);
});

test("clicks and keys inside the dialog do not reach the page", async () => {
  await withDialog(async ({ dom, doc, ask }) => {
    const answer = ask(INFO);
    const seen: string[] = [];
    for (const type of ["click", "keydown", "keyup"]) {
      doc.body.addEventListener(type, () => seen.push(type));
    }
    const button = doc.querySelector<HTMLButtonElement>(".fivehearts-merge")!;
    button.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "k", bubbles: true }));
    button.dispatchEvent(new dom.window.KeyboardEvent("keyup", { key: "k", bubbles: true }));
    doc.querySelector("h2")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.deepEqual(seen, []);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});

test("the dialog sits above the menu and the table dialog", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask(INFO);
    const css = doc.querySelector("#fivehearts-sync-dialog style")!.textContent!;
    assert.match(css, /#fivehearts-sync-dialog \{[^}]*z-index: 2001/);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});

test("one song is counted in the singular", async () => {
  await withDialog(async ({ doc, ask }) => {
    const answer = ask({ localSongs: 1, cloudSongs: 1, cloudTime: null, cloudBy: null });
    assert.deepEqual(countLines(doc), ["This device: 1 song", "Cloud: 1 song"]);
    click(doc, ".fivehearts-cancel");
    await answer;
  });
});
