import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decide,
  resolveConflict,
  makePayload,
  parsePayload,
  isNewerPayload,
  dueForFocusPull,
  createPushScheduler,
  FOCUS_PULL_MS,
  PUSH_DELAY_MS,
} from "../src/sync-rules.ts";
import type { Choice, Snapshot } from "../src/sync-rules.ts";
import type { Library } from "../src/library.ts";

const LIBRARY: Library = {
  version: 1,
  categories: ["Chill"],
  ratings: { a: { overall: 4, Chill: 2 }, b: { overall: 1 } },
  loved: { a: { overall: 1700000000 } },
  changed: { a: { overall: 1700000100 } },
};

function snapshot(library: Library, askBeforeClear = true): Snapshot {
  return { library, settings: { askBeforeClear } };
}

// A fake clock: timers fire in order as advance() moves time forward.
function fakeClock() {
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimer(fn: () => void, ms: number): number {
      const id = nextId++;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimer(handle: unknown): void {
      timers.delete(handle as number);
    },
    advance(ms: number): void {
      const target = now + ms;
      for (;;) {
        let next: [number, { at: number; fn: () => void }] | undefined;
        for (const entry of timers) {
          if (entry[1].at <= target && (next === undefined || entry[1].at < next[1].at)) {
            next = entry;
          }
        }
        if (next === undefined) {
          break;
        }
        now = next[1].at;
        timers.delete(next[0]);
        next[1].fn();
      }
      now = target;
    },
  };
}

test("decide returns none when the cloud is at the base and nothing changed", () => {
  assert.equal(decide(2, false, 2), "none");
});

test("decide returns push when the cloud is at the base and this device changed", () => {
  assert.equal(decide(2, true, 2), "push");
});

test("decide returns pull when the cloud is newer and this device did not change", () => {
  assert.equal(decide(2, false, 3), "pull");
});

test("decide returns conflict when the cloud is newer and this device changed", () => {
  assert.equal(decide(2, true, 3), "conflict");
});

test("decide returns none for base 0 with an empty cloud and no changes", () => {
  assert.equal(decide(0, false, 0), "none");
});

test("decide returns push for base 0 with an empty cloud and changes", () => {
  assert.equal(decide(0, true, 0), "push");
});

test("decide returns pull for base 0 with a cloud at 3 and no changes", () => {
  assert.equal(decide(0, false, 3), "pull");
});

test("decide returns conflict for base 0 with a cloud at 3 and changes", () => {
  assert.equal(decide(0, true, 3), "conflict");
});

test("decide returns push when the cloud was emptied, with no changes", () => {
  assert.equal(decide(3, false, 0), "push");
});

test("decide returns push when the cloud was emptied, with changes", () => {
  assert.equal(decide(3, true, 0), "push");
});

test("decide returns conflict when the cloud is behind the base but holds data, with no changes", () => {
  assert.equal(decide(3, false, 1), "conflict");
});

test("decide returns conflict when the cloud is behind the base but holds data, with changes", () => {
  assert.equal(decide(3, true, 1), "conflict");
});

test("decide never writes for an unreadable version", () => {
  assert.equal(decide(2, true, Number.NaN), "none");
  assert.equal(decide(Number.NaN, true, 2), "none");
});

test("resolveConflict merge pushes", () => {
  const result = resolveConflict("merge", snapshot(LIBRARY), snapshot({ version: 1, categories: [], ratings: {} }));
  assert.equal(result.push, true);
});

test("resolveConflict merge keeps the local rating when both devices have one", () => {
  const local = snapshot({ version: 1, categories: [], ratings: { a: { overall: 2 } } });
  const cloud = snapshot({ version: 1, categories: [], ratings: { a: { overall: 5 } } });
  assert.equal(resolveConflict("merge", local, cloud).snapshot.library.ratings.a!.overall, 2);
});

test("resolveConflict merge adds a rating only the cloud has", () => {
  const local = snapshot({ version: 1, categories: [], ratings: {} });
  const cloud = snapshot({ version: 1, categories: [], ratings: { b: { overall: 3 } } });
  assert.equal(resolveConflict("merge", local, cloud).snapshot.library.ratings.b!.overall, 3);
});

