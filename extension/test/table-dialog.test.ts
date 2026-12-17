import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createTableDialog, dropIndex, needsMoreRows, type TableFilter, type TableHost } from "../src/table-dialog.ts";
import { PAGE_SIZE, sortRows, untitled, type SongRow, type TableSort } from "../src/songtable.ts";
import type { Order } from "../src/play.ts";
import { iconElement, type IconPreset } from "../src/icons.ts";
import { COLUMNS_KEY, ORDER_KEY, WIDTHS_KEY } from "../src/table-columns.ts";
import { CONTROL_CSS } from "../src/hearts-control.ts";

type Log = { plays: Array<[string[], Order]>; loads: string[][]; rates: Array<[string, string, number]>; forced: boolean[] };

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

// Mirrors the filter that the real rows() applies: a song counts when its hearts in the category are in range,
// and under All when any category's hearts are.
function inRange(row: SongRow, f: TableFilter): boolean {
  const counts = f.category === null ? Object.values(row.hearts) : [row.hearts[f.category] ?? 0];
  return counts.some((hearts) => hearts >= f.lowest && hearts <= f.highest);
}

// Builds the dialog on a fresh page. loadDetails fills in the titles of the source rows, and rows() copies them.
function setup(source: SongRow[], icons: Record<string, IconPreset> = {}, categories: string[] = ["overall", "fun"]) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const log: Log = { plays: [], loads: [], rates: [], forced: [] };
  const host: TableHost = {
    rows: (f) => source.filter((row) => inRange(row, f)).map((row) => ({ ...row })),
    categories: () => categories,
    label: (name) => `Label ${name}`,
    icons: () => icons,
    rate: (videoId, category, level) => {
      log.rates.push([videoId, category, level]);
    },
    loadDetails: (videoIds, force) => {
      log.loads.push(videoIds);
      if (force) log.forced.push(force);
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
  // Lays the body out as a browser would (1000 pixels of rows in a 400 pixel view), scrolls it to the given
  // offset and fires the scroll event.
  const scrollBody = (top: number) => {
    const area = $<HTMLElement>(".fivehearts-table-scroll");
    Object.defineProperty(area, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(area, "clientHeight", { value: 400, configurable: true });
    Object.defineProperty(area, "scrollTop", { value: top, configurable: true });
    area.dispatchEvent(new dom.window.Event("scroll"));
  };
  return { dom, doc, host, log, table, $, buttonNamed, headerNamed, headerCell, bodyRows, tick, choose, scrollBody };
}

// Installs a memory localStorage for one check, holding the hidden columns and the column order when given, and removes it afterwards.
async function withColumnStorage(
  hidden: string[] | null,
  run: (store: Map<string, string>) => void | Promise<void>,
  order: string[] | null = null,
  widths: Record<string, number> | null = null,
): Promise<void> {
  const store = new Map<string, string>();
  if (hidden !== null) {
    store.set(COLUMNS_KEY, JSON.stringify(hidden));
  }
  if (order !== null) {
    store.set(ORDER_KEY, JSON.stringify(order));
  }
  if (widths !== null) {
    store.set(WIDTHS_KEY, JSON.stringify(widths));
  }
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
    },
    configurable: true,
  });
  try {
    await run(store);
  } finally {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
}

