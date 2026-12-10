import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { KEEP_KEY, answerStillThere, checkStillThere, keepPlayingOn } from "../src/keepplaying.ts";

function page(wrapper: string) {
  const { document } = new JSDOM(
    `<ytmusic-popup-container><div ${wrapper}><ytmusic-you-there-renderer><button>Yes</button></ytmusic-you-there-renderer></div></ytmusic-popup-container><video></video>`,
  ).window;
  const calls = { clicks: 0, plays: 0 };
  document.querySelector("button")!.addEventListener("click", () => (calls.clicks += 1));
  Object.assign(document.querySelector("video")!, {
    play: async () => void (calls.plays += 1),
  });
  return { document, calls };
}

test("a shown dialog is answered and playback resumes", () => {
  const { document, calls } = page("");
  assert.equal(answerStillThere(document), true);
  assert.deepEqual(calls, { clicks: 1, plays: 1 });
});

test("a hidden dialog is left alone", () => {
  for (const wrapper of ['aria-hidden="true"', 'style="display: none"', "hidden"]) {
    const { document, calls } = page(wrapper);
    assert.equal(answerStillThere(document), false);
    assert.deepEqual(calls, { clicks: 0, plays: 0 });
  }
});

test("the setting is off unless the user turned it on", () => {
  const storage = (value: string | null) => ({ getItem: (key: string) => (key === KEEP_KEY ? value : null), setItem: () => {} });
  assert.equal(keepPlayingOn(storage(null)), false);
  assert.equal(keepPlayingOn(storage("off")), false);
  assert.equal(keepPlayingOn(storage("on")), true);
});

test("with the setting off a shown dialog is left alone", () => {
  const { document, calls } = page("");
  assert.equal(checkStillThere({ getItem: () => null, setItem: () => {} }, document), false);
  assert.deepEqual(calls, { clicks: 0, plays: 0 });
  assert.equal(checkStillThere({ getItem: () => "on", setItem: () => {} }, document), true);
  assert.deepEqual(calls, { clicks: 1, plays: 1 });
});
