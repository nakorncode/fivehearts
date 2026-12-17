import { test } from "node:test";
import assert from "node:assert/strict";
import { setHearts, setLoved, emptyLibrary, selectSongs } from "../src/library.ts";
import { fetchEntries, playChoices, playEntries, sortEntries, type AppQueue } from "../src/play.ts";
import { queueData } from "./fixtures.ts";

const choice = (videoId: string, loved?: number) => ({ videoId, loved });

function fakeApp(bad: string[] = [], existing: string[] = []) {
  let items = existing.slice();
  let selected = existing.length - 1;
  let started = "";
  const app: AppQueue = {
    fetch: async (ids) => {
      if (ids.some((id) => bad.includes(id))) {
        throw new Error("bad id");
      }
      return ids.map((id) => ({ playlistPanelVideoRenderer: queueData(id, `T ${id}`, "A", "X", "1:00") }));
    },
    start: (id) => {
      started = id;
      items = [...existing, id, "radio"];
      selected = existing.length;
    },
    state: () => ({ ids: items, selected, suggestions: 1, nextItemId: 9 }),
    playing: () => started,
    dispatch: ({ type, payload }) => {
      if (type === "REMOVE_ITEM") {
        const index = payload as number;
        items.splice(index, 1);
        selected -= index < selected ? 1 : 0;
      } else if (type === "SET_INDEX") {
        selected = payload as number;
      } else {
        const add = payload as { index: number; items: Array<{ playlistPanelVideoRenderer: { videoId: string } }> };
        items.splice(add.index, 0, ...add.items.map((item) => item.playlistPanelVideoRenderer.videoId));
      }
    },
  };
  return { app, queue: () => items };
}

test("the selection holds the category's songs within the hearts range", () => {
  let library = emptyLibrary();
  for (const [id, hearts] of [["a", 1], ["b", 3], ["c", 5]] as const) {
    library = setHearts(library, id, "overall", hearts);
  }
  library = setLoved(setHearts(library, "d", "slow", 3), "d", "slow", 7);
  assert.deepEqual(selectSongs(library, "overall", 2, 4).map((song) => song.videoId), ["b"]);
  assert.deepEqual(selectSongs(library, "overall", 3, 5).map((song) => song.videoId), ["b", "c"]);
  assert.deepEqual(selectSongs(library, "slow", 1, 5), [choice("d", 7)]);
  assert.deepEqual(selectSongs(library, "overall", 5, 1), []);
});

test("the shuffle order plays every song once, in the order the random function gives", () => {
  const song = (videoId: string) => ({ videoId, title: "", artist: "", album: "" });
  const songs = [song("1"), song("2"), song("3")];
  assert.equal(sortEntries(songs, "shuffle", () => 0).map((entry) => entry.videoId).join(""), "231");
});

test("the given order returns the songs in the order they were asked for", () => {
  const song = (videoId: string) => ({ videoId, title: "", artist: "", album: "" });
  const songs = [song("1"), song("2"), song("3")];
  assert.equal(sortEntries(songs, "given").map((entry) => entry.videoId).join(""), "123");
});

test("a bad id is skipped and counted", async () => {
  const { app } = fakeApp(["b"]);
  const { entries, missing } = await fetchEntries(app, ["a", "b", "c"].map((id) => choice(id)));
  assert.deepEqual(entries.map((entry) => entry.videoId), ["a", "c"]);
  assert.equal(missing, 1);
});

test("the songs replace an existing queue, in order", async () => {
  const { app, queue } = fakeApp([], ["old1", "old2"]);
  const { entries } = await fetchEntries(app, ["a", "b", "c"].map((id) => choice(id)));
  await playEntries(app, entries, async () => {});
  assert.deepEqual(queue(), ["a", "b", "c"]);
});

// Seen on the live site: the app can leave the selected index pointing past its new queue.
test("a stale selected index does not stop the queue from being built", async () => {
  const { app, queue } = fakeApp();
  let selected = 1;
  const stale: AppQueue = {
    ...app,
    state: () => ({ ...app.state(), ids: queue(), selected }),
    dispatch: (action) => {
      if (action.type === "SET_INDEX") {
        selected = action.payload as number;
      }
      app.dispatch(action);
    },
  };
  const { entries } = await fetchEntries(app, ["a", "b"].map((id) => choice(id)));
  await playEntries(stale, entries, async () => {});
  assert.deepEqual(queue(), ["a", "b"]);
  assert.equal(selected, 0);
});