// Runs the check on a fresh dialog and always closes the page afterwards.
async function withDialog(
  source: SongRow[],
  run: (page: ReturnType<typeof setup>) => void | Promise<void>,
  icons: Record<string, IconPreset> = {},
): Promise<void> {
  const page = setup(source, icons);
  try {
    await run(page);
  } finally {
    page.dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

test("needsMoreRows asks for rows only when rows are hidden and the body is within 200 pixels of its end", () => {
  // 1000 pixels of content, 400 visible: the distance to the end is 1000 - (scrollTop + 400).
  assert.equal(needsMoreRows(100, 250, 0, 400, 1000), false, "600 pixels from the end");
  assert.equal(needsMoreRows(100, 250, 399, 400, 1000), false, "201 pixels from the end");
  assert.equal(needsMoreRows(100, 250, 400, 400, 1000), true, "200 pixels from the end");
  assert.equal(needsMoreRows(100, 250, 401, 400, 1000), true, "199 pixels from the end");
  assert.equal(needsMoreRows(100, 250, 600, 400, 1000), true, "at the end");
});

test("needsMoreRows asks for nothing when every row is shown", () => {
  assert.equal(needsMoreRows(250, 250, 600, 400, 1000), false);
  assert.equal(needsMoreRows(300, 250, 600, 400, 1000), false);
  assert.equal(needsMoreRows(0, 0, 0, 0, 0), false);
});

test("the dialog has its role and label, the header texts, and a row per song", async () => {
  await withDialog(songs(3), ({ table, $, doc, bodyRows }) => {
    table.open(filter);
    const root = $("#fivehearts-table");
    assert.equal(root.getAttribute("role"), "dialog");
    assert.equal(root.getAttribute("aria-modal"), "true");
    assert.equal(root.getAttribute("aria-label"), "Songs");
    assert.equal(root.parentElement, doc.body);
    assert.ok(root.querySelector(".fivehearts-table-panel"), "the table sits in a panel");
    const heads = Array.from(doc.querySelectorAll("#fivehearts-table th")).map((th) => th.textContent);
    assert.deepEqual(heads, [
      "",
      "Song",
      "Artist",
      "Album",
      "Total played",
      "Last played",
      "Date loved",
      "Last changed",
      "Label overall",
      "Label fun",
    ]);
    assert.equal(bodyRows().length, 3);
    // The default sort is Song ascending, so the second row is song 1. Its heart cells hold icons, not text.
    const cells = Array.from(bodyRows()[1].querySelectorAll("td")).map((td) => td.textContent);
    assert.deepEqual(cells, ["", "Title 1", "Artist 1", "Album 1", "0", "", "", "", "", ""]);
    assert.deepEqual(solidOf(bodyRows()[1].querySelectorAll("td")[8]!), [true, true, false, false, false]);
  });
});

// Whether each heart button of a cell is solid, which means its icon has a filled path.
function solidOf(cell: Element): boolean[] {
  return Array.from(cell.querySelectorAll("button"), (button) => button.querySelector("path")!.getAttribute("fill") === "currentColor");
}

test("a click on a heart button rates the song through the host and updates its hearts in place, and the row stays", async () => {
  await withDialog(songs(3), async ({ table, log, doc, bodyRows }) => {
    table.open(filter);
    // Song 1 has 2 hearts in overall. A click on the current count sets 0, which is outside the filter 1 to 5.
    doc.querySelector<HTMLButtonElement>('[aria-label="Rate 2 of 5 hearts: Title 1, Label overall"]')!.click();
    await flush();
    assert.deepEqual(log.rates, [["s1", "overall", 0]]);
    assert.equal(bodyRows().length, 3);
    assert.deepEqual(solidOf(bodyRows()[1].querySelectorAll("td")[8]!), [false, false, false, false, false]);
  });
});

test("a category named loved draws its hearts in a heart cell, and a click rates it by the name", async () => {
  const source: SongRow[] = [{ ...song(1), hearts: { overall: 2, loved: 3 } }];
  const page = setup(source, {}, ["overall", "loved"]);
  try {
    page.table.open(filter);
    const headers = Array.from(page.doc.querySelectorAll("#fivehearts-table thead button"), (button) => button.textContent);
    assert.equal(headers.at(-1), "Label loved");
    // Columns: the checkbox, Song, Artist, Album, Total played, Last played, Date loved, Last changed, overall, loved.
    const cells = page.bodyRows()[0].querySelectorAll("td");
    assert.equal(cells[9]!.querySelector("time"), null, "not a date cell");
    assert.deepEqual(solidOf(cells[9]!), [true, true, true, false, false]);
    page.doc.querySelector<HTMLButtonElement>('[aria-label="Rate 4 of 5 hearts: Title 1, Label loved"]')!.click();
    await flush();
    assert.deepEqual(page.log.rates, [["s1", "loved", 4]]);
  } finally {
    page.dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
});

test("a cancelled clear shows the hearts the host kept, and a rate shows the dates the host now holds", async () => {
  const source = songs(3);
  await withDialog(source, async ({ table, host, doc, bodyRows }) => {
    table.open(filter);
    // The host answers as the page does when the owner cancels the confirm: the hearts stay at 2.
    host.rate = () => 2;
    doc.querySelector<HTMLButtonElement>('[aria-label="Rate 2 of 5 hearts: Title 1, Label overall"]')!.click();
    await flush();
    assert.deepEqual(solidOf(bodyRows()[1].querySelectorAll("td")[8]!), [true, true, false, false, false]);
    // A rate that moves the dates shows them in the same row without reopening the table.
    host.rate = () => {
      source[1]!.changed = 1_700_000_000;
      return 4;
    };
    doc.querySelector<HTMLButtonElement>('[aria-label="Rate 4 of 5 hearts: Title 1, Label overall"]')!.click();
    await flush();
    assert.deepEqual(solidOf(bodyRows()[1].querySelectorAll("td")[8]!), [true, true, true, true, false]);
    assert.notEqual(bodyRows()[1].querySelectorAll("td")[7]!.textContent, "");
  });
});

test("the Song column stays shown when storage lists it as hidden, and hidden columns are not drawn", async () => {
  await withColumnStorage(["title", "album", "loved"], async () => {
    await withDialog(songs(3), ({ table, doc, bodyRows }) => {
      table.open(filter);
      const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);
      assert.deepEqual(heads, ["", "Song", "Artist", "Total played", "Last played", "Last changed", "Label overall", "Label fun"]);
      assert.equal(bodyRows()[0].querySelectorAll("td").length, heads.length);
    });
  });
});

test("the Columns button opens a popover with a checkbox per hideable column, and a change saves the choice and redraws", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, buttonNamed, bodyRows }) => {
      table.open(filter);
      assert.equal(doc.querySelector(".fh-popover"), null);
      buttonNamed("Columns").click();
      await flush();
      const popover = doc.querySelector(".fh-popover")!;
      const labels = Array.from(popover.querySelectorAll("label"), (label) => label.textContent);
      assert.deepEqual(labels, ["Artist", "Album", "Total played", "Last played", "Date loved", "Last changed", "Label overall", "Label fun"]);
      const box = (text: string) =>
        Array.from(popover.querySelectorAll("label"))
          .find((label) => label.textContent === text)!
          .querySelector("input")!;
      assert.equal(box("Album").checked, true);
      box("Album").checked = false;
      box("Album").dispatchEvent(new dom.window.Event("change"));
      await flush();
      assert.equal(store.get(COLUMNS_KEY), JSON.stringify(["album"]));
      assert.ok(doc.querySelector(".fh-popover"), "the popover stays open after a change");
      const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);
      assert.equal(heads.includes("Album"), false);
      assert.equal(bodyRows()[0].querySelectorAll("td").length, heads.length);
    });
  });
});

