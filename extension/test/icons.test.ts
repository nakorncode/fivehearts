import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import type { VNode } from "preact";
import {
  DEFAULT_ICON,
  ICON_PRESETS,
  ICONS_KEY,
  dropIcon,
  iconElement,
  iconFor,
  iconNode,
  loadIcons,
  renameIcon,
  saveIcons,
  withIcon,
} from "../src/icons.ts";
import type { IconPreset } from "../src/icons.ts";
import type { StorageLike } from "../src/library.ts";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = Object.assign({}, initial);
  return {
    data,
    getItem: (key: string) => (Object.hasOwn(data, key) ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
}

function freshDocument(): Document {
  return new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" }).window.document;
}

// Reads the props of a VNode as a loose record, so that each attribute can be checked by name.
function propsOf(vnode: VNode): Record<string, unknown> {
  return vnode.props as Record<string, unknown>;
}

// Collects the path entries of a VNode built by iconNode.
function vnodePaths(vnode: VNode): Array<{ d: string; fill: string }> {
  const children = propsOf(vnode).children as VNode[];
  return children.map((child) => ({ d: propsOf(child).d as string, fill: propsOf(child).fill as string }));
}

test("the presets are the six names in order, and the default is heart", () => {
  assert.deepEqual(ICON_PRESETS, ["heart", "bolt", "bookmark", "moon", "note", "leaf"]);
  assert.equal(DEFAULT_ICON, "heart");
});

test("the outline form of every preset renders an svg with the 24 by 24 viewBox and fills no path", () => {
  for (const preset of ICON_PRESETS) {
    const vnode = iconNode(preset, false);
    assert.equal(vnode.type, "svg");
    assert.equal(propsOf(vnode).viewBox, "0 0 24 24");
    const paths = vnodePaths(vnode);
    assert.ok(paths.length > 0);
    for (const path of paths) {
      assert.equal(path.fill, "none", `${preset} outline should fill none`);
    }
  }
});

test("the solid form fills only the paths marked as filled", () => {
  assert.deepEqual(vnodePaths(iconNode("note", true)).map((path) => path.fill), ["none", "currentColor", "currentColor"]);
  assert.deepEqual(vnodePaths(iconNode("leaf", true)).map((path) => path.fill), ["currentColor", "none"]);
  assert.deepEqual(vnodePaths(iconNode("heart", true)).map((path) => path.fill), ["currentColor"]);
});

test("iconNode keeps the svg attributes the spec names", () => {
  const props = propsOf(iconNode("bolt", true));
  assert.equal(props.width, "1em");
  assert.equal(props.height, "1em");
  assert.equal(props["aria-hidden"], "true");
  assert.equal(props.fill, "none");
  assert.equal(props.stroke, "currentColor");
  assert.equal(props["stroke-width"], "1.8");
  assert.equal(props["stroke-linejoin"], "round");
  assert.equal(props["stroke-linecap"], "round");
});

test("iconNode uses the exact path data from the spec", () => {
  assert.deepEqual(vnodePaths(iconNode("heart", true)).map((path) => path.d), [
    "M12 20.5C8 17.6 3.2 14.2 3.2 9.4 3.2 6.7 5.2 4.8 7.6 4.8c1.7 0 3.2.9 4.4 2.5 1.2-1.6 2.7-2.5 4.4-2.5 2.4 0 4.4 1.9 4.4 4.6 0 4.8-4.8 8.2-8.8 11.1z",
  ]);
  assert.deepEqual(vnodePaths(iconNode("note", false)).map((path) => path.d), [
    "M9.2 18.4V5.6l10.4-2v12.8",
    "M6.6 18.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0",
    "M17 16.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0",
  ]);
});

test("iconElement builds the same svg in a DOM document without innerHTML", () => {
  const doc = freshDocument();
  for (const preset of ICON_PRESETS) {
    for (const solid of [true, false]) {
      const element = iconElement(preset, solid, doc);
      assert.equal(element.namespaceURI, "http://www.w3.org/2000/svg");
      assert.equal(element.tagName.toLowerCase(), "svg");
      assert.equal(element.getAttribute("viewBox"), "0 0 24 24");
      assert.equal(element.getAttribute("aria-hidden"), "true");
      assert.equal(element.getAttribute("stroke"), "currentColor");
      const paths = [...element.querySelectorAll("path")];
      assert.equal(paths.length, vnodePaths(iconNode(preset, solid)).length);
      paths.forEach((path, index) => {
        const expected = vnodePaths(iconNode(preset, solid))[index];
        assert.equal(path.getAttribute("d"), expected.d);
        assert.equal(path.getAttribute("fill"), expected.fill);
      });
    }
  }
});

test("iconElement fills only the marked paths in the solid form", () => {
  const element = iconElement("leaf", true, freshDocument());
  const fills = [...element.querySelectorAll("path")].map((path) => path.getAttribute("fill"));
  assert.deepEqual(fills, ["currentColor", "none"]);
});

test("iconFor returns the mapped preset, and the default for overall, missing and unknown names", () => {
  const map: Record<string, IconPreset> = { slow: "moon", fast: "bolt" };
  assert.equal(iconFor(map, "overall"), "heart");
  assert.equal(iconFor(map, "slow"), "moon");
  assert.equal(iconFor(map, "missing"), "heart");
  assert.equal(iconFor({ slow: "dragon" as IconPreset }, "slow"), "heart");
});

test("withIcon returns the same map for overall and a new map with the category set", () => {
  const map: Record<string, IconPreset> = { slow: "moon" };
  assert.equal(withIcon(map, "overall", "bolt"), map);
  const next = withIcon(map, "fast", "bolt");
  assert.notEqual(next, map);
  assert.equal(next.fast, "bolt");
  assert.equal(next.slow, "moon");
  assert.equal(map.fast, undefined);
});

test("renameIcon moves the key and dropIcon removes it", () => {
  const map: Record<string, IconPreset> = { slow: "moon", other: "leaf" };
  const renamed = renameIcon(map, "slow", "fast");
  assert.deepEqual(renamed, { other: "leaf", fast: "moon" });
  assert.equal(map.slow, "moon");
  const dropped = dropIcon(map, "slow");
  assert.deepEqual(dropped, { other: "leaf" });
  assert.equal(map.slow, "moon");
});

test("loadIcons returns an empty map for null, bad JSON and non-object values", () => {
  assert.deepEqual(loadIcons(memoryStorage()), {});
  assert.deepEqual(loadIcons(memoryStorage({ [ICONS_KEY]: "{not json" })), {});
  assert.deepEqual(loadIcons(memoryStorage({ [ICONS_KEY]: "[1,2]" })), {});
  assert.deepEqual(loadIcons(memoryStorage({ [ICONS_KEY]: "\"text\"" })), {});
  assert.deepEqual(loadIcons(memoryStorage({ [ICONS_KEY]: "null" })), {});
});

test("loadIcons drops entries whose preset is unknown", () => {
  const storage = memoryStorage({ [ICONS_KEY]: JSON.stringify({ slow: "moon", fast: "dragon", odd: 3 }) });
  assert.deepEqual(loadIcons(storage), { slow: "moon" });
});

test("loadIcons returns an empty map when storage throws", () => {
  assert.deepEqual(loadIcons(throwingStorage()), {});
});

test("saveIcons writes the map and returns true", () => {
  const storage = memoryStorage();
  assert.equal(saveIcons(storage, { slow: "moon" }), true);
  assert.deepEqual(JSON.parse(storage.data[ICONS_KEY]!), { slow: "moon" });
  assert.deepEqual(loadIcons(storage), { slow: "moon" });
});

test("saveIcons returns false and does not throw when setItem throws", () => {
  assert.equal(saveIcons(throwingStorage(), { slow: "moon" }), false);
});
