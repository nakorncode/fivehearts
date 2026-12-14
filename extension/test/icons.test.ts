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

type PathEntry = { d: string; fill: string; stroke: string; fillRule: string | undefined };

// Collects the path entries of a VNode built by iconNode.
function vnodePaths(vnode: VNode): PathEntry[] {
  const children = propsOf(vnode).children as VNode[];
  return children.map((child) => {
    const props = propsOf(child);
    return {
      d: props.d as string,
      fill: props.fill as string,
      stroke: props.stroke as string,
      fillRule: props["fill-rule"] as string | undefined,
    };
  });
}

const FACE_HEAD = "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0";
const FACE_EYE_LEFT = "M7.6 11.5a1.2 1.6 0 1 0 2.4 0 1.2 1.6 0 1 0-2.4 0";
const FACE_EYE_RIGHT = "M14 11.5a1.2 1.6 0 1 0 2.4 0 1.2 1.6 0 1 0-2.4 0";

test("the presets are the fifteen names in order, and the default is heart", () => {
  assert.deepEqual(ICON_PRESETS, [
    "heart",
    "star",
    "sparkle",
    "bolt",
    "flame",
    "crown",
    "diamond",
    "bookmark",
    "moon",
    "note",
    "leaf",
    "vinyl",
    "headphones",
    "mic",
    "face",
  ]);
  assert.equal(DEFAULT_ICON, "heart");
});

test("the outline form of every preset has at least one shape, stroked and never filled", () => {
  for (const preset of ICON_PRESETS) {
    const vnode = iconNode(preset, false);
    assert.equal(vnode.type, "svg");
    assert.equal(propsOf(vnode).viewBox, "0 0 24 24");
    const paths = vnodePaths(vnode);
    assert.ok(paths.length > 0, `${preset} outline should have a shape`);
    for (const path of paths) {
      assert.equal(path.fill, "none", `${preset} outline should fill none`);
      assert.equal(path.stroke, "currentColor", `${preset} outline should stroke currentColor`);
      assert.equal(path.fillRule, undefined, `${preset} outline should have no fill-rule`);
    }
  }
});

test("the solid form of every preset has at least one shape, filled and stroked like the outline", () => {
  for (const preset of ICON_PRESETS) {
    const paths = vnodePaths(iconNode(preset, true));
    assert.ok(paths.length > 0, `${preset} solid should have a shape`);
    for (const path of paths) {
      assert.equal(path.fill, "currentColor", `${preset} solid should fill currentColor`);
      assert.equal(path.stroke, "currentColor", `${preset} solid should stroke currentColor, as the outline does`);
    }
  }
});

test("only the face and vinyl solid forms use the evenodd fill rule", () => {
  for (const preset of ICON_PRESETS) {
    const rules = vnodePaths(iconNode(preset, true)).map((path) => path.fillRule);
    const expected = preset === "face" || preset === "vinyl" ? ["evenodd"] : rules.map(() => undefined);
    assert.deepEqual(rules, expected, `${preset} solid fill-rule`);
  }
});

test("the face solid is one evenodd path made of the head and both eyes", () => {
  const paths = vnodePaths(iconNode("face", true));
  assert.equal(paths.length, 1);
  assert.equal(paths[0]!.d, FACE_HEAD + FACE_EYE_LEFT + FACE_EYE_RIGHT);
  assert.equal(paths[0]!.fillRule, "evenodd");
});

test("the solid note has five shapes: two heads, two stems and the beam", () => {
  assert.deepEqual(vnodePaths(iconNode("note", true)).map((path) => path.d), [
    "M6.6 18.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0",
    "M17 16.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0",
    "M8.4 5.6h1.6v12.8H8.4z",
    "M18.8 3.6h1.6v12.8h-1.6z",
    "M9.2 5.6 19.6 3.6v2.4L9.2 8z",
  ]);
  assert.equal(vnodePaths(iconNode("note", true)).length, 5);
});

test("the svg root keeps the attributes the spec names", () => {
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
    "M6.6 18.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0",
    "M17 16.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0",
  ]);
});

test("iconElement builds the same svg as iconNode in a DOM document without innerHTML", () => {
  const doc = freshDocument();
  for (const preset of ICON_PRESETS) {
    for (const solid of [true, false]) {
      const element = iconElement(preset, solid, doc);
      assert.equal(element.namespaceURI, "http://www.w3.org/2000/svg");
      assert.equal(element.tagName.toLowerCase(), "svg");
      assert.equal(element.getAttribute("viewBox"), "0 0 24 24");
      assert.equal(element.getAttribute("aria-hidden"), "true");
      assert.equal(element.getAttribute("stroke"), "currentColor");
      const expectedPaths = vnodePaths(iconNode(preset, solid));
      const paths = [...element.querySelectorAll("path")];
      assert.equal(paths.length, expectedPaths.length, `${preset} path count`);
      paths.forEach((path, index) => {
        const expected = expectedPaths[index]!;
        assert.equal(path.getAttribute("d"), expected.d, `${preset} d`);
        assert.equal(path.getAttribute("fill"), expected.fill, `${preset} fill`);
        assert.equal(path.getAttribute("stroke"), expected.stroke, `${preset} stroke`);
        assert.equal(path.getAttribute("fill-rule"), expected.fillRule ?? null, `${preset} fill-rule`);
      });
    }
  }
});

test("iconElement draws only the solid shapes in the solid form", () => {
  const element = iconElement("leaf", true, freshDocument());
  const fills = [...element.querySelectorAll("path")].map((path) => path.getAttribute("fill"));
  assert.deepEqual(fills, ["currentColor"]);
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