test("a total failure changes nothing and says so", async () => {
  const { app, queue } = fakeApp(["a"], ["old"]);
  assert.equal(await playChoices(app, [choice("a")], "given"), "None of these songs could be loaded.");
  assert.deepEqual(queue(), ["old"]);
  assert.match(await playChoices(null, [choice("a")], "given"), /changed/);
});

test("many gone songs in a large selection do not stop the rest, but no answer at all does", async () => {
  const choices = Array.from({ length: 1500 }, (_, index) => choice(`s${index}`));
  const gone = Array.from({ length: 15 }, (_, index) => `s${index * 100}`);
  const { entries, missing } = await fetchEntries(fakeApp(gone).app, choices);
  assert.equal(entries.length, 1485);
  assert.equal(missing, 15);
  const silent: AppQueue = { ...fakeApp().app, fetch: async () => Promise.reject(new Error("offline")) };
  await assert.rejects(fetchEntries(silent, choices), /did not answer/);
});

test("the fetched entries go to onFetched once, and the message is unchanged", async () => {
  const { app, queue } = fakeApp();
  const seen: Array<{ videoId: string; title: string; artist: string; album: string }>[] = [];
  const message = await playChoices(app, [choice("a"), choice("b")], "given", (entries) => {
    seen.push(entries.map(({ videoId, title, artist, album }) => ({ videoId, title, artist, album })));
  });
  assert.equal(message, "Playing 2 songs");
  assert.deepEqual(queue(), ["a", "b"]);
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0], [
    { videoId: "a", title: "T a", artist: "A", album: "X" },
    { videoId: "b", title: "T b", artist: "A", album: "X" },
  ]);
});

test("an entry answered under another id keeps the date of the song asked for", async () => {
  const app: AppQueue = { ...fakeApp().app, fetch: async () => [{ playlistPanelVideoRenderer: queueData("other", "T", "A", "X", "1:00") }] };
  const { entries } = await fetchEntries(app, [choice("asked", 7)]);
  assert.equal(entries[0]?.loved, 7);
});

test("an entry answered under another id carries the id that was asked for, and keeps its own videoId", async () => {
  const app: AppQueue = { ...fakeApp().app, fetch: async () => [{ playlistPanelVideoRenderer: queueData("other", "T", "A", "X", "1:00") }] };
  const seen: Array<{ videoId: string; asked: string }> = [];
  await playChoices(app, [choice("asked")], "given", (entries) => {
    seen.push(...entries.map(({ videoId, asked }) => ({ videoId, asked })));
  });
  assert.deepEqual(seen, [{ videoId: "other", asked: "asked" }]);
  const { entries } = await fetchEntries(app, [choice("asked")]);
  assert.equal(entries[0]?.asked, "asked");
  assert.equal(entries[0]?.videoId, "other");
});

test("another version that was also asked for does not take the asked id of the song it answers", async () => {
  const content = (id: string) => ({ playlistPanelVideoRenderer: queueData(id, "T", "A", "X", "1:00") });
  const app: AppQueue = { ...fakeApp().app, fetch: async () => [content("b"), content("b")] };
  const { entries } = await fetchEntries(app, [choice("a", 1), choice("b", 2)]);
  assert.deepEqual(entries.map((entry) => entry.asked), ["a", "b"]);
  // The date still follows the song that was answered, as before.
  assert.deepEqual(entries.map((entry) => entry.loved), [2, 2]);
});

test("an answer in another order keeps each song's own asked id", async () => {
  const content = (id: string) => ({ playlistPanelVideoRenderer: queueData(id, "T", "A", "X", "1:00") });
  const app: AppQueue = { ...fakeApp().app, fetch: async () => [content("b"), content("a")] };
  const { entries } = await fetchEntries(app, [choice("a"), choice("b")]);
  assert.deepEqual(entries.map((entry) => entry.asked), ["b", "a"]);
});

test("the given order plays the songs in the order they were chosen", async () => {
  const { app, queue } = fakeApp();
  assert.equal(await playChoices(app, ["c", "a", "b"].map((id) => choice(id)), "given"), "Playing 3 songs");
  assert.deepEqual(queue(), ["c", "a", "b"]);
});

test("the given order keeps the chosen order when a batch fails and is split in halves", async () => {
  const { app, queue } = fakeApp(["b"]);
  const message = await playChoices(app, ["c", "a", "b"].map((id) => choice(id)), "given");
  assert.equal(message, "Playing 2 songs, 1 could not be loaded");
  assert.deepEqual(queue(), ["c", "a"]);
});