test("Escape closes the popover and keeps the table open, and a click outside the popover closes it", async () => {
  await withColumnStorage(null, async () => {
    await withDialog(songs(3), async ({ table, doc, dom, buttonNamed, bodyRows }) => {
      table.open(filter);
      buttonNamed("Columns").click();
      await flush();
      assert.ok(doc.querySelector(".fh-popover"));
      buttonNamed("Columns").dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await flush();
      assert.equal(doc.querySelector(".fh-popover"), null);
      assert.equal(table.isOpen(), true);
      buttonNamed("Columns").click();
      await flush();
      // A click inside the popover keeps it open.
      doc.querySelector(".fh-popover")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      await flush();
      assert.ok(doc.querySelector(".fh-popover"));
      // A click on a row, outside the popover, closes it.
      bodyRows()[0].querySelector("td:nth-child(2)")!.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      await flush();
      assert.equal(doc.querySelector(".fh-popover"), null);
      assert.equal(table.isOpen(), true);
    });
  });
});

test("the overlay ends at the top of the player bar, and its panel is 96% of the overlay's height", async () => {
  await withDialog(songs(3), ({ table, $ }) => {
    table.open(filter);
    const style = $("#fivehearts-table style").textContent;
    assert.ok(style.includes("#fivehearts-table { position: fixed; inset: 0 0 var(--fh-bar, 0px) 0;"), "the overlay stops above the bar");
    assert.ok(style.includes("height: 96%;"), "the panel is 96% of the overlay");
    assert.equal(style.includes("96vh"), false, "no viewport-height panel");
  });
});

test("the table styles include the shared rating control, and its rating buttons drop the table's own padding and border", async () => {
  await withDialog(songs(3), ({ table, $, doc }) => {
    table.open(filter);
    const style = $("#fivehearts-table style").textContent;
    assert.ok(style.includes(CONTROL_CSS), "the shared control rules");
    assert.ok(style.includes("#fivehearts-table .fh-rating button { padding: 0; border: 0; background: none; }"), "the table's own padding does not widen the groups");
    assert.ok(doc.querySelector("#fivehearts-table .fh-rating button"), "a rating group is drawn");
  });
});

test("a click on a song title plays that song in the given order", async () => {
  await withDialog(songs(3), ({ table, log, bodyRows }) => {
    table.open(filter);
    // Row 1 is song 1 under the default Song sort; the title is the button in the second cell.
    const title = bodyRows()[1].querySelector<HTMLButtonElement>("td:nth-child(2) button")!;
    assert.equal(title.textContent, "Title 1");
    title.click();
    assert.deepEqual(log.plays, [[["s1"], "given"]]);
  });
});

test("the Columns menu has a grip row for each hideable column in the current order, and none for Song", async () => {
  await withColumnStorage(
    null,
    async () => {
      await withDialog(songs(3), async ({ table, doc, buttonNamed }) => {
        table.open(filter);
        buttonNamed("Columns").click();
        await flush();
        const popover = doc.querySelector(".fh-popover")!;
        const grips = Array.from(popover.querySelectorAll(".fh-grip"), (grip) => grip.getAttribute("aria-label"));
        assert.deepEqual(grips, [
          "Move Date loved",
          "Move Artist",
          "Move Album",
          "Move Total played",
          "Move Last played",
          "Move Last changed",
          "Move Label overall",
          "Move Label fun",
        ]);
        assert.equal(doc.querySelector('[aria-label="Move Song"]'), null);
        assert.equal(popover.querySelectorAll(".fivehearts-table-row").length, 8);
      });
    },
    ["loved", "artist"],
  );
});

