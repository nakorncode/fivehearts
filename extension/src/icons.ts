// Category icons: fifteen presets drawn as 24 by 24 SVG paths, each in an outline and a solid form.
// The category-to-preset map lives on this device only; it is not part of the library file.

import { h } from "preact";
import type { VNode } from "preact";
import type { StorageLike } from "./library.ts";

export const ICON_PRESETS = [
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
] as const;
export type IconPreset = (typeof ICON_PRESETS)[number];
export const DEFAULT_ICON: IconPreset = "heart";
export const ICONS_KEY = "fivehearts.icons.v1";

// The name of the all-songs category; it always shows the default icon. Same value as CATEGORY in library.ts.
const OVERALL = "overall";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const VIEW_BOX = "0 0 24 24";

export type IconShape = { d: string; evenodd?: boolean };
type IconForms = { outline: IconShape[]; solid: IconShape[] };

const HEART = "M12 20.5C8 17.6 3.2 14.2 3.2 9.4 3.2 6.7 5.2 4.8 7.6 4.8c1.7 0 3.2.9 4.4 2.5 1.2-1.6 2.7-2.5 4.4-2.5 2.4 0 4.4 1.9 4.4 4.6 0 4.8-4.8 8.2-8.8 11.1z";
const STAR = "M12 2.5 14.35 8.76 21.04 9.07 15.8 13.24 17.58 19.69 12 16 6.42 19.69 8.2 13.24 2.96 9.07 9.65 8.76z";
const SPARKLE = "M12 2.5C12.6 8.6 15.4 11.4 21.5 12 15.4 12.6 12.6 15.4 12 21.5 11.4 15.4 8.6 12.6 2.5 12 8.6 11.4 11.4 8.6 12 2.5z";
const BOLT = "M13.2 2.8 5.4 13.4h5.6l-1 7.8 7.8-10.6h-5.6z";
const FLAME = "M12 2.8C13.4 6.2 17.6 8.4 17.6 13.6 17.6 17.6 15.1 20.8 12 20.8 8.9 20.8 6.4 17.6 6.4 13.6 6.4 10.8 7.9 9 9.2 7.6 9.5 9.6 10.4 10.6 11.4 11 10.9 8.2 11.2 5.2 12 2.8z";
const CROWN = "M3.5 8.2 7.6 12.4 12 5.2 16.4 12.4 20.5 8.2 18.6 18.4H5.4z";
const DIAMOND = "M12 21 3.4 9.2 6.6 4.2h10.8l3.2 5z";
const BOOKMARK = "M6.4 3.6h11.2v16.8L12 16.6l-5.6 3.8z";
const MOON = "M19.6 14.6A8 8 0 0 1 9.4 4.4a8 8 0 1 0 10.2 10.2z";
const HEAD_LEFT = "M6.6 18.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0";
const HEAD_RIGHT = "M17 16.4a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0";
const LEAF = "M4.8 19.2C4.6 10.4 9.6 5.2 19.6 4.4c.2 9.8-4.8 14.8-14.8 14.8z";
const VINYL_OUTER = "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0";
const VINYL_HOLE = "M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0";
const BAND_STROKE = "M5 14V12a7 7 0 0 1 14 0v2";
const BAND_SOLID = "M4.2 14V12a7.8 7.8 0 0 1 15.6 0V14h-2.2V12a5.6 5.6 0 0 0-11.2 0V14z";
const CUP_LEFT = "M7 14H5a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 5 20h2z";
const CUP_RIGHT = "M17 14h2a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 19 20h-2z";
const CAPSULE = "M9 4.5a3 3 0 0 1 6 0v6.5a3 3 0 0 1-6 0z";
const MIC_STAND = "M6 11.5a6 6 0 0 0 12 0M12 17.5V20M9 20h6";
const MIC_CRADLE = "M5.2 11.5a6.8 6.8 0 0 0 13.6 0h-1.6a5.2 5.2 0 0 1-10.4 0z";
const FACE_HEAD = "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0";
const FACE_EYE_LEFT = "M7.6 11.5a1.2 1.6 0 1 0 2.4 0 1.2 1.6 0 1 0-2.4 0";
const FACE_EYE_RIGHT = "M14 11.5a1.2 1.6 0 1 0 2.4 0 1.2 1.6 0 1 0-2.4 0";
const FACE_MOUTH = "M10 15q2 1.8 4 0";

