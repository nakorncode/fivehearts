import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { h, render } from "preact";
import { searchUrl, tableRows, type TableRowsProps, watchUrl } from "../src/table-rows.ts";
import type { SongRow, TableSort } from "../src/songtable.ts";
import { lastPlayedText } from "../src/plays.ts";

const COLUMNS: Array<[string, string]> = [
  ["title", "Song"],
  ["artist", "Artist"],
  ["album", "Album"],
  ["plays", "Plays here"],
  ["lastPlayed", "Last played here"],
  ["overall", "Label overall"],
  ["fun", "Label fun"],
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
  const calls: Record<string, unknown[]> = { sort: [], toggle: [], selectPage: [], rate: [] };
  const full: TableRowsProps = {
    columns: COLUMNS,
    sort: byTitle,
    rows: [song(0), song(1), song(2)],
    selected: new Set<string>(),
    allOnPage: false,
    onSort: (column) => calls.sort.push(column),
    onToggle: (videoId, on) => calls.toggle.push([videoId, on]),
    onRate: (videoId, category, level) => calls.rate.push([videoId, category, level]),
    onSelectPage: (on) => calls.selectPage.push(on),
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
      ["Song", "Artist", "Album", "Plays here", "Last played here", "Label overall", "Label fun"],
    );
    const sortOf = (text: string) => buttons.find((button) => button.textContent === text)!.closest("th")!.getAttribute("aria-sort");
    assert.equal(sortOf("Artist"), "descending");
    assert.equal(sortOf("Song"), "none");
    assert.equal(sortOf("Album"), "none");
    assert.equal(sortOf("Plays here"), "none");
    assert.equal(sortOf("Last played here"), "none");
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

test("a category cell shows five hearts, filled for the count and outlined for the rest, and a zero shows five outlined", async () => {
  const rows: SongRow[] = [
    { ...song(0), hearts: { overall: 3, fun: 0 } },
    { ...song(1), hearts: { overall: 5 } },
  ];
  await withTable({ rows }, ({ container }) => {
    const cells = (index: number) =>
      Array.from(container.querySelectorAll("tbody tr")[index].querySelectorAll("td")).map((td) => td.textContent);
    assert.deepEqual(cells(0), ["", "Title 0", "Artist 0", "Album 0", "3", "", "♥♥♥♡♡", "♡♡♡♡♡"]);
    assert.deepEqual(cells(1), ["", "Title 1", "Artist 1", "Album 1", "3", "", "♥♥♥♥♥", "♡♡♡♡♡"]);
    const buttons = container.querySelectorAll("tbody tr")[0].querySelectorAll("td")[6].querySelectorAll("button");
    assert.equal(buttons.length, 5);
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

test("the select-all box is labelled and follows allOnPage", async () => {
  await withTable({ allOnPage: true }, ({ container }) => {
    const selectAll = container.querySelector<HTMLInputElement>('thead input[aria-label="Select all on this page"]');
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

test("a header click reports the column, and the select-all change reports the page state", async () => {
  await withTable({}, ({ container, dom, calls }) => {
    const artist = Array.from(container.querySelectorAll<HTMLButtonElement>("thead button")).find(
      (button) => button.textContent === "Artist",
    )!;
    artist.click();
    assert.deepEqual(calls.sort, ["artist"]);
    const selectAll = container.querySelector<HTMLInputElement>("thead input")!;
    selectAll.checked = true;
    selectAll.dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(calls.selectPage, [true]);
  });
});

test("the title is a link to the watch page of its video id, opening in a new tab with rel noopener", async () => {
  await withTable({ rows: [song(0)] }, ({ container }) => {
    const link = container.querySelector<HTMLAnchorElement>("tbody td:nth-child(2) a");
    assert.ok(link);
    assert.equal(link.textContent, "Title 0");
    assert.equal(link.getAttribute("href"), "https://music.youtube.com/watch?v=s0");
    assert.equal(link.getAttribute("target"), "_blank");
    assert.equal(link.getAttribute("rel"), "noopener");
  });
});

test("the watch URL and the search URL encode their values", () => {
  assert.equal(watchUrl("aaaaaaaaaaa"), "https://music.youtube.com/watch?v=aaaaaaaaaaa");
  assert.equal(watchUrl("a b&c"), "https://music.youtube.com/watch?v=a%20b%26c");
  assert.equal(searchUrl("Your Name"), "https://music.youtube.com/search?q=Your%20Name");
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
    const link = container.querySelector<HTMLAnchorElement>("tbody td:nth-child(2) a")!;
    // jsdom does not navigate; the anchor's default action is prevented so the test stays quiet.
    link.addEventListener("click", (event) => event.preventDefault());
    link.click();
    assert.equal(box.checked, false);
    assert.deepEqual(calls.toggle, []);
  });
});