test("ArrowUp and ArrowDown on a grip move its column one place, save the order, and redraw the header and body", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, buttonNamed, bodyRows }) => {
      table.open(filter);
      buttonNamed("Columns").click();
      await flush();
      const grip = (label: string) => doc.querySelector<HTMLButtonElement>(`[aria-label="Move ${label}"]`)!;
      const press = (target: Element, key: string): KeyboardEvent => {
        const event = new dom.window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        target.dispatchEvent(event);
        return event;
      };
      const headers = () => Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);

      const up = press(grip("Album"), "ArrowUp");
      assert.equal(up.defaultPrevented, true);
      await flush();
      assert.equal(store.get(ORDER_KEY), JSON.stringify(["album", "artist", "plays", "lastPlayed", "loved", "changed", "category:overall", "category:fun"]));
      assert.deepEqual(headers().slice(0, 4), ["", "Song", "Album", "Artist"]);
      // The body draws the album cell of each row in the new place: the third cell after the checkbox and Song.
      assert.equal(bodyRows()[0].querySelectorAll("td")[2]!.textContent, "Album 0");
      assert.equal(bodyRows()[0].querySelectorAll("td").length, headers().length);

      const down = press(grip("Album"), "ArrowDown");
      assert.equal(down.defaultPrevented, true);
      await flush();
      assert.equal(store.get(ORDER_KEY), JSON.stringify(["artist", "album", "plays", "lastPlayed", "loved", "changed", "category:overall", "category:fun"]));
      assert.deepEqual(headers().slice(0, 4), ["", "Song", "Artist", "Album"]);
    });
  });
});

test("Song stays the first header and first data column whatever the saved order says", async () => {
  await withColumnStorage(
    null,
    async () => {
      await withDialog(songs(3), async ({ table, doc, bodyRows }) => {
        table.open(filter);
        const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);
        assert.deepEqual(heads, ["", "Song", "Album", "Label fun", "Artist", "Total played", "Last played", "Date loved", "Last changed", "Label overall"]);
        assert.equal(bodyRows()[0].querySelectorAll("td")[1]!.textContent, "Title 0");
      });
    },
    ["title", "album", "category:fun"],
  );
});

test("dropIndex gives the first row whose midpoint is below the pointer, or the row count when none is", () => {
  assert.equal(dropIndex([10, 30, 50], 5), 0);
  assert.equal(dropIndex([10, 30, 50], 35), 2);
  assert.equal(dropIndex([10, 30, 50], 30), 2, "a pointer on a midpoint is not below it");
  assert.equal(dropIndex([10, 30, 50], 60), 3);
  assert.equal(dropIndex([], 60), 0);
});

test("dragging a grip moves its column to the row under the pointer, and the order is saved on release", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, buttonNamed }) => {
      table.open(filter);
      buttonNamed("Columns").click();
      await flush();
      // Each row is 20 pixels tall, so the midpoints are 10, 30, 50 and so on from the top of the menu.
      const rows = Array.from(doc.querySelectorAll<HTMLElement>(".fh-popover .fivehearts-table-row"));
      rows.forEach((row, index) => {
        row.getBoundingClientRect = () => ({ top: index * 20, bottom: index * 20 + 20, left: 0, right: 0, width: 0, height: 20, x: 0, y: index * 20, toJSON: () => ({}) }) as DOMRect;
      });
      const grip = doc.querySelector<HTMLElement>('[aria-label="Move Artist"]')!;
      grip.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true }));
      // The pointer at 45 is above the midpoint 50 of the third row, so Artist moves to index 2.
      grip.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientY: 45 }));
      await flush();
      assert.equal(store.get(ORDER_KEY), undefined, "nothing is saved while the pointer is down");
      const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);
      assert.deepEqual(heads.slice(0, 4), ["", "Song", "Album", "Total played"]);
      assert.equal(heads[4], "Artist");
      grip.dispatchEvent(new dom.window.MouseEvent("pointerup", { bubbles: true }));
      assert.equal(store.get(ORDER_KEY), JSON.stringify(["album", "plays", "artist", "lastPlayed", "loved", "changed", "category:overall", "category:fun"]));
    });
  });
});

test("a date cell shows the medium date and short time of the date in the filtered category", async () => {
  const source = [{ ...song(0), loved: 1700000000, changed: 1700000100 }];
  await withDialog(source, ({ table, bodyRows }) => {
    table.open(filter);
    const cells = bodyRows()[0].querySelectorAll("td");
    const format = (seconds: number) =>
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(seconds * 1000));
    assert.equal(cells[6]!.querySelector("time")!.textContent, format(1700000000));
    assert.equal(cells[7]!.querySelector("time")!.textContent, format(1700000100));
  });
});

test("the heart icons follow the icon map the host gives", async () => {
  await withDialog(
    songs(3),
    ({ table, doc, bodyRows }) => {
      table.open(filter);
      const cells = bodyRows()[0].querySelectorAll("td");
      const pathOf = (cell: Element) => cell.querySelector("button")!.querySelector("path")!.getAttribute("d");
      assert.equal(pathOf(cells[9]!), iconElement("moon", false, doc).querySelector("path")!.getAttribute("d"));
      assert.equal(pathOf(cells[8]!), iconElement("heart", false, doc).querySelector("path")!.getAttribute("d"));
    },
    { fun: "moon" },
  );
});