// Each preset lists the shapes of its outline form (stroked) and of its solid form (filled).
const PRESET_SHAPES: Record<IconPreset, IconForms> = {
  heart: { outline: [{ d: HEART }], solid: [{ d: HEART }] },
  star: { outline: [{ d: STAR }], solid: [{ d: STAR }] },
  sparkle: { outline: [{ d: SPARKLE }], solid: [{ d: SPARKLE }] },
  bolt: { outline: [{ d: BOLT }], solid: [{ d: BOLT }] },
  flame: { outline: [{ d: FLAME }], solid: [{ d: FLAME }] },
  crown: { outline: [{ d: CROWN }], solid: [{ d: CROWN }] },
  diamond: {
    outline: [{ d: DIAMOND }, { d: "M3.4 9.2h17.2" }, { d: "M9.4 9.2 12 21l2.6-11.8" }],
    solid: [{ d: DIAMOND }],
  },
  bookmark: { outline: [{ d: BOOKMARK }], solid: [{ d: BOOKMARK }] },
  moon: { outline: [{ d: MOON }], solid: [{ d: MOON }] },
  note: {
    outline: [{ d: "M9.2 18.4V5.6l10.4-2v12.8" }, { d: HEAD_LEFT }, { d: HEAD_RIGHT }],
    solid: [
      { d: HEAD_LEFT },
      { d: HEAD_RIGHT },
      { d: "M8.4 5.6h1.6v12.8H8.4z" },
      { d: "M18.8 3.6h1.6v12.8h-1.6z" },
      { d: "M9.2 5.6 19.6 3.6v2.4L9.2 8z" },
    ],
  },
  leaf: { outline: [{ d: LEAF }, { d: "M4.8 19.2 13 11" }], solid: [{ d: LEAF }] },
  vinyl: {
    outline: [{ d: VINYL_OUTER }, { d: VINYL_HOLE }],
    solid: [{ d: VINYL_OUTER + VINYL_HOLE, evenodd: true }],
  },
  headphones: {
    outline: [{ d: BAND_STROKE }, { d: CUP_LEFT }, { d: CUP_RIGHT }],
    solid: [{ d: BAND_SOLID }, { d: CUP_LEFT }, { d: CUP_RIGHT }],
  },
  mic: {
    outline: [{ d: CAPSULE }, { d: MIC_STAND }],
    solid: [{ d: CAPSULE }, { d: MIC_CRADLE }, { d: "M11.2 17.5h1.6V20h-1.6z" }, { d: "M9 19.2h6v1.6H9z" }],
  },
  face: {
    outline: [{ d: FACE_HEAD }, { d: FACE_EYE_LEFT }, { d: FACE_EYE_RIGHT }, { d: FACE_MOUTH }],
    solid: [{ d: FACE_HEAD + FACE_EYE_LEFT + FACE_EYE_RIGHT, evenodd: true }],
  },
};

function shapesOf(preset: IconPreset, solid: boolean): IconShape[] {
  const forms = PRESET_SHAPES[preset];
  return solid ? forms.solid : forms.outline;
}

// An outline shape is stroked; a solid shape is filled and stroked too, with fill-rule evenodd when it is marked so.
// The stroke spreads half its width outside the path, so the solid form strokes the same width: its outer edge then
// matches the outline's, and it does not look 1 to 2 px smaller. An undefined value means the attribute is left out.
function shapeAttributes(shape: IconShape, solid: boolean): Record<string, string | undefined> {
  return {
    d: shape.d,
    fill: solid ? "currentColor" : "none",
    stroke: "currentColor",
    "fill-rule": solid && shape.evenodd ? "evenodd" : undefined,
  };
}

