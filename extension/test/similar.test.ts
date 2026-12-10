import { test } from "node:test";
import assert from "node:assert/strict";
import { firstArtist, similarLinks } from "../src/similar.ts";

test("names are encoded and only the first artist is used", () => {
  assert.equal(firstArtist("AiNA THE END, Kiro Akiyama & others"), "AiNA THE END");
  const [map, lastfm, search] = similarLinks("A&B / C?", "RADWIMPS & Toaka");
  assert.equal(map!.url, "https://www.music-map.com/radwimps");
  assert.equal(lastfm!.url, "https://www.last.fm/music/RADWIMPS/_/A%26B+%2F+C%3F");
  assert.equal(new URL(search!.url).searchParams.get("q"), 'songs like "A&B / C?" RADWIMPS');
  assert.match(similarLinks("前前前世", "米津玄師")[0]!.url, /^https:\/\/www\.music-map\.com\/%/);
});

test("no links without a title or an artist", () => {
  assert.deepEqual(similarLinks("", "A"), []);
  assert.deepEqual(similarLinks("T", ""), []);
});

test("a name of only dots gets no address it would be dropped from", () => {
  const labels = (title: string, artist: string) => similarLinks(title, artist).map((link) => link.label);
  assert.deepEqual(labels("..", "A"), ["Artists", "Search"]);
  assert.deepEqual(labels("T", "."), ["Search"]);
});