test("the table shows the first 100 rows, then 100 more as the body nears its end", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, scrollBody }) => {
    const sorted = sortRows(songs(250), byTitle);
    table.open(filter);
    assert.equal(bodyRows().length, PAGE_SIZE);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 100 of 250");
    // 600 pixels from the end: nothing more is shown.
    scrollBody(0);
    await flush();
    assert.equal(bodyRows().length, 100);
    // 200 pixels from the end: the next batch is shown.
    scrollBody(400);
    await flush();
    assert.equal(bodyRows().length, 200);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 200 of 250");
    assert.equal(bodyRows()[100].querySelectorAll("td")[1].textContent, sorted[100].title);
    // The last batch is cut to the total.
    scrollBody(600);
    await flush();
    assert.equal(bodyRows().length, 250);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 250 of 250");
    // Every row is shown, so a scroll to the end adds nothing.
    scrollBody(600);
    await flush();
    assert.equal(bodyRows().length, 250);
  });
});

test("scrolling near the end adds nothing when every row is already shown", async () => {
  await withDialog(songs(3), async ({ table, $, bodyRows, scrollBody }) => {
    table.open(filter);
    scrollBody(600);
    await flush();
    assert.equal(bodyRows().length, 3);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 3 of 3");
  });
});

test("the scroll listener is removed when the table closes", async () => {
  await withDialog(songs(250), ({ table, $, buttonNamed }) => {
    table.open(filter);
    const area = $<HTMLElement>(".fivehearts-table-scroll");
    const removed: string[] = [];
    const remove = area.removeEventListener.bind(area);
    area.removeEventListener = (type: string, listener: EventListenerOrEventListenerObject, options?: EventListenerOptions | boolean) => {
      removed.push(type);
      remove(type, listener, options);
    };
    buttonNamed("Close").click();
    assert.deepEqual(removed, ["scroll"]);
  });
});

test("select all selects the shown rows, and the rows that come up after a scroll are not selected", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, tick, scrollBody }) => {
    table.open(filter);
    const selectAll = $<HTMLInputElement>("#fivehearts-table thead input");
    const summary = $(".fivehearts-table-summary");
    tick(selectAll, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 100 selected");
    assert.equal(bodyRows().every((tr) => tr.querySelector("input")!.checked), true);
    scrollBody(400);
    await flush();
    assert.equal(bodyRows().length, 200);
    // The second batch is not selected, so select all is off.
    assert.equal(selectAll.checked, false);
    assert.equal(summary.textContent, "250 songs, 100 selected");
    tick(selectAll, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 200 selected");
  });
});

test("a press and release on the backdrop closes the table, and a press inside the panel does not", async () => {
  await withDialog(songs(3), ({ table, $, doc, dom }) => {
    table.open(filter);
    // A press is a mousedown on the element, then a click on it, as a user makes them.
    const press = (target: Element) => {
      target.dispatchEvent(new dom.window.MouseEvent("mousedown", { bubbles: true }));
      target.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    };
    press($("#fivehearts-table .fivehearts-table-panel"));
    assert.equal(table.isOpen(), true);
    assert.ok(doc.getElementById("fivehearts-table"));
    press($("#fivehearts-table"));
    assert.equal(table.isOpen(), false);
    assert.equal(doc.getElementById("fivehearts-table"), null);
  });
});

test("a drag that starts inside the panel and ends on the backdrop does not close the table", async () => {
  await withDialog(songs(3), ({ table, $, dom }) => {
    table.open(filter);
    // The press lands in the panel; the release over the backdrop makes the click's target the backdrop.
    $("#fivehearts-table .fivehearts-table-panel").dispatchEvent(new dom.window.MouseEvent("mousedown", { bubbles: true }));
    $("#fivehearts-table").dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
    assert.equal(table.isOpen(), true);
  });
});

