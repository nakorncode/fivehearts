import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createTableDialog, type TableFilter, type TableHost } from "../src/table-dialog.ts";
import { PAGE_SIZE, sortRows, untitled, type SongRow, type TableSort } from "../src/songtable.ts";
import type { Order } from "../src/play.ts";

type Log = { plays: Array<[string[], Order]>; loads: string[][] };

// A row whose title is "" is untitled; the title is kept as given otherwise.
function song(i: number, title = `Title ${i}`): SongRow {
  return {
    videoId: `s${i}`,
    title,
    artist: `Artist ${i}`,
    album: `Album ${i}`,
    plays: 0,
    lastPlayed: 0,
    loved: undefined,
    hearts: { overall: (i % 5) + 1, fun: 0 },
  };
}

function songs(count: number): SongRow[] {
  return Array.from({ length: count }, (_, i) => song(i));
}

const filter: TableFilter = { category: "overall", lowest: 1, highest: 5 };
const byTitle: TableSort = { column: "title", direction: "asc" };
// The dialog renders through the framework after a change, so a check reads the DOM after one turn.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Mirrors the filter that the real rows() applies: a song counts when its hearts in the category are in range.
function inRange(row: SongRow, f: TableFilter): boolean {
  const hearts = row.hearts[f.category] ?? 0;
  return hearts >= f.lowest && hearts <= f.highest;
}

// Builds the dialog on a fresh page. loadDetails fills in the titles of the source rows, and rows() copies them.
function setup(source: SongRow[]) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { plays: [], loads: [] };
  const host: TableHost = {
    rows: (f) => source.filter((row) => inRange(row, f)).map((row) => ({ ...row })),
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
  const headerNamed = (text: string) =>
    Array.from(doc.querySelectorAll<HTMLButtonElement>("#fivehearts-table thead button")).find((el) => el.textContent === text)!;
  const headerCell = (text: string) => headerNamed(text).closest("th")!;
  const bodyRows = () => Array.from(doc.querySelectorAll<HTMLTableRowElement>("#fivehearts-table tbody tr"));
  // Sets a checkbox and fires the change event the way a user click does.
  const tick = (box: HTMLInputElement, on: boolean) => {
    box.checked = on;
    box.dispatchEvent(new dom.window.Event("change"));
  };
  // Picks an option of a select and fires its change event the way a user does.
  const choose = (select: HTMLSelectElement, value: string) => {
    select.value = value;
    select.dispatchEvent(new dom.window.Event("change"));
  };
  return { dom, doc, host, log, table, $, buttonNamed, headerNamed, headerCell, bodyRows, tick, choose };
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
    assert.deepEqual(heads, ["", "Song", "Artist", "Album", "Plays here", "Last played here", "Label overall", "Label fun"]);
    assert.equal(bodyRows().length, 3);
    // The default sort is Song ascending, so the second row is song 1.
    const cells = Array.from(bodyRows()[1].querySelectorAll("td")).map((td) => td.textContent);
    assert.deepEqual(cells, ["", "Title 1", "Artist 1", "Album 1", "0", "", "♥♥", "-"]);
  });
});

test("the table shows 100 rows at a time, and Previous and Next page through them", async () => {
  await withDialog(songs(250), async ({ table, $, buttonNamed, bodyRows }) => {
    const sorted = sortRows(songs(250), byTitle);
    table.open(filter);
    assert.equal(bodyRows().length, PAGE_SIZE);
    assert.equal($(".fivehearts-table-page").textContent, "Page 1 of 3");
    assert.equal(buttonNamed("Previous").disabled, true);
    buttonNamed("Next").click();
    await flush();
    assert.equal($(".fivehearts-table-page").textContent, "Page 2 of 3");
    assert.equal(bodyRows().length, PAGE_SIZE);
    assert.equal(bodyRows()[0].querySelectorAll("td")[1].textContent, sorted[100].title);
    buttonNamed("Next").click();
    await flush();
    assert.equal(bodyRows().length, 50);
    assert.equal(buttonNamed("Next").disabled, true);
    buttonNamed("Previous").click();
    await flush();
    assert.equal($(".fivehearts-table-page").textContent, "Page 2 of 3");
  });
});

