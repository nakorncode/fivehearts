import { test } from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY, type Library } from "../src/library.ts";
import { handle, type SyncArea } from "../src/relay.ts";
import { META_KEY, fromItems, mergeSync, toItems, type Items } from "../src/sync.ts";
import { SYNC_ON_KEY, createSyncer, type Transport } from "../src/syncer.ts";

const library = (ratings: Library["ratings"], categories: string[] = []): Library => ({ version: 1, categories, ratings });

test("both sides' additions are kept", () => {
  const merged = mergeSync(library({}), library({ a: { overall: 1 } }), library({ b: { overall: 2 } }), []).library;
  assert.deepEqual(merged.ratings, { a: { overall: 1 }, b: { overall: 2 } });
});

test("a removal travels, and in a conflict this device wins", () => {
  const base = library({ a: { overall: 3 }, b: { overall: 3 } });
  const merged = mergeSync(base, library({ b: { overall: 5 } }), library({ a: { overall: 3 }, b: { overall: 1 } }), []);
  assert.deepEqual(merged.library.ratings, { b: { overall: 5 } });
  assert.deepEqual(merged.removed, [["a", "overall"]]);
  const other = mergeSync(base, base, library({ b: { overall: 3 } }), [["a", "overall"]]);
  assert.deepEqual(other.library.ratings, { b: { overall: 3 } });
});

test("something missing without a recorded removal is kept", () => {
  const base = library({ a: { overall: 3 } }, ["fun"]);
  const merged = mergeSync(base, base, library({ d: { overall: 1 } }), []).library;
  assert.deepEqual(merged.ratings, { a: { overall: 3 }, d: { overall: 1 } });
  assert.deepEqual(merged.categories, ["fun"]);
});

test("a removed category takes its ratings with it", () => {
  const base = library({ a: { fun: 2, overall: 1 } }, ["fun"]);
  const merged = mergeSync(base, base, library({ a: { overall: 1 } }), [["", "fun"], ["a", "fun"]]).library;
  assert.deepEqual(merged.categories, []);
  assert.deepEqual(merged.ratings, { a: { overall: 1 } });
});

test("a large library is split within the item limit and read back", () => {
  const ratings: Library["ratings"] = {};
  for (let index = 0; index < 1500; index += 1) {
    ratings[`song-${String(index).padStart(6, "0")}`] = { overall: 5 };
  }
  const items = toItems(library(ratings, ["เพลงช้า"]));
  assert.ok(Object.keys(items).length > 2);
  for (const [key, value] of Object.entries(items)) {
    assert.ok(key.length + Buffer.byteLength(JSON.stringify(value)) <= 8192);
  }
  assert.deepEqual(fromItems(items), { state: "ok", library: library(ratings, ["เพลงช้า"]), removed: [] });
  const damaged = { ...items };
  delete damaged["fh:1"];
  assert.equal(fromItems(damaged).state, "broken");
  assert.equal(fromItems({ ...items, "fh:0": "x" }).state, "broken");
  assert.equal(fromItems({}).state, "absent");
});

test("a library that does not fit is refused", () => {
  const ratings: Library["ratings"] = {};
  for (let index = 0; index < 5000; index += 1) {
    ratings[`song-${index}`] = { overall: 5 };
  }
  assert.throws(() => toItems(library(ratings)), /too large/);
});

function fakeArea(data: Items): SyncArea {
  return {
    get: async () => structuredClone(data),
    set: async (items) => void Object.assign(data, items),
    remove: async (keys) => keys.forEach((key) => delete data[key]),
  };
}

