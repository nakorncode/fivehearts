import { test } from "node:test";
import assert from "node:assert/strict";
import { MISS_WINDOW_MS, createMissTracker } from "../src/detail-misses.ts";

test("a song noted as missed is not due again within 24 hours, and is due after", () => {
  let time = 1_000_000;
  const tracker = createMissTracker(() => time);
  assert.deepEqual(tracker.due(["gone", "ok"]), ["gone", "ok"]);
  tracker.note(["gone"]);
  time += MISS_WINDOW_MS - 1;
  assert.deepEqual(tracker.due(["gone", "ok"]), ["ok"]);
  time += 1;
  assert.deepEqual(tracker.due(["gone", "ok"]), ["gone", "ok"]);
});

test("nothing noted leaves every id due", () => {
  const tracker = createMissTracker(() => 0);
  assert.deepEqual(tracker.due(["a", "b"]), ["a", "b"]);
  assert.deepEqual(tracker.due([]), []);
});

test("each tracker keeps its own misses", () => {
  const first = createMissTracker(() => 0);
  const second = createMissTracker(() => 0);
  first.note(["gone"]);
  assert.deepEqual(first.due(["gone"]), []);
  assert.deepEqual(second.due(["gone"]), ["gone"]);
});