test("select all selects only the page, and checked songs stay checked across pages", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, buttonNamed, tick }) => {
    table.open(filter);
    const selectAll = $<HTMLInputElement>("#fivehearts-table thead input");
    const summary = $(".fivehearts-table-summary");
    assert.equal(summary.textContent, "250 songs, 0 selected");
    tick(selectAll, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 100 selected");
    assert.equal(bodyRows().every((tr) => tr.querySelector("input")!.checked), true);
    assert.equal(selectAll.checked, true);
    buttonNamed("Next").click();
    await flush();
    // Page 2 has no checked rows, so select all is off there.
    assert.equal(selectAll.checked, false);
    assert.equal(summary.textContent, "250 songs, 100 selected");
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 101 selected");
  });
});

test("a header click sorts by that column, a second click reverses it, and aria-sort reports it", async () => {
  await withDialog(songs(3), async ({ table, headerNamed, headerCell, bodyRows }) => {
    table.open(filter);
    const titles = () => bodyRows().map((tr) => tr.querySelectorAll("td")[1].textContent);
    assert.deepEqual(titles(), ["Title 0", "Title 1", "Title 2"]);
    assert.equal(headerCell("Song").getAttribute("aria-sort"), "ascending");
    assert.equal(headerCell("Artist").getAttribute("aria-sort"), "none");
    headerNamed("Song").click();
    await flush();
    assert.deepEqual(titles(), ["Title 2", "Title 1", "Title 0"]);
    assert.equal(headerCell("Song").getAttribute("aria-sort"), "descending");
    headerNamed("Artist").click();
    await flush();
    assert.deepEqual(titles(), ["Title 0", "Title 1", "Title 2"]);
    assert.equal(headerCell("Artist").getAttribute("aria-sort"), "ascending");
    assert.equal(headerCell("Song").getAttribute("aria-sort"), "none");
    headerNamed("Artist").click();
    await flush();
    assert.equal(headerCell("Artist").getAttribute("aria-sort"), "descending");
    assert.deepEqual(titles(), ["Title 2", "Title 1", "Title 0"]);
  });
});

test("sorting keeps the selection", async () => {
  await withDialog(songs(3), async ({ table, $, headerNamed, bodyRows, tick }) => {
    table.open(filter);
    const summary = $(".fivehearts-table-summary");
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(summary.textContent, "3 songs, 1 selected");
    // A second Song click reverses the order, so the checked song moves to the last row.
    headerNamed("Song").click();
    await flush();
    assert.equal(summary.textContent, "3 songs, 1 selected");
    assert.equal(bodyRows()[2].querySelector("input")!.checked, true);
    assert.equal(bodyRows()[0].querySelector("input")!.checked, false);
  });
});

test("the sort starts on Song ascending for a new dialog, and the last sort stays while the page is open", async () => {
  await withDialog(songs(3), async ({ table, host, headerNamed, headerCell }) => {
    table.open(filter);
    assert.equal(headerCell("Song").getAttribute("aria-sort"), "ascending");
    headerNamed("Artist").click();
    headerNamed("Artist").click();
    await flush();
    table.close();
    table.open(filter);
    assert.equal(headerCell("Artist").getAttribute("aria-sort"), "descending");
    table.close();
    const later = createTableDialog(host);
    later.open(filter);
    assert.equal(headerCell("Song").getAttribute("aria-sort"), "ascending");
    assert.equal(headerCell("Artist").getAttribute("aria-sort"), "none");
    later.close();
  });
});

