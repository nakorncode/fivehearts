import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createTableDialog, type TableFilter, type TableHost } from "../src/table-dialog.ts";
import { PAGE_SIZE, type SongRow } from "../src/songtable.ts";
import type { Order } from "../src/play.ts";

type Log = { plays: Array<[string[], Order]>; loads: string[][] };

// A row whose title is "" is untitled; the title is kept as given otherwise.
function song(i: number, title = `Title ${i}`): SongRow {
  return {
    videoId: `s${i}`,
    title,
    artist: `Artist ${i}`,
    album: `Album ${i}`,
    loved: undefined,
    hearts: { overall: i % 5, fun: 0 },
  };
}

function songs(count: number): SongRow[] {
  return Array.from({ length: count }, (_, i) => song(i));
}

const filter: TableFilter = { category: "overall", lowest: 1, highest: 5, order: "title" };
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Builds the dialog on a fresh page. loadDetails fills in the titles of the source rows, and rows() copies them.
function setup(source: SongRow[]) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { plays: [], loads: [] };
  const host: TableHost = {
    rows: () => source.map((row) => ({ ...row })),
    categories: () => ["overall", "fun"],
    label: (name) => `Label ${name}`,
    loadDetails: (videoIds) => {
      log.loads.push(videoIds);
      for (const row of source) {
        if (videoIds.includes(row.videoId)) {
          row.title = `Fetched ${row.videoId}`;
        }
      }
      return Promise.resolve();
    },
    play: (videoIds, order) => {
      log.plays.push([videoIds, order]);
      return Promise.resolve("Played");
    },
  };
  const table = createTableDialog(host);
  const doc = dom.window.document;
  const $ = <E extends Element = HTMLElement>(selector: string) => doc.querySelector<E>(selector)!;
  const buttonNamed = (text: string) =>
    Array.from(doc.querySelectorAll<HTMLButtonElement>("#fivehearts-table button")).find((el) => el.textContent === text)!;
  const bodyRows = () => Array.from(doc.querySelectorAll<HTMLTableRowElement>("#fivehearts-table tbody tr"));
  // Sets a checkbox and fires the change event the way a user click does.
  const tick = (box: HTMLInputElement, on: boolean) => {
    box.checked = on;
    box.dispatchEvent(new dom.window.Event("change"));
  };
  return { dom, doc, log, table, $, buttonNamed, bodyRows, tick };
}