test("a body too short to scroll fills up to the end, one batch at a time", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows }) => {
    table.open(filter);
    // The body is 400 pixels of rows in a 400 pixel view, so it cannot scroll and no scroll event comes.
    const area = $<HTMLElement>(".fivehearts-table-scroll");
    Object.defineProperty(area, "scrollHeight", { value: 400, configurable: true });
    Object.defineProperty(area, "clientHeight", { value: 400, configurable: true });
    for (let turn = 0; turn < 5; turn += 1) {
      await flush();
    }
    assert.equal(bodyRows().length, 250);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 250 of 250");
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

test("the style string draws an up triangle after an ascending header and a down triangle after a descending one", async () => {
  await withDialog(songs(3), ({ table, $ }) => {
    table.open(filter);
    const style = $("#fivehearts-table style").textContent;
    // The triangles use borders with empty content, so the header's accessible name does not change.
    assert.ok(
      style.includes('button::after { content: ""; display: inline-block; margin-left: 6px; vertical-align: middle; border-left: 4px solid transparent; border-right: 4px solid transparent; }'),
      "a shared triangle rule with empty content",
    );
    assert.ok(
      style.includes('#fivehearts-table th[aria-sort="ascending"] button::after { border-bottom: 5px solid currentColor; }'),
      "an up triangle for ascending",
    );
    assert.ok(
      style.includes('#fivehearts-table th[aria-sort="descending"] button::after { border-top: 5px solid currentColor; }'),
      "a down triangle for descending",
    );
  });
});

test("sorting uses every row, not only the shown rows", async () => {
  await withDialog(songs(250), async ({ table, $, headerNamed, bodyRows }) => {
    const last = sortRows(songs(250), { column: "title", direction: "desc" })[0];
    table.open(filter);
    headerNamed("Song").click();
    await flush();
    // The first row of the descending sort is the last song of the ascending sort, which is not among the first 100 rows.
    assert.equal(bodyRows()[0].querySelectorAll("td")[1].textContent, last.title);
    assert.equal($(".fivehearts-table-showing").textContent, "Showing 100 of 250");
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

test("changing the Lowest or Highest hearts shows the first 100 rows again and clears the selection", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, tick, choose, scrollBody }) => {
    table.open(filter);
    const lowest = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Lowest hearts"]');
    const highest = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Highest hearts"]');
    const summary = $(".fivehearts-table-summary");
    const showing = $(".fivehearts-table-showing");
    scrollBody(400);
    await flush();
    assert.equal(bodyRows().length, 200);
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 1 selected");
    // Hearts 3 to 5 keep three of every five songs.
    choose(lowest, "3");
    await flush();
    assert.equal(showing.textContent, "Showing 100 of 150");
    assert.equal(summary.textContent, "150 songs, 0 selected");
    scrollBody(400);
    await flush();
    assert.equal(bodyRows().length, 150);
    // Hearts 3 and 4 keep two of every five songs.
    choose(highest, "4");
    await flush();
    assert.equal(showing.textContent, "Showing 100 of 100");
    assert.equal(summary.textContent, "100 songs, 0 selected");
    assert.equal(bodyRows().length, 100);
  });
});

test("changing the category clears the selection and shows the first 100 rows again", async () => {
  await withDialog(songs(250), async ({ table, $, bodyRows, tick, choose, scrollBody }) => {
    table.open(filter);
    const category = $<HTMLSelectElement>('#fivehearts-table select[aria-label="Category"]');
    const summary = $(".fivehearts-table-summary");
    const showing = $(".fivehearts-table-showing");
    scrollBody(400);
    await flush();
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    assert.equal(summary.textContent, "250 songs, 1 selected");
    // Every song has 0 hearts in "fun", so no song matches the default range 1 to 5.
    choose(category, "fun");
    await flush();
    assert.equal(showing.textContent, "Showing 0 of 0");
    assert.equal(summary.textContent, "0 songs, 0 selected");
  });
});

test("Play selected plays the checked ids in the sort order, and Play all matching plays every row", async () => {
  await withDialog(songs(250), async ({ table, $, log, buttonNamed, tick, bodyRows, scrollBody }) => {
    const sorted = sortRows(songs(250), byTitle).map((row) => row.videoId);
    table.open(filter);
    tick($<HTMLInputElement>("#fivehearts-table thead input"), true);
    await flush();
    scrollBody(400);
    await flush();
    // The 101st row is the first of the second batch.
    tick(bodyRows()[100].querySelector("input")!, true);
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

test("Play selected shuffled plays the checked ids with the shuffle order", async () => {
  await withDialog(songs(3), async ({ table, log, bodyRows, tick, buttonNamed }) => {
    table.open(filter);
    tick(bodyRows()[0].querySelector("input")!, true);
    await flush();
    tick(bodyRows()[2].querySelector("input")!, true);
    await flush();
    buttonNamed("Play selected shuffled (2)").click();
    assert.deepEqual(log.plays.at(-1), [["s0", "s2"], "shuffle"]);
  });
});

test("Play all matching uses every row, even when only 100 are shown", async () => {
  await withDialog(songs(250), ({ table, log, bodyRows, buttonNamed }) => {
    const ids = sortRows(songs(250), byTitle).map((row) => row.videoId);
    table.open(filter);
    assert.equal(bodyRows().length, PAGE_SIZE);
    buttonNamed("Play all matching (250)").click();
    const [played, order] = log.plays.at(-1)!;
    assert.equal(order, "given");
    assert.equal(played.length, 250);
    assert.deepEqual([...played].sort(), [...ids].sort());
  });
});

test("Play all matching shuffled plays every matching song once with the shuffle order", async () => {
  await withDialog(songs(250), ({ table, log, buttonNamed }) => {
    const ids = sortRows(songs(250), byTitle).map((row) => row.videoId);
    table.open(filter);
    buttonNamed("Play all matching shuffled (250)").click();
    const [played, order] = log.plays.at(-1)!;
    assert.equal(order, "shuffle");
    assert.equal(played.length, 250);
    assert.equal(new Set(played).size, 250);
    assert.deepEqual([...played].sort(), [...ids].sort());
  });
});

test("open asks for every untitled row in batches, so a sort finds no untitled row", async () => {
  const source = Array.from({ length: 250 }, (_, i) => ({ ...song(i, ""), plays: i }));
  await withDialog(source, async ({ table, log, headerNamed, bodyRows }) => {
    const ids = untitled(sortRows(source, byTitle));
    table.open(filter);
    await flush();
    await flush();
    assert.deepEqual(log.loads, [ids.slice(0, 100), ids.slice(100, 200), ids.slice(200)]);
    headerNamed("Total played").click();
    await flush();
    assert.ok(bodyRows().every((row) => row.querySelector(".fh-title-play")!.textContent!.startsWith("Fetched ")));
    assert.equal(log.loads.length, 3);
  });
});

test("a load shows how many untitled rows are done, and the note goes when it ends", async () => {
  const source = Array.from({ length: 250 }, (_, i) => song(i, ""));
  await withDialog(source, async ({ table, host, $, doc }) => {
    const release: Array<() => void> = [];
    host.loadDetails = () => new Promise<void>((resolve) => release.push(resolve));
    const note = () => doc.querySelector(".fivehearts-table-loading")?.textContent ?? null;
    table.open(filter);
    await flush();
    assert.equal(note(), "Loading details: 0 of 250");
    release.shift()!();
    await flush();
    assert.equal(note(), "Loading details: 100 of 250");
    release.shift()!();
    await flush();
    release.shift()!();
    await flush();
    assert.equal(note(), null);
  });
});

test("Refresh details asks again for every matching row, titled or not, and says how it went", async () => {
  await withDialog(songs(3), async ({ table, log, host, buttonNamed, $ }) => {
    table.open(filter);
    await flush();
    assert.equal(log.loads.length, 0);
    buttonNamed("Refresh details").click();
    await flush();
    assert.deepEqual([...log.loads[0]!].sort(), ["s0", "s1", "s2"]);
    assert.deepEqual(log.forced, [true]);
    assert.equal($(".fivehearts-table-result").textContent, "Song details refreshed");
    host.loadDetails = () => Promise.reject(new Error("no"));
    buttonNamed("Refresh details").click();
    await flush();
    assert.equal($(".fivehearts-table-result").textContent, "The details could not be refreshed. Try again.");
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

// The width in pixels that the table gives a column, read from its col element by the header label.
function widthOfColumn(doc: Document, label: string): string {
  const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th"));
  const index = heads.findIndex((th) => th.querySelector("button")?.textContent === label);
  return doc.querySelectorAll<HTMLElement>("#fivehearts-table colgroup col")[index]!.style.width;
}

test("a drag of a resize handle changes the column width live, saves once on release, and does not sort or close", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, headerCell, $ }) => {
      table.open(filter);
      await flush();
      const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!;
      handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 100 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 160, buttons: 1 }));
      await flush();
      assert.equal(widthOfColumn(doc, "Artist"), "240px", "the column follows the pointer while the drag runs");
      assert.equal($<HTMLElement>("#fivehearts-table").classList.contains("fivehearts-table-resizing"), true);
      assert.equal(store.get(WIDTHS_KEY), undefined, "nothing is saved while the pointer is down");
      handle.dispatchEvent(new dom.window.MouseEvent("pointerup", { bubbles: true, clientX: 160 }));
      handle.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }));
      await flush();
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ artist: 240 }));
      assert.equal($<HTMLElement>("#fivehearts-table").classList.contains("fivehearts-table-resizing"), false);
      assert.equal(headerCell("Artist").getAttribute("aria-sort"), "none", "the drag does not sort the column");
      assert.equal(headerCell("Song").getAttribute("aria-sort"), "ascending");
      assert.equal(table.isOpen(), true, "the drag does not close the dialog");
    });
  });
});

