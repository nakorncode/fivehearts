import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDuration, formatPlays, parseDuration, parsePlays, songFromListData, songFromQueueData } from "../src/songs.ts";
import { filterRows, nextSort, sortRows, type Row } from "../src/table.ts";
import { albumRun, listData, queueData } from "./fixtures.ts";

test("a queue song gives artist, album and time", () => {
  assert.deepEqual(songFromQueueData(queueData("v1", "Sparkle", "RADWIMPS", "Your Name.", "8:58")), {
    videoId: "v1",
    title: "Sparkle",
    artist: "RADWIMPS",
    album: { name: "Your Name.", browseId: "MPREb_1" },
    duration: 538,
    plays: null,
    year: 2016,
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
  return { index, title, hearts, duration, plays: null, year: null, videoId: title, artist: "A", album: null };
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

test("plays are read from the page's wording, and views are not plays", () => {
  assert.equal(parsePlays("3.7B plays"), 3700000000);
  assert.equal(parsePlays("988M plays"), 988000000);
  assert.equal(parsePlays("1.2K plays"), 1200);
  assert.equal(parsePlays("1,234 plays"), 1234);
  assert.equal(parsePlays("9.8M views"), null);
  assert.equal(parsePlays(""), null);
  assert.equal(parsePlays("The 100 Plays Collection"), null);
  const columns = [[{ text: "T" }], [{ text: "Song • A • 5M plays" }], [{ text: "Top 10 Plays" }]];
  assert.equal(songFromListData(listData("one", [columns[0]!, columns[2]!, columns[1]!]))?.plays, 5000000);
  assert.equal(formatPlays(557000000), "557M");
  assert.equal(formatPlays(null), "");
});

test("plays sort most first, with unknown ones last", () => {
  const list = [{ ...row(0, "a", 0, null), plays: 5 }, row(1, "b", 0, null), { ...row(2, "c", 0, null), plays: 9 }];
  assert.deepEqual(nextSort({ key: "index", descending: false }, "plays"), { key: "plays", descending: true });
  assert.equal(titles(sortRows(list, { key: "plays", descending: true })), "cab");
});

test("a video byline gives no year, and unknown years sort last", () => {
  const video = songFromQueueData({ videoId: "v", longBylineText: { runs: [{ text: "A • 370M views • 3.5M likes" }] } });
  assert.equal(video?.year, null);
  const list = [row(0, "a", 0, null), { ...row(1, "b", 0, null), year: 2020 }, { ...row(2, "c", 0, null), year: 2001 }];
  assert.equal(titles(sortRows(list, { key: "year", descending: false })), "cba");
  assert.equal(titles(sortRows(list, { key: "year", descending: true })), "bca");
});
