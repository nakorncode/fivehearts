import { test } from "node:test";
import assert from "node:assert/strict";
import { songFromQueueData, titleFromListData } from "../src/songs.ts";
import { listData, queueData } from "./fixtures.ts";

test("a queue entry gives title, artist and album", () => {
  assert.deepEqual(songFromQueueData(queueData("abc", "Sparkle", "RADWIMPS", "Your Name", "8:54")), {
    videoId: "abc",
    title: "Sparkle",
    artist: "RADWIMPS",
    album: "Your Name",
  });
});

test("an entry without an album or an id is handled", () => {
  const video = { videoId: "v", title: { runs: [{ text: "T" }] }, longBylineText: { runs: [{ text: "A" }, { text: " • " }, { text: "1M views" }] } };
  assert.equal(songFromQueueData(video)!.album, "");
  assert.equal(songFromQueueData({}), null);
});

test("a list row's title comes from its first column", () => {
  assert.equal(titleFromListData(listData("abc", [[{ text: "Sparkle" }], [{ text: "RADWIMPS" }]])), "Sparkle");
  assert.equal(titleFromListData(undefined), "");
});