test("resolveConflict merge keeps the local settings", () => {
  const result = resolveConflict("merge", snapshot(LIBRARY, false), snapshot(LIBRARY, true));
  assert.equal(result.snapshot.settings.askBeforeClear, false);
});

test("resolveConflict cloud takes the cloud snapshot", () => {
  const cloud = snapshot({ version: 1, categories: [], ratings: { c: { overall: 4 } } });
  const result = resolveConflict("cloud", snapshot(LIBRARY), cloud);
  assert.deepEqual(result.snapshot, cloud);
});

test("resolveConflict cloud does not push", () => {
  assert.equal(resolveConflict("cloud", snapshot(LIBRARY), snapshot(LIBRARY)).push, false);
});

test("resolveConflict local keeps the local snapshot", () => {
  const local = snapshot({ version: 1, categories: [], ratings: { d: { overall: 1 } } });
  const result = resolveConflict("local", local, snapshot(LIBRARY));
  assert.deepEqual(result.snapshot, local);
});

test("resolveConflict local pushes", () => {
  assert.equal(resolveConflict("local", snapshot(LIBRARY), snapshot(LIBRARY)).push, true);
});

test("resolveConflict does not change its inputs", () => {
  const local = snapshot(structuredClone(LIBRARY), false);
  const cloud = snapshot({ version: 1, categories: [], ratings: { b: { overall: 3 } } }, true);
  const before = JSON.stringify([local, cloud]);
  const choices: Choice[] = ["merge", "cloud", "local"];
  for (const choice of choices) {
    resolveConflict(choice, local, cloud);
  }
  assert.equal(JSON.stringify([local, cloud]), before);
});

test("makePayload and parsePayload round trip the library", () => {
  const back = parsePayload(makePayload(snapshot(LIBRARY)));
  assert.deepEqual(back?.library, LIBRARY);
});

test("makePayload and parsePayload round trip the settings", () => {
  const back = parsePayload(makePayload(snapshot(LIBRARY, false)));
  assert.equal(back?.settings.askBeforeClear, false);
});

test("parsePayload returns null for text that is not JSON", () => {
  assert.equal(parsePayload("not json {"), null);
});

test("parsePayload returns null for a value that is not an object", () => {
  assert.equal(parsePayload("[1, 2]"), null);
});

test("parsePayload returns null for a library with an invalid rating structure", () => {
  const text = JSON.stringify({ format: 1, library: { version: 1, categories: [], ratings: [] }, settings: {} });
  assert.equal(parsePayload(text), null);
});

test("parsePayload returns null for a payload of another format", () => {
  const text = JSON.stringify({ format: 2, library: { version: 1, categories: [], ratings: {} }, settings: {} });
  assert.equal(parsePayload(text), null);
});

test("parsePayload returns null for a payload that is not text", () => {
  assert.equal(parsePayload(42), null);
});

test("isNewerPayload is true only for a JSON object whose format or library version is above 1", () => {
  assert.equal(isNewerPayload('{"format":1,"library":{"version":2}}'), true);
  assert.equal(isNewerPayload('{"format":1,"library":{"version":1}}'), false);
  assert.equal(isNewerPayload('{"format":2,"library":{}}'), true);
  assert.equal(isNewerPayload('{"format":3}'), true);
  assert.equal(isNewerPayload('{"format":1,"library":{}}'), false);
  assert.equal(isNewerPayload('{"format":0}'), false);
  assert.equal(isNewerPayload('{"format":"2"}'), false);
  assert.equal(isNewerPayload('{"library":{}}'), false);
  assert.equal(isNewerPayload("[2]"), false);
  assert.equal(isNewerPayload("42"), false);
  assert.equal(isNewerPayload("not json {"), false);
  assert.equal(isNewerPayload(42), false);
  assert.equal(isNewerPayload(null), false);
});

test("parsePayload falls back to the default setting when it is not a boolean", () => {
  const text = JSON.stringify({ format: 1, library: { version: 1, categories: [], ratings: {} }, settings: { askBeforeClear: "no" } });
  assert.equal(parsePayload(text)?.settings.askBeforeClear, true);
});