test("a drag keeps the width between 60 and 1000 pixels, and a release after a cancel saves the width reached", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom }) => {
      table.open(filter);
      await flush();
      const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Album"]')!;
      handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 500 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: -5000, buttons: 1 }));
      await flush();
      assert.equal(widthOfColumn(doc, "Album"), "60px");
      handle.dispatchEvent(new dom.window.MouseEvent("pointercancel", { bubbles: true, clientX: -5000 }));
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ album: 60 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 900, buttons: 1 }));
      await flush();
      assert.equal(widthOfColumn(doc, "Album"), "60px", "a move after the release does not resize");
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ album: 60 }));
    });
  });
});

test("a move with no button held ends a resize whose release was lost", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, $ }) => {
      table.open(filter);
      await flush();
      const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!;
      handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 100 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 130, buttons: 1 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 400, buttons: 0 }));
      await flush();
      assert.equal(widthOfColumn(doc, "Artist"), "210px");
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ artist: 210 }));
      assert.equal($<HTMLElement>("#fivehearts-table").classList.contains("fivehearts-table-resizing"), false);
    });
  });
});

test("Escape during a resize closes the table, keeps the width, and leaves no drag for the next open", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, $ }) => {
      table.open(filter);
      await flush();
      const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!;
      handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 100 }));
      handle.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 130, buttons: 1 }));
      doc.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
      assert.equal(table.isOpen(), false);
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ artist: 210 }));
      table.open(filter);
      await flush();
      assert.equal($<HTMLElement>("#fivehearts-table").classList.contains("fivehearts-table-resizing"), false);
      doc
        .querySelector<HTMLElement>('[aria-label="Resize Artist"]')!
        .dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientX: 400, buttons: 1 }));
      await flush();
      assert.equal(widthOfColumn(doc, "Artist"), "210px");
    });
  });
});

