import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { h, render } from "preact";
import { searchUrl, tableRows, type TableRowsProps } from "../src/table-rows.ts";
import type { SongRow, TableSort } from "../src/songtable.ts";
import { lastPlayedText } from "../src/plays.ts";
import { iconElement } from "../src/icons.ts";
import { RATING_CLASS } from "../src/hearts-control.ts";

const COLUMNS: Array<[string, string]> = [
  ["title", "Song"],
  ["artist", "Artist"],
  ["album", "Album"],
  ["plays", "Total played"],
  ["lastPlayed", "Last played"],
  ["category:overall", "Label overall"],
  ["category:fun", "Label fun"],
];

// A row with a title; the title is "" for an untitled row. The song has been played 3 times and never on a date.
function song(i: number, title = `Title ${i}`): SongRow {
  return {
    videoId: `s${i}`,
    title,
    artist: `Artist ${i}`,
    album: `Album ${i}`,
    plays: 3,
    lastPlayed: 0,
    loved: undefined,
    hearts: { overall: 3, fun: 0 },
  };
}

const byTitle: TableSort = { column: "title", direction: "asc" };
// Preact renders in the same tick, but the helper waits one turn anyway, as the table tests do.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Renders the table contents into a fresh jsdom page, runs the check, and always unmounts and closes the page.
async function withTable(
  props: Partial<TableRowsProps>,
  run: (page: { doc: Document; dom: JSDOM; container: Element; calls: Record<string, unknown[]> }) => void | Promise<void>,
): Promise<void> {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const doc = dom.window.document;
  const calls: Record<string, unknown[]> = { sort: [], toggle: [], selectShown: [], rate: [], resizeStart: [], resizeStep: [] };
  const full: TableRowsProps = {
    columns: COLUMNS,
    sort: byTitle,
    rows: [song(0), song(1), song(2)],
    selected: new Set<string>(),
    allShown: false,
    onSort: (column) => calls.sort.push(column),
    onToggle: (videoId, on) => calls.toggle.push([videoId, on]),
    onRate: (videoId, category, level) => calls.rate.push([videoId, category, level]),
    onSelectShown: (on) => calls.selectShown.push(on),
    widthOf: () => 150,
    onResizeStart: (column, clientX) => calls.resizeStart.push([column, clientX]),
    onResizeStep: (column, step) => calls.resizeStep.push([column, step]),
    icons: {},
    ...props,
  };
  const container = doc.createElement("div");
  doc.body.append(container);
  render(h("table", null, tableRows(full)), container);
  await flush();
  try {
    await run({ doc, dom, container, calls });
  } finally {
    render(null, container);
    dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

test("the framework renders a table into a jsdom container, and the rows are in the DOM after a flush", async () => {
  await withTable({}, ({ container }) => {
    assert.ok(container.querySelector("table thead"));
    assert.equal(container.querySelectorAll("table tbody tr").length, 3);
  });
});

test("the header has one sortable button per column, and aria-sort marks only the sorted column", async () => {
  await withTable({ sort: { column: "artist", direction: "desc" } }, ({ container }) => {
    const buttons = Array.from(container.querySelectorAll("thead button"));
    assert.deepEqual(
      buttons.map((button) => button.textContent),
      ["Song", "Artist", "Album", "Total played", "Last played", "Label overall", "Label fun"],
    );
    const sortOf = (text: string) => buttons.find((button) => button.textContent === text)!.closest("th")!.getAttribute("aria-sort");
    assert.equal(sortOf("Artist"), "descending");
    assert.equal(sortOf("Song"), "none");
    assert.equal(sortOf("Album"), "none");
    assert.equal(sortOf("Total played"), "none");
    assert.equal(sortOf("Last played"), "none");
    assert.equal(sortOf("Label overall"), "none");
    assert.equal(sortOf("Label fun"), "none");
  });
});

test("the sorted column is ascending when its direction is asc", async () => {
  await withTable({}, ({ container }) => {
    const songButton = Array.from(container.querySelectorAll("thead button")).find((button) => button.textContent === "Song")!;
    assert.equal(songButton.closest("th")!.getAttribute("aria-sort"), "ascending");
  });
});

// Whether each heart button of a cell is solid, which means its icon has a filled path.
function solidFlags(cell: Element): boolean[] {
  return Array.from(cell.querySelectorAll("button"), (button) => button.querySelector("path")!.getAttribute("fill") === "currentColor");
}

test("a category cell shows five heart icons, solid up to the count and outlined above it, and a zero shows five outlined", async () => {
  const rows: SongRow[] = [
    { ...song(0), hearts: { overall: 3, fun: 0 } },
    { ...song(1), hearts: { overall: 5 } },
  ];
  await withTable({ rows }, ({ container }) => {
    const cell = (index: number, column: number) => container.querySelectorAll("tbody tr")[index].querySelectorAll("td")[column]!;
    // Columns: the checkbox, Song, Artist, Album, Total played, Last played, overall, fun.
    assert.deepEqual(solidFlags(cell(0, 6)), [true, true, true, false, false]);
    assert.deepEqual(solidFlags(cell(0, 7)), [false, false, false, false, false]);
    assert.deepEqual(solidFlags(cell(1, 6)), [true, true, true, true, true]);
    assert.equal(cell(0, 6).querySelectorAll("button").length, 5);
    assert.equal(cell(0, 6).querySelectorAll("svg").length, 5);
    assert.equal(cell(0, 6).textContent, "");
  });
});

test("each heart button draws the icon of its category from the icon map, and Overall always draws the default heart", async () => {
  await withTable({ rows: [song(0)], icons: { fun: "moon" } }, ({ container, doc }) => {
    const cells = container.querySelectorAll("tbody tr")[0].querySelectorAll("td");
    const pathOf = (cell: Element) => cell.querySelector("button")!.querySelector("path")!.getAttribute("d");
    assert.equal(pathOf(cells[7]!), iconElement("moon", false, doc).querySelector("path")!.getAttribute("d"));
    assert.equal(pathOf(cells[6]!), iconElement("heart", false, doc).querySelector("path")!.getAttribute("d"));
  });
});

test("the loved and changed cells show the medium date and short time in a time element, and an empty cell when the date is missing", async () => {
  const loved = 1700000000;
  const rows: SongRow[] = [{ ...song(0), loved, changed: undefined }];
  const columns: Array<[string, string]> = [
    ["title", "Song"],
    ["loved", "Date loved"],
    ["changed", "Last changed"],
    ["category:overall", "Label overall"],
  ];
  await withTable({ rows, columns }, ({ container }) => {
    // Columns: the checkbox, Song, Date loved, Last changed, overall.
    const cells = container.querySelectorAll("tbody tr")[0].querySelectorAll("td");
    const time = cells[2]!.querySelector("time")!;
    assert.equal(time.getAttribute("datetime"), new Date(loved * 1000).toISOString());
    assert.equal(
      time.textContent,
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(loved * 1000)),
    );
    assert.equal(cells[3]!.textContent, "");
    assert.equal(cells[3]!.querySelector("time"), null);
  });
});

test("a click on button n calls onRate with the song, the category and n, and a click on the current count calls it with 0", async () => {
  await withTable({ rows: [song(0)] }, ({ container, calls }) => {
    const button = (label: string) =>
      container.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
    // song(0) has 3 hearts in overall and 0 in fun.
    button("Rate 4 of 5 hearts: Title 0, Label overall").click();
    button("Rate 3 of 5 hearts: Title 0, Label overall").click();
    button("Rate 1 of 5 hearts: Title 0, Label fun").click();
    assert.deepEqual(calls.rate, [
      ["s0", "overall", 4],
      ["s0", "overall", 0],
      ["s0", "fun", 1],
    ]);
  });
});

test("a category named like a song column draws hearts, and a click rates it by the name", async () => {
  for (const name of ["loved", "changed", "plays", "title", "artist", "album", "lastPlayed"]) {
    const rows: SongRow[] = [{ ...song(0), hearts: { [name]: 2 } }];
    const columns: Array<[string, string]> = [
      ["title", "Song"],
      [`category:${name}`, `Label ${name}`],
    ];
    await withTable({ rows, columns }, ({ container, calls }) => {
      const cell = container.querySelectorAll("tbody tr")[0].querySelectorAll("td")[2]!;
      assert.equal(cell.querySelectorAll("button").length, 5, name);
      assert.equal(cell.querySelector("time"), null, name);
      assert.deepEqual(solidFlags(cell), [true, true, false, false, false], name);
      cell.querySelectorAll("button")[3]!.click();
      assert.deepEqual(calls.rate, [["s0", name, 4]], name);
      calls.rate.length = 0;
    });
  }
});

test("a heart button of an untitled row is labelled with the video id", async () => {
  await withTable({ rows: [song(0, "")] }, ({ container }) => {
    const labels = Array.from(container.querySelectorAll("tbody button")).map((button) => button.getAttribute("aria-label"));
    assert.equal(labels[0], "Rate 1 of 5 hearts: s0, Label overall");
    assert.equal(labels[9], "Rate 5 of 5 hearts: s0, Label fun");
  });
});

test("each heart button is labelled with its level, the song title and the category label", async () => {
  await withTable({ rows: [song(0)] }, ({ container }) => {
    const labels = Array.from(container.querySelectorAll("tbody button")).map((button) => button.getAttribute("aria-label"));
    assert.equal(labels.length, 10);
    assert.equal(labels[0], "Rate 1 of 5 hearts: Title 0, Label overall");
    assert.equal(labels[9], "Rate 5 of 5 hearts: Title 0, Label fun");
  });
});

test("the plays cell shows the number, and the last-played cell shows the local date of the last play", async () => {
  const last = 1700000000000;
  const rows: SongRow[] = [{ ...song(0), plays: 7, lastPlayed: last }];
  await withTable({ rows }, ({ container }) => {
    const cells = Array.from(container.querySelectorAll("tbody tr")[0].querySelectorAll("td")).map((td) => td.textContent);
    assert.equal(cells[4], "7");
    assert.equal(cells[5], lastPlayedText(last));
    assert.match(cells[5]!, /^\d{4}-\d{2}-\d{2}$/);
  });
});

test("a song never played shows 0 plays and an empty last-played cell", async () => {
  const rows: SongRow[] = [{ ...song(0), plays: 0, lastPlayed: 0 }];
  await withTable({ rows }, ({ container }) => {
    const cells = Array.from(container.querySelectorAll("tbody tr")[0].querySelectorAll("td")).map((td) => td.textContent);
    assert.equal(cells[4], "0");
    assert.equal(cells[5], "");
  });
});

test("a row checkbox is labelled with the title, or with the video id when the title is empty", async () => {
  await withTable({ rows: [song(0), song(1, "")] }, ({ doc, container }) => {
    assert.ok(doc.querySelector('[aria-label="Select Title 0"]'));
    assert.ok(container.querySelector('[aria-label="Select s1"]'));
  });
});

test("the select-all box is labelled and follows allShown", async () => {
  await withTable({ allShown: true }, ({ container }) => {
    const selectAll = container.querySelector<HTMLInputElement>('thead input[aria-label="Select all shown songs"]');
    assert.ok(selectAll);
    assert.equal(selectAll.checked, true);
  });
});

test("row checkboxes show the selection, and each change reports the video id and the new state", async () => {
  await withTable({ selected: new Set(["s1"]) }, ({ container, dom, calls }) => {
    const boxes = Array.from(container.querySelectorAll<HTMLInputElement>("tbody input"));
    assert.deepEqual(
      boxes.map((box) => box.checked),
      [false, true, false],
    );
    boxes[0].checked = true;
    boxes[0].dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(calls.toggle, [["s0", true]]);
  });
});

test("a header click reports the column, and the select-all change reports the shown state", async () => {
  await withTable({}, ({ container, dom, calls }) => {
    const artist = Array.from(container.querySelectorAll<HTMLButtonElement>("thead button")).find(
      (button) => button.textContent === "Artist",
    )!;
    artist.click();
    assert.deepEqual(calls.sort, ["artist"]);
    const selectAll = container.querySelector<HTMLInputElement>("thead input")!;
    selectAll.checked = true;
    selectAll.dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(calls.selectShown, [true]);
  });
});

test("the title is a play button with the class fh-title-play when a play handler is given, and a click calls it with the video id", async () => {
  const played: string[] = [];
  await withTable({ rows: [song(0)], onPlay: (videoId) => played.push(videoId) }, ({ container }) => {
    const cell = container.querySelector("tbody tr")!.querySelectorAll("td")[1]!;
    const button = cell.querySelector<HTMLButtonElement>("button.fh-title-play");
    assert.ok(button);
    assert.equal(button.getAttribute("type"), "button");
    assert.equal(button.getAttribute("aria-label"), "Play Title 0");
    assert.equal(button.textContent, "Title 0");
    assert.equal(cell.querySelector("a"), null);
    button.click();
    assert.deepEqual(played, ["s0"]);
  });
});

test("an untitled row's play button shows the video id as its text and in its label", async () => {
  await withTable({ rows: [song(0, "")], onPlay: () => {} }, ({ container }) => {
    const button = container.querySelector<HTMLButtonElement>("tbody button.fh-title-play")!;
    assert.equal(button.textContent, "s0");
    assert.equal(button.getAttribute("aria-label"), "Play s0");
  });
});

test("the title is plain text with no button and no link when no play handler is given", async () => {
  await withTable({ rows: [song(0)] }, ({ container }) => {
    const cell = container.querySelector("tbody tr")!.querySelectorAll("td")[1]!;
    assert.equal(cell.textContent, "Title 0");
    assert.equal(cell.querySelector("button"), null);
    assert.equal(cell.querySelector("a"), null);
  });
});

test("no cell of a row links to a watch page, and the artist and the album keep their search links", async () => {
  await withTable({ rows: [song(0)], onPlay: () => {} }, ({ container }) => {
    const hrefs = Array.from(container.querySelectorAll("tbody a"), (link) => link.getAttribute("href"));
    assert.deepEqual(hrefs, [
      "https://music.youtube.com/search?q=Artist%200",
      "https://music.youtube.com/search?q=Album%200",
    ]);
    assert.equal(container.querySelector('a[href*="watch"]'), null);
  });
});

test("each category cell is one span with the class fh-rating that holds its five buttons", async () => {
  await withTable({ rows: [song(0)] }, ({ container }) => {
    const cells = container.querySelectorAll("tbody tr")[0].querySelectorAll("td");
    // Columns: the checkbox, Song, Artist, Album, Total played, Last played, overall, fun.
    for (const index of [6, 7]) {
      const groups = cells[index]!.querySelectorAll(`:scope > span.${RATING_CLASS}`);
      assert.equal(groups.length, 1, `cell ${index}`);
      assert.equal(groups[0]!.tagName, "SPAN");
      assert.equal(groups[0]!.querySelectorAll(":scope > button").length, 5, `cell ${index}`);
    }
  });
});

test("the watch URL is gone and the search URL encodes its value", () => {
  assert.equal(searchUrl("Your Name"), "https://music.youtube.com/search?q=Your%20Name");
  assert.equal(searchUrl("a b&c"), "https://music.youtube.com/search?q=a%20b%26c");
});

test("the artist and the album link to a search for their name, with spaces and non-ASCII encoded", async () => {
  const rows: SongRow[] = [{ ...song(0), artist: "Your Name 前前前世", album: "Ado & 夜" }];
  await withTable({ rows }, ({ container }) => {
    const artist = container.querySelector<HTMLAnchorElement>("tbody td:nth-child(3) a");
    const album = container.querySelector<HTMLAnchorElement>("tbody td:nth-child(4) a");
    assert.equal(artist?.textContent, "Your Name 前前前世");
    assert.equal(
      artist?.getAttribute("href"),
      "https://music.youtube.com/search?q=Your%20Name%20%E5%89%8D%E5%89%8D%E5%89%8D%E4%B8%96",
    );
    assert.equal(artist?.getAttribute("target"), "_blank");
    assert.equal(artist?.getAttribute("rel"), "noopener");
    assert.equal(album?.textContent, "Ado & 夜");
    assert.equal(album?.getAttribute("href"), searchUrl("Ado & 夜"));
    assert.equal(album?.getAttribute("href"), "https://music.youtube.com/search?q=Ado%20%26%20%E5%A4%9C");
  });
});

test("an empty artist or album renders plain text with no link", async () => {
  const rows: SongRow[] = [{ ...song(0), artist: "", album: "" }];
  await withTable({ rows }, ({ container }) => {
    const cells = Array.from(container.querySelectorAll("tbody tr")[0].querySelectorAll("td"));
    assert.equal(cells[2].querySelector("a"), null);
    assert.equal(cells[2].textContent, "");
    assert.equal(cells[3].querySelector("a"), null);
    assert.equal(cells[3].textContent, "");
  });
});

test("a click on a link does not change the row's checkbox or report a toggle", async () => {
  await withTable({ rows: [song(0)] }, ({ container, calls }) => {
    const box = container.querySelector<HTMLInputElement>("tbody input")!;
    const link = container.querySelector<HTMLAnchorElement>("tbody td:nth-child(3) a")!;
    // jsdom does not navigate; the anchor's default action is prevented so the test stays quiet.
    link.addEventListener("click", (event) => event.preventDefault());
    link.click();
    assert.equal(box.checked, false);
    assert.deepEqual(calls.toggle, []);
  });
});

test("the table has a colgroup: a 40 pixel selection column, then each column at its width", async () => {
  await withTable({ widthOf: (column) => (column === "title" ? 300 : 150) }, ({ doc }) => {
    const cols = Array.from(doc.querySelectorAll<HTMLElement>("colgroup col"));
    assert.equal(cols.length, COLUMNS.length + 1);
    assert.equal(cols[0]!.style.width, "40px");
    assert.equal(cols[1]!.style.width, "300px");
    assert.equal(cols[2]!.style.width, "150px");
  });
});

test("each data header has a resize separator with its label, the value range and the vertical orientation", async () => {
  await withTable({ widthOf: () => 180 }, ({ doc }) => {
    const handle = doc.querySelector<HTMLElement>('thead [role="separator"][aria-label="Resize Artist"]')!;
    assert.ok(handle);
    assert.equal(handle.getAttribute("aria-orientation"), "vertical");
    assert.equal(handle.getAttribute("aria-valuenow"), "180");
    assert.equal(handle.getAttribute("aria-valuemin"), "60");
    assert.equal(handle.getAttribute("aria-valuemax"), "1000");
    assert.equal(handle.tabIndex, 0);
    assert.equal(doc.querySelectorAll('thead [role="separator"]').length, COLUMNS.length);
  });
});

test("the header label keeps its text in a span inside the sort button, so the button still reads the label", async () => {
  await withTable({}, ({ doc }) => {
    const button = doc.querySelector<HTMLButtonElement>("thead th:nth-child(2) button")!;
    assert.equal(button.textContent, "Song");
    assert.equal(button.querySelector("span.fivehearts-table-label")?.textContent, "Song");
  });
});

test("the selection column has no resize separator", async () => {
  await withTable({}, ({ doc }) => {
    const firstHead = doc.querySelector("thead th")!;
    assert.equal(firstHead.querySelector('[role="separator"]'), null);
  });
});

test("a pointer press on a resize separator reports its column and the pointer's x position", async () => {
  await withTable({}, ({ doc, dom, calls }) => {
    const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Album"]')!;
    handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 412 }));
    assert.deepEqual(calls.resizeStart, [["album", 412]]);
  });
});