test("changing the Lowest or Highest hearts returns to page 1 and clears the selection", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, buttonNamed, tick, choose }) => {
    table.open(filter);
    const lowest = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Lowest hearts"]');
    const highest = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Highest hearts"]');
    const summary = $(".fivehearts-table-summary");
    const pageText = $(".fivehearts-table-page");
    buttonNamed("Next").click();
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 1 selected");
    // Hearts 3 to 5 keep three of every five songs.
    choose(lowest, "3");
    await flush();
    assert.equal(pageText.textContent, "Page 1 of 2");
    assert.equal(summary.textContent, "150 songs, 0 selected");
    buttonNamed("Next").click();
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    choose(highest, "4");
    await flush();
    assert.equal(pageText.textContent, "Page 1 of 1");
    assert.equal(summary.textContent, "100 songs, 0 selected");
    assert.equal(bodyRows().length, 100);
  });
});

test("changing the category returns to page 1 and clears the selection", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, buttonNamed, tick, choose }) => {
    table.open(filter);
    const category = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Category"]');
    const summary = $(".fivehearts-table-summary");
    const pageText = $(".fivehearts-table-page");
    buttonNamed("Next").click();
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(pageText.textContent, "Page 2 of 3");
    // Every song has 0 hearts in "fun", so no song matches the default range 1 to 5.
    choose(category, "fun");
    await flush();
    assert.equal(pageText.textContent, "Page 1 of 1");
    assert.equal(summary.textContent, "0 songs, 0 selected");
  });
});

test("Play selected plays the checked ids in the sort order, Play all matching plays every row", async () => {
  await withDialog(songs(250), async ({ table, $, log, buttonNamed, tick, bodyRows }) => {
    const sorted = sortRows(songs(250), byTitle).map((row) => row.videoId);
    table.open(filter);
    tick($<HTMLInputElement>("#fivehearts-table thead input"), true);
    await flush();
    buttonNamed("Next").click();
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    buttonNamed("Play selected (101)").click();
    assert.deepEqual(log.plays.at(-1), [sorted.slice(0, 101), "given"]);
    await flush();
    assert.equal($(".fivehearts-table-result").textContent, "Played");
    buttonNamed("Play all matching (250)").click();
    assert.deepEqual(log.plays.at(-1), [sorted, "given"]);
  });
});

test("Play selected follows a reversed sort", async () => {
  await withDialog(songs(3), async ({ table, log, headerNamed, bodyRows, tick, buttonNamed }) => {
    table.open(filter);
    headerNamed("Song").click();
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    tick(bodyRows()[2].querySelector("input")!, true);
    await flush();
    buttonNamed("Play selected (2)").click();
    // Descending: song 2 comes before song 0.
    assert.deepEqual(log.plays.at(-1), [["s2", "s0"], "given"]);
  });
});

test("Play all matching, shuffled plays every matching song once with the order shuffle", async () => {
  await withDialog(songs(250), ({ table, log, buttonNamed }) => {
    const ids = sortRows(songs(250), byTitle).map((row) => row.videoId);
    table.open(filter);
    buttonNamed("Play all matching, shuffled (250)").click();
    const [played, order] = log.plays.at(-1)!;
    assert.equal(order, "shuffle");
    assert.equal(played.length, 250);
    assert.equal(new Set(played).size, 250);
    assert.deepEqual([...played].sort(), [...ids].sort());
  });
});

test("loadDetails gets only the untitled ids of the visible page, then the rows redraw", async () => {
  const source = Array.from({ length: 150 }, (_, i) => song(i, i % 2 === 0 ? "" : `Title ${i}`));
  await withDialog(source, async ({ table, log, doc, buttonNamed }) => {
    const sorted = () => sortRows(source, byTitle);
    const firstPage = untitled(sorted().slice(0, PAGE_SIZE));
    table.open(filter);
    await flush();
    assert.deepEqual(log.loads, [firstPage]);
    assert.ok(doc.querySelector(`[aria-label="Select Fetched ${firstPage[0]}"]`));
    const secondPage = untitled(sorted().slice(PAGE_SIZE));
    buttonNamed("Next").click();
    await flush();
    assert.equal(log.loads.length, 2);
    assert.deepEqual(log.loads[1], secondPage);
    // The fetched titles moved those rows up the sort, so check the source rather than the visible page.
    assert.equal(source.find((row) => row.videoId === secondPage[0])!.title, `Fetched ${secondPage[0]}`);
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