function device(cloud: Items, stored?: Library, transport?: Transport) {
  const data = new Map<string, string>();
  if (stored) {
    data.set(STORAGE_KEY, JSON.stringify(stored));
  }
  const storage = { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
  const area = fakeArea(cloud);
  const relay: Transport = {
    get: async () => (await handle(area, { source: "fivehearts-page", id: 1, op: "get" })).items ?? {},
    set: async (items) => void (await handle(area, { source: "fivehearts-page", id: 2, op: "set", items })),
  };
  let status = "";
  const syncer = createSyncer({ storage, transport: transport ?? relay, applied: () => {}, status: (text) => (status = text) });
  const ratings = () => (JSON.parse(data.get(STORAGE_KEY) ?? "{}") as Library).ratings;
  const rate = (next: Library["ratings"]) => storage.setItem(STORAGE_KEY, JSON.stringify(library(next)));
  return { syncer, data, storage, ratings, rate, status: () => status };
}

test("nothing is sent while sync is off", async () => {
  const cloud: Items = {};
  await device(cloud, library({ a: { overall: 1 } })).syncer.run();
  assert.deepEqual(cloud, {});
});

test("ratings and removals reach the other device", async () => {
  const cloud: Items = { unrelated: 1 };
  const first = device(cloud, library({ a: { overall: 4 } }));
  const second = device(cloud);
  await first.syncer.enable(true);
  await second.syncer.enable(true);
  assert.deepEqual(second.ratings(), { a: { overall: 4 } });
  second.rate({});
  await second.syncer.run();
  await first.syncer.run();
  assert.deepEqual(first.ratings(), {});
  assert.equal(cloud.unrelated, 1);
});

test("an emptied sync store never removes local ratings", async () => {
  const cloud: Items = {};
  const one = device(cloud, library({ a: { overall: 4 } }));
  await one.syncer.enable(true);
  delete cloud[META_KEY];
  await one.syncer.run();
  assert.deepEqual(one.ratings(), { a: { overall: 4 } });
});

test("a failed write is reported, keeps local ratings and leaves no base behind", async () => {
  const failing: Transport = {
    get: async () => ({}),
    set: async () => {
      throw new Error("QUOTA_BYTES quota exceeded");
    },
  };
  const one = device({}, library({ a: { overall: 4 } }), failing);
  one.storage.setItem(SYNC_ON_KEY, "on");
  await one.syncer.run();
  assert.match(one.status(), /quota/);
  assert.deepEqual(one.ratings(), { a: { overall: 4 } });
  assert.equal(one.data.has("fivehearts.syncbase.v1"), false);
});

test("a replaced or emptied synced copy does not delete local ratings", async () => {
  const cloud: Items = {};
  const one = device(cloud, library({ a: { overall: 4 } }));
  await one.syncer.enable(true);
  for (const key of Object.keys(cloud)) {
    delete cloud[key];
  }
  Object.assign(cloud, toItems(library({ d: { overall: 1 } })));
  await one.syncer.run();
  assert.deepEqual(one.ratings(), { a: { overall: 4 }, d: { overall: 1 } });
});

test("after a failed write, a removal made elsewhere still applies", async () => {
  const cloud: Items = {};
  const other = device(cloud, library({ x: { overall: 2 } }));
  await other.syncer.enable(true);
  let fail = true;
  const flaky: Transport = {
    get: async () => structuredClone(cloud),
    set: async (items) => {
      if (fail) {
        throw new Error("offline");
      }
      Object.assign(cloud, items);
    },
  };
  const one = device(cloud, library({ a: { overall: 4 } }), flaky);
  await one.syncer.enable(true);
  other.rate({});
  await other.syncer.run();
  fail = false;
  await one.syncer.run();
  assert.deepEqual(one.ratings(), { a: { overall: 4 } });
});

test("turning sync on again replaces a damaged copy", async () => {
  const cloud: Items = { [META_KEY]: { chunks: 1, check: 0 }, "fh:0": "x" };
  const one = device(cloud, library({ a: { overall: 4 } }));
  one.storage.setItem(SYNC_ON_KEY, "on");
  await one.syncer.run();
  assert.equal(cloud["fh:0"], "x");
  await one.syncer.enable(true);
  assert.equal(fromItems(cloud).state, "ok");
});