test("a right or middle press on a resize separator starts no resize", async () => {
  await withTable({}, ({ doc, dom, calls }) => {
    const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Album"]')!;
    for (const button of [1, 2]) {
      handle.dispatchEvent(new dom.window.MouseEvent("pointerdown", { bubbles: true, clientX: 412, button }));
    }
    assert.deepEqual(calls.resizeStart, []);
  });
});

test("a header label carries its full text in a title attribute", async () => {
  await withTable({}, ({ doc }) => {
    assert.equal(doc.querySelector("thead th:nth-child(2) .fivehearts-table-label")?.getAttribute("title"), "Song");
  });
});

test("ArrowLeft and ArrowRight on a resize separator report a step of minus and plus 10", async () => {
  await withTable({}, ({ doc, dom, calls }) => {
    const handle = doc.querySelector<HTMLElement>('[aria-label="Resize Artist"]')!;
    handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
    handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" }));
    handle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { bubbles: true, key: "ArrowUp" }));
    assert.deepEqual(calls.resizeStep, [
      ["artist", 10],
      ["artist", -10],
    ]);
  });
});

test("the title, artist and album cells carry their full text in a title attribute, and the others do not", async () => {
  await withTable({ rows: [song(0, "A very long song title that will be cut with an ellipsis")] }, ({ doc }) => {
    const cells = doc.querySelectorAll<HTMLTableCellElement>("tbody tr:first-child td");
    assert.equal(cells[1]!.getAttribute("title"), "A very long song title that will be cut with an ellipsis");
    assert.equal(cells[2]!.getAttribute("title"), "Artist 0");
    assert.equal(cells[3]!.getAttribute("title"), "Album 0");
    assert.equal(cells[4]!.hasAttribute("title"), false);
  });
});