function isIconPreset(value: unknown): value is IconPreset {
  return typeof value === "string" && (ICON_PRESETS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Builds the icon as a Preact node.
export function iconNode(preset: IconPreset, solid: boolean): VNode {
  const paths = shapesOf(preset, solid).map((shape) => h("path", shapeAttributes(shape, solid)));
  return h(
    "svg",
    {
      viewBox: VIEW_BOX,
      width: "1em",
      height: "1em",
      "aria-hidden": "true",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.8",
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    },
    paths,
  );
}

// Builds the same icon as a DOM element; it never parses markup.
export function iconElement(preset: IconPreset, solid: boolean, doc: Document): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NAMESPACE, "svg") as SVGSVGElement;
  const attributes: Record<string, string> = {
    viewBox: VIEW_BOX,
    width: "1em",
    height: "1em",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.8",
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
  };
  for (const name of Object.keys(attributes)) {
    svg.setAttribute(name, attributes[name]!);
  }
  for (const shape of shapesOf(preset, solid)) {
    const element = doc.createElementNS(SVG_NAMESPACE, "path");
    const pathAttributes = shapeAttributes(shape, solid);
    for (const name of Object.keys(pathAttributes)) {
      const value = pathAttributes[name];
      if (value !== undefined) {
        element.setAttribute(name, value);
      }
    }
    svg.appendChild(element);
  }
  return svg;
}

// Returns the preset for a category; the default for "overall", a missing key and an unknown preset.
export function iconFor(map: Record<string, IconPreset>, category: string): IconPreset {
  if (category === OVERALL || !Object.hasOwn(map, category)) {
    return DEFAULT_ICON;
  }
  const preset: unknown = map[category];
  return isIconPreset(preset) ? preset : DEFAULT_ICON;
}

// Returns the same map for "overall"; otherwise a new map with the category set to the preset.
export function withIcon(map: Record<string, IconPreset>, category: string, preset: IconPreset): Record<string, IconPreset> {
  if (category === OVERALL) {
    return map;
  }
  return Object.assign({}, map, { [category]: preset });
}

// Returns a new map where the key moved to the new name. The argument is not changed.
export function renameIcon(map: Record<string, IconPreset>, from: string, to: string): Record<string, IconPreset> {
  const next = Object.assign({}, map);
  if (!Object.hasOwn(map, from)) {
    return next;
  }
  const preset = map[from];
  delete next[from];
  if (preset !== undefined) {
    next[to] = preset;
  }
  return next;
}

// Returns a new map without the category. The argument is not changed.
export function dropIcon(map: Record<string, IconPreset>, category: string): Record<string, IconPreset> {
  const next = Object.assign({}, map);
  delete next[category];
  return next;
}

// Reads the device map. Blocked storage, bad JSON and a non-object give {}; unknown presets are dropped.
export function loadIcons(storage: StorageLike): Record<string, IconPreset> {
  let text: string | null;
  try {
    text = storage.getItem(ICONS_KEY);
  } catch (error) {
    return {};
  }
  if (typeof text !== "string") {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return {};
  }
  if (!isRecord(parsed)) {
    return {};
  }
  const map: Record<string, IconPreset> = {};
  for (const category of Object.keys(parsed)) {
    const preset = parsed[category];
    if (isIconPreset(preset)) {
      map[category] = preset;
    }
  }
  return map;
}

// Returns false instead of throwing when storage refuses the write.
export function saveIcons(storage: StorageLike, map: Record<string, IconPreset>): boolean {
  try {
    storage.setItem(ICONS_KEY, JSON.stringify(map));
    return true;
  } catch (error) {
    return false;
  }
}
