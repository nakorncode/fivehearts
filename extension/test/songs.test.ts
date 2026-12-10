import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, parseDuration, songFromListData, songFromQueueData } from "../src/songs.ts";
import { filterRows, nextSort, sortRows, type Row } from "../src/table.ts";
import { albumRun, listData, queueData } from "./fixtures.ts";

test("a queue song gives artist, album and time", () => {
  assert.deepEqual(songFromQueueData(queueData("v1", "Sparkle", "RADWIMPS", "Your Name.", "8:58")), {
    videoId: "v1",
    title: "Sparkle",
    artist: "RADWIMPS",
    album: { name: "Your Name.", browseId: "MPREb_1" },
    duration: 538,
  });
});

test("a search row drops the kind from the artist and finds the album column", () => {
  const song = songFromListData(
    listData("v2", [[{ text: "Sparkle" }], [{ text: "Song" }, { text: " • " }, { text: "RADWIMPS" }, { text: " • " }, { text: "557M plays" }], [albumRun("Your Name.")]]),
  );
  assert.equal(song?.artist, "RADWIMPS");
  assert.equal(song?.album?.name, "Your Name.");
  assert.equal(song?.duration, null);
});

test("a search row in another language still names the artist", () => {
  const artist = {
    text: "RADWIMPS",
    navigationEndpoint: {
      browseEndpoint: {
        browseId: "UC1",
        browseEndpointContextSupportedConfigs: { browseEndpointContextMusicConfig: { pageType: "MUSIC_PAGE_TYPE_ARTIST" } },
      },
    },
  };
  const song = songFromListData(listData("v3", [[{ text: "Sparkle" }], [{ text: "Titre" }, { text: " • " }, artist]]));
  assert.equal(song?.artist, "RADWIMPS");
});

test("data without a video id is not a song", () => {
  assert.equal(songFromListData({}), null);
  assert.equal(songFromQueueData(undefined), null);
});

test("durations round trip", () => {
  assert.equal(parseDuration("1:02:03"), 3723);
  assert.equal(parseDuration("live"), null);
  assert.equal(formatDuration(3723), "1:02:03");
  assert.equal(formatDuration(65), "1:05");
  assert.equal(formatDuration(null), "");
});

function row(index: number, title: string, hearts: number, duration: number | null): Row {
  return { index, title, hearts, duration, videoId: title, artist: "A", album: null };
}

const rows = [row(0, "b", 2, null), row(1, "a", 5, 100), row(2, "c", 0, 50)];
const titles = (list: Row[]) => list.map((item) => item.title).join("");

test("sorting keeps missing values last in both directions", () => {
  assert.equal(titles(sortRows(rows, { key: "title", descending: false })), "abc");
  assert.equal(titles(sortRows(rows, { key: "hearts", descending: true })), "abc");
  assert.equal(titles(sortRows(rows, { key: "duration", descending: false })), "cab");
  assert.equal(titles(sortRows(rows, { key: "duration", descending: true })), "acb");
});

test("filtering combines text and hearts", () => {
  assert.equal(titles(filterRows(rows, "", "rated")), "ba");
  assert.equal(titles(filterRows(rows, "C", "all")), "c");
});

test("a second click on a header turns the order round", () => {
  assert.deepEqual(nextSort({ key: "index", descending: false }, "hearts"), { key: "hearts", descending: true });
  assert.deepEqual(nextSort({ key: "title", descending: false }, "title"), { key: "title", descending: true });
});
