import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYS_KEY, countPlay, lastPlayedText, loadPlays, resetPlays, sample } from "../src/plays.ts";

class MemoryStorage {
  items = new Map<string, string>();
  readFails = false;
  writeFails = false;
  removeFails = false;

  getItem(key: string): string | null {
    if (this.readFails) {
      throw new Error("blocked");
    }
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.writeFails) {
      throw new Error("full");
    }
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    if (this.removeFails) {
      throw new Error("blocked");
    }
    this.items.delete(key);
  }
}

const asStorage = (storage: MemoryStorage) => storage as unknown as Storage;

const storedWith = (text: string): Storage => {
  const storage = new MemoryStorage();
  storage.items.set(PLAYS_KEY, text);
  return asStorage(storage);
};

test("the plays key is its own and has the v1 name", () => {
  assert.equal(PLAYS_KEY, "fivehearts.plays.v1");
});

test("loadPlays returns an empty map for null storage, a missing key, and a storage that throws", () => {
  assert.deepEqual(loadPlays(null), {});
  assert.deepEqual(loadPlays(asStorage(new MemoryStorage())), {});
  const blocked = new MemoryStorage();
  blocked.readFails = true;
  assert.deepEqual(loadPlays(asStorage(blocked)), {});
});

test("loadPlays returns an empty map for unparsable JSON and for a non-object", () => {
  assert.deepEqual(loadPlays(storedWith("{not json")), {});
  assert.deepEqual(loadPlays(storedWith("[1, 2]")), {});
  assert.deepEqual(loadPlays(storedWith("42")), {});
  assert.deepEqual(loadPlays(storedWith("null")), {});
});

test("loadPlays keeps good entries and drops entries whose total or last is not a finite number", () => {
  const storage = storedWith(
    JSON.stringify({
      good: { total: 3, last: 1700000000000 },
      noTotal: { last: 5 },
      stringTotal: { total: "2", last: 5 },
      infiniteLast: { total: 1, last: 1e999 },
      nullEntry: null,
      arrayEntry: [1, 2],
    }),
  );
  assert.deepEqual(loadPlays(storage), { good: { total: 3, last: 1700000000000 } });
});

test("loadPlays skips the __proto__ key", () => {
  const storage = storedWith('{"__proto__": {"total": 1, "last": 1}, "song": {"total": 2, "last": 3}}');
  const map = loadPlays(storage);
  assert.equal(Object.hasOwn(map, "__proto__"), false);
  assert.deepEqual(map, { song: { total: 2, last: 3 } });
});

test("countPlay returns false and writes nothing for null storage, an empty id, or __proto__", () => {
  assert.equal(countPlay(null, "abc", 100), false);

  const storage = new MemoryStorage();
  assert.equal(countPlay(asStorage(storage), "", 100), false);
  assert.equal(countPlay(asStorage(storage), "__proto__", 100), false);
  assert.equal(storage.items.size, 0);
});

test("countPlay starts a new entry at total 1 with last set to now, and returns true", () => {
  const storage = new MemoryStorage();
  assert.equal(countPlay(asStorage(storage), "abc", 5000), true);
  assert.deepEqual(JSON.parse(storage.items.get(PLAYS_KEY)!), { abc: { total: 1, last: 5000 } });
});

test("countPlay adds one to an existing total and moves last to now", () => {
  const storage = storedWith(JSON.stringify({ abc: { total: 4, last: 100 }, other: { total: 1, last: 50 } }));
  assert.equal(countPlay(storage, "abc", 9000), true);
  assert.deepEqual(JSON.parse(storage.getItem(PLAYS_KEY)!), {
    abc: { total: 5, last: 9000 },
    other: { total: 1, last: 50 },
  });
});

test("countPlay reads the stored map again, so a count made in another tab is kept", () => {
  const storage = new MemoryStorage();
  const first = asStorage(storage);
  assert.equal(countPlay(first, "abc", 100), true);
  // Another tab writes a different song between the two counts.
  storage.items.set(PLAYS_KEY, JSON.stringify({ abc: { total: 1, last: 100 }, xyz: { total: 2, last: 90 } }));
  assert.equal(countPlay(first, "def", 200), true);
  assert.deepEqual(JSON.parse(storage.items.get(PLAYS_KEY)!), {
    abc: { total: 1, last: 100 },
    xyz: { total: 2, last: 90 },
    def: { total: 1, last: 200 },
  });
});

test("countPlay returns false and does not throw when the write throws", () => {
  const storage = new MemoryStorage();
  storage.writeFails = true;
  assert.equal(countPlay(asStorage(storage), "abc", 100), false);
  assert.equal(storage.items.size, 0);
});

test("countPlay returns false and writes nothing when the read throws, so stored counts are kept", () => {
  const storage = new MemoryStorage();
  storage.items.set(PLAYS_KEY, JSON.stringify({ abc: { total: 4, last: 50 } }));
  storage.readFails = true;
  assert.equal(countPlay(asStorage(storage), "abc", 100), false);
  storage.readFails = false;
  assert.equal(storage.items.get(PLAYS_KEY), JSON.stringify({ abc: { total: 4, last: 50 } }));
});

test("resetPlays removes the plays key and returns true", () => {
  const storage = new MemoryStorage();
  storage.items.set(PLAYS_KEY, "{}");
  storage.items.set("unrelated.key", "keep");
  assert.equal(resetPlays(asStorage(storage)), true);
  assert.equal(storage.items.has(PLAYS_KEY), false);
  assert.equal(storage.items.get("unrelated.key"), "keep");
});

test("resetPlays returns false for null storage and when removal throws", () => {
  assert.equal(resetPlays(null), false);
  const storage = new MemoryStorage();
  storage.removeFails = true;
  assert.equal(resetPlays(asStorage(storage)), false);
});

test("sample does not count the first song seen after the page opens", () => {
  assert.deepEqual(sample(undefined, "a"), { seen: "a", play: null });
});

test("sample returns seen unchanged and no play when nothing is playing", () => {
  assert.deepEqual(sample("a", null), { seen: "a", play: null });
  assert.deepEqual(sample(undefined, null), { seen: undefined, play: null });
});

test("sample returns no play when the same song is still playing", () => {
  assert.deepEqual(sample("a", "a"), { seen: "a", play: null });
});

test("sample counts a change to a different song, even one skipped at once", () => {
  assert.deepEqual(sample("a", "b"), { seen: "b", play: "b" });
  assert.deepEqual(sample("b", "c"), { seen: "c", play: "c" });
});

test("sample followed by a repeat of the same song counts once", () => {
  let state = sample(undefined, "a");
  const plays: string[] = [];
  for (const playing of ["a", "a", "b", "b", "a"]) {
    state = sample(state.seen, playing);
    if (state.play !== null) {
      plays.push(state.play);
    }
  }
  assert.deepEqual(plays, ["b", "a"]);
});

test("lastPlayedText returns empty text for 0, negative, NaN and infinite values", () => {
  assert.equal(lastPlayedText(0), "");
  assert.equal(lastPlayedText(-5), "");
  assert.equal(lastPlayedText(Number.NaN), "");
  assert.equal(lastPlayedText(Number.POSITIVE_INFINITY), "");
});

test("lastPlayedText gives the local date as YYYY-MM-DD with padded month and day", () => {
  assert.equal(lastPlayedText(new Date(2026, 0, 5, 12, 30).getTime()), "2026-01-05");
  assert.equal(lastPlayedText(new Date(2026, 11, 31, 23, 59).getTime()), "2026-12-31");
});