test("ArrowLeft and ArrowRight on a resize handle change the width by 10 and save it", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom }) => {
      table.open(filter);
      await flush();
      const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!;
      handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
      await flush();
      assert.equal(handle.getAttribute("aria-valuenow"), "190");
      assert.equal(widthOfColumn(doc, "Artist"), "190px");
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ artist: 190 }));
      handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" }));
      handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" }));
      await flush();
      assert.equal(handle.getAttribute("aria-valuenow"), "170");
      assert.equal(store.get(WIDTHS_KEY), JSON.stringify({ artist: 170 }));
      assert.equal(table.isOpen(), true);
    });
  });
});

test("reopening the table reads the saved widths, and the table is as wide as its columns", async () => {
  await withColumnStorage(
    null,
    async (store) => {
      await withDialog(songs(3), async ({ table, doc }) => {
        table.open(filter);
        await flush();
        assert.equal(widthOfColumn(doc, "Artist"), "300px");
        // Default widths: 40 for the selection column, then Song 280, Artist 300, Album 180, Total played 110,
        // Last played 160, Date loved 170, Last changed 170, and the two categories at 130 each.
        assert.equal(doc.querySelector<HTMLElement>("#fivehearts-table table")!.style.width, "1670px");
        table.close();
        store.set(WIDTHS_KEY, JSON.stringify({ artist: 222 }));
        table.open(filter);
        await flush();
        assert.equal(widthOfColumn(doc, "Artist"), "222px");
        assert.equal(doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!.getAttribute("aria-valuenow"), "222");
      });
    },
    null,
    { artist: 300 },
  );
});

test("a hidden column keeps its saved width, and shows at that width when it is shown again", async () => {
  await withColumnStorage(
    ["album"],
    async () => {
      await withDialog(songs(3), async ({ table, doc, buttonNamed, tick }) => {
        table.open(filter);
        await flush();
        assert.equal(doc.querySelector('[aria-label="Resize Album"]'), null);
        buttonNamed("Columns").click();
        await flush();
        tick(doc.querySelector<HTMLInputElement>('.fh-popover input[type="checkbox"]:not(:checked)')!, true);
        await flush();
        assert.equal(widthOfColumn(doc, "Album"), "250px");
      });
    },
    null,
    { album: 250 },
  );
});

test("with storage blocked, a width changed by the keyboard stays for this page only", async () => {
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  Object.defineProperty(globalThis, "localStorage", { value: blocked, configurable: true });
  try {
    await withDialog(songs(3), async ({ table, doc, dom }) => {
      table.open(filter);
      await flush();
      doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
      await flush();
      assert.equal(widthOfColumn(doc, "Artist"), "190px");
      table.close();
      table.open(filter);
      await flush();
      assert.equal(widthOfColumn(doc, "Artist"), "190px", "the page keeps the width when storage is blocked");
    });
  } finally {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("Escape during a row drag in the Columns menu ends the drag and saves the order once", async () => {
  await withColumnStorage(null, async (store) => {
    await withDialog(songs(3), async ({ table, doc, dom, buttonNamed }) => {
      table.open(filter);
      buttonNamed("Columns").click();
      await flush();
      const grip = doc.querySelector<HTMLElement>('[aria-label="Move Artist"]')!;
      grip.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true }));
      doc.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "Escape" }));
      await flush();
      assert.equal(table.isOpen(), true);
      const saved = store.get(ORDER_KEY);
      assert.ok(saved !== undefined);
      // With the drag over, a later move changes nothing.
      doc.querySelector("#fivehearts-table")!.dispatchEvent(new dom.window.MouseEvent("pointermove", { bubbles: true, clientY: 500 }));
      doc.querySelector("#fivehearts-table")!.dispatchEvent(new dom.window.MouseEvent("pointerup", { bubbles: true }));
      await flush();
      const heads = Array.from(doc.querySelectorAll("#fivehearts-table thead th")).map((th) => th.textContent);
      assert.equal(heads[2], "Artist");
      assert.equal(store.get(ORDER_KEY), saved);
    });
  });
});