test("dueForFocusPull is true when there was no pull yet", () => {
  assert.equal(dueForFocusPull(null, 1_000_000), true);
});

test("dueForFocusPull is false 4 minutes 59 seconds after the last pull", () => {
  assert.equal(dueForFocusPull(0, FOCUS_PULL_MS - 1000), false);
});

test("dueForFocusPull is true exactly 5 minutes after the last pull", () => {
  assert.equal(dueForFocusPull(0, FOCUS_PULL_MS), true);
});

test("the push delay is 30 seconds", () => {
  assert.equal(PUSH_DELAY_MS, 30000);
});

test("a burst of 5 touches runs once, delayMs after the last touch", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  for (let i = 0; i < 5; i++) {
    scheduler.touch();
    clock.advance(1000);
  }
  // The last touch was at 4000 ms, so the run is due at 34000 ms.
  clock.advance(28999);
  assert.equal(runs, 0);
  clock.advance(1);
  assert.equal(runs, 1);
});

test("a burst runs only once even when time moves on", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  clock.advance(10000);
  scheduler.touch();
  clock.advance(120000);
  assert.equal(runs, 1);
});

test("flush runs at once", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  scheduler.flush();
  assert.equal(runs, 1);
});

test("flush runs only once, the timer does not run it again", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  scheduler.flush();
  clock.advance(60000);
  assert.equal(runs, 1);
});

test("flush with nothing pending does not run", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.flush();
  assert.equal(runs, 0);
});

test("cancel prevents the run", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  scheduler.cancel();
  clock.advance(60000);
  assert.equal(runs, 0);
});

test("cancel clears pending", () => {
  const clock = fakeClock();
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => {}, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  scheduler.cancel();
  assert.equal(scheduler.pending(), false);
});

test("pending is true after a touch", () => {
  const clock = fakeClock();
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => {}, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  assert.equal(scheduler.pending(), true);
});

test("touch after a run schedules again", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler = createPushScheduler({ delayMs: 30000, run: () => { runs += 1; }, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  scheduler.touch();
  clock.advance(30000);
  assert.equal(runs, 1);
  scheduler.touch();
  clock.advance(30000);
  assert.equal(runs, 2);
});

test("resolveConflict results share nothing with the inputs", () => {
  const local = snapshot(structuredClone(LIBRARY), false);
  const cloud = snapshot(structuredClone(LIBRARY), true);
  const before = JSON.stringify([local, cloud]);
  const choices: Choice[] = ["merge", "cloud", "local"];
  for (const choice of choices) {
    const result = resolveConflict(choice, local, cloud).snapshot;
    result.library.ratings.a!.overall = 1;
    result.library.loved!.a!.overall = 1;
    result.library.changed!.a!.overall = 1;
    result.library.categories.push("X");
    result.settings.askBeforeClear = !result.settings.askBeforeClear;
  }
  assert.equal(JSON.stringify([local, cloud]), before);
});

test("parsePayload drops odd nested values so a later merge and export are safe", () => {
  const text = JSON.stringify({
    format: 1,
    library: {
      version: 1,
      categories: ["Chill"],
      ratings: { a: 5, b: { overall: "x", Chill: 9, other: 3 }, c: null, __proto__: { x: 1 } },
      loved: { b: "y", d: { overall: -4 } },
      changed: [],
    },
    settings: {},
  });
  const back = parsePayload(text.replace('"changed":[]', '"changed":{}'));
  assert.deepEqual(back?.library.ratings, { b: { other: 3 } });
  assert.equal(back?.library.loved, undefined);
  assert.equal(back?.library.changed, undefined);
  assert.doesNotThrow(() => makePayload(back!));
});

test("a push run that touches again schedules a new run", () => {
  const clock = fakeClock();
  let runs = 0;
  const scheduler: ReturnType<typeof createPushScheduler> = createPushScheduler({
    delayMs: 30000,
    run: () => {
      runs += 1;
      if (runs === 1) {
        scheduler.touch();
      }
    },
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  });
  scheduler.touch();
  clock.advance(30000);
  assert.equal(runs, 1);
  assert.equal(scheduler.pending(), true);
  clock.advance(30000);
  assert.equal(runs, 2);
  assert.equal(scheduler.pending(), false);
});