// Runs the check on a fresh dialog and always closes the page afterwards.
async function withDialog(source: SongRow[], run: (page: ReturnType<typeof setup>) => void | Promise<void>): Promise<void> {
  const page = setup(source);
  try {
    await run(page);
  } finally {
    page.dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

test("the dialog has its role and label, the header texts, and a row per song", async () => {
  await withDialog(songs(3), ({ table, $, doc, bodyRows }) => {
    table.open(filter);
    const root = $("#fivehearts-table");
    assert.equal(root.getAttribute("role"), "dialog");
    assert.equal(root.getAttribute("aria-modal"), "true");
    assert.equal(root.getAttribute("aria-label"), "Songs");
    assert.equal(root.parentElement, doc.body);
    const heads = Array.from(doc.querySelectorAll("#fivehearts-table th")).map((th) => th.textContent);
    assert.deepEqual(heads, ["", "Song", "Artist", "Album", "Label overall", "Label fun"]);
    assert.equal(bodyRows().length, 3);
    const cells = Array.from(bodyRows()[1].querySelectorAll("td")).map((td) => td.textContent);
    assert.deepEqual(cells, ["", "Title 1", "Artist 1", "Album 1", "♥", "-"]);
  });
});

test("the table shows 100 rows at a time, and Previous and Next page through them", async () => {
  await withDialog(songs(250), ({ table, $, buttonNamed, bodyRows }) => {
    table.open(filter);
    assert.equal(bodyRows().length, PAGE_SIZE);
    assert.equal($(".fivehearts-table-page").textContent, "Page 1 of 3");
    assert.equal(buttonNamed("Previous").disabled, true);
    buttonNamed("Next").click();
    assert.equal($(".fivehearts-table-page").textContent, "Page 2 of 3");
    assert.equal(bodyRows().length, PAGE_SIZE);
    assert.equal(bodyRows()[0].querySelectorAll("td")[1].textContent, "Title 100");
    buttonNamed("Next").click();
    assert.equal(bodyRows().length, 50);
    assert.equal(buttonNamed("Next").disabled, true);
    buttonNamed("Previous").click();
    assert.equal($(".fivehearts-table-page").textContent, "Page 2 of 3");
  });
});

test("select all selects only the page, and checked songs stay checked across pages", async () => {
  await withDialog(songs(250), ({ table, $, bodyRows, buttonNamed, tick }) => {
    table.open(filter);
    const selectAll = $<HTMLInputElement>("#fivehearts-table thead input");
    const summary = $(".fivehearts-table-summary");
    assert.equal(summary.textContent, "250 songs, 0 selected");
    tick(selectAll, true);
    assert.equal(summary.textContent, "250 songs, 100 selected");
    assert.equal(bodyRows().every((tr) => tr.querySelector("input")!.checked), true);
    assert.equal(selectAll.checked, true);
    buttonNamed("Next").click();
    // Page 2 has no checked rows, so select all is off there.
    assert.equal(selectAll.checked, false);
    assert.equal(summary.textContent, "250 songs, 100 selected");
    tick(bodyRows()[0].querySelector("input")!, true);
    assert.equal(summary.textContent, "250 songs, 101 selected");
  });
});

test("Play selected plays the checked ids in table order, Play all matching plays every row", async () => {
  await withDialog(songs(250), async ({ table, $, log, buttonNamed, tick, bodyRows }) => {
    table.open(filter);
    tick($<HTMLInputElement>("#fivehearts-table thead input"), true);
    buttonNamed("Next").click();
    tick(bodyRows()[0].querySelector("input")!, true);
    buttonNamed("Play selected (101)").click();
    const expected = [...songs(101).map((row) => row.videoId)];
    assert.deepEqual(log.plays.at(-1), [expected, "title"]);
    await flush();
    assert.equal($(".fivehearts-table-result").textContent, "Played");
    buttonNamed("Play all matching (250)").click();
    const [ids, order] = log.plays.at(-1)!;
    assert.equal(ids.length, 250);
    assert.equal(order, "title");
  });
});

test("loadDetails gets only the untitled ids of the visible page, then the rows redraw", async () => {
  const source = Array.from({ length: 150 }, (_, i) => song(i, i % 2 === 0 ? "" : `Title ${i}`));
  const firstPage = source.slice(0, 100).filter((row) => row.title === "").map((row) => row.videoId);
  await withDialog(source, async ({ table, log, buttonNamed, bodyRows }) => {
    table.open(filter);
    await flush();
    assert.deepEqual(log.loads, [firstPage]);
    assert.equal(bodyRows()[0].querySelectorAll("td")[1].textContent, "Fetched s0");
    const secondPage = source.slice(100).filter((row) => row.title === "").map((row) => row.videoId);
    buttonNamed("Next").click();
    await flush();
    assert.equal(log.loads.length, 2);
    assert.deepEqual(log.loads[1], secondPage);
    assert.equal(bodyRows()[0].querySelectorAll("td")[1].textContent, "Fetched s100");
  });
});

test("Close and Escape close the dialog and give focus back to the opener", async () => {
  await withDialog(songs(3), async ({ table, doc, dom, buttonNamed }) => {
    const opener = doc.createElement("button");
    doc.body.append(opener);
    opener.focus();
    table.open(filter);
    assert.equal(table.isOpen(), true);
    assert.equal(doc.activeElement, buttonNamed("Close"));
    buttonNamed("Close").dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(table.isOpen(), false);
    assert.equal(doc.getElementById("fivehearts-table"), null);
    assert.equal(doc.activeElement, opener);
    table.open(filter);
    buttonNamed("Close").click();
    assert.equal(table.isOpen(), false);
    assert.equal(doc.getElementById("fivehearts-table"), null);
  });
});

test("clicks and keys in the table do not reach the page", async () => {
  await withDialog(songs(3), ({ table, doc, dom, $ }) => {
    let reached = 0;
    for (const type of ["click", "keydown", "keyup"]) {
      doc.addEventListener(type, () => (reached += 1));
    }
    table.open(filter);
    const box = $<HTMLInputElement>("#fivehearts-table tbody input");
    box.click();
    box.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "a", bubbles: true }));
    box.dispatchEvent(new dom.window.KeyboardEvent("keyup", { key: "a", bubbles: true }));
    assert.equal(reached, 0);
  });
});
