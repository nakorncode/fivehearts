// Category icons: six presets drawn as 24 by 24 SVG paths, each in an outline and a solid form.
// The category-to-preset map lives on this device only; it is not part of the library file.

import { h } from "preact";
import type { VNode } from "preact";
import type { StorageLike } from "./library.ts";

export const ICON_PRESETS = ["heart", "bolt", "bookmark", "moon", "note", "leaf"] as const;
export type IconPreset = (typeof ICON_PRESETS)[number];
export const DEFAULT_ICON: IconPreset = "heart";
export const ICONS_KEY = "fivehearts.icons.v1";

// The name of the all-songs category; it always shows the default icon. Same value as CATEGORY in library.ts.
const OVERALL = "overall";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const VIEW_BOX = "0 0 24 24";

type PathSpec = { d: string; fill: boolean };

// A path marked fill is filled in the solid form; every other path is only stroked.
const PRESET_PATHS: Record<IconPreset, PathSpec[]> = {
  heart: [
    {
      d: "M12 20.5C8 17.6 3.2 14.2 3.2 9.4 3.2 6.7 5.2 4.8 7.6 4.8c1.7 0 3.2.9 4.4 2.5 1.2-1.6 2.7-2.5 4.4-2.5 2.4 0 4.4 1.9 4.4 4.6 0 4.8-4.8 8.2-8.8 11.1z",
      fill: true,
    },
  ],
  bolt: [{ d: "M13.2 2.8 5.4 13.4h5.6l-1 7.8 7.8-10.6h-5.6z", fill: true }],
  bookmark: [{ d: "M6.4 3.6h11.2v16.8L12 16.6l-5.6 3.8z", fill: true }],
  moon: [{ d: "M19.6 14.6A8 8 0 0 1 9.4 4.4a8 8 0 1 0 10.2 10.2z", fill: true }],
  note: [
    { d: "M9.2 18.4V5.6l10.4-2v12.8", fill: false },
    { d: "M6.6 18.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0", fill: true },
    { d: "M17 16.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0", fill: true },
  ],
  leaf: [
    { d: "M4.8 19.2C4.6 10.4 9.6 5.2 19.6 4.4c.2 9.8-4.8 14.8-14.8 14.8z", fill: true },
    { d: "M4.8 19.2 13 11", fill: false },
  ],
};

function pathFill(path: PathSpec, solid: boolean): string {
  return solid && path.fill ? "currentColor" : "none";
}

function isIconPreset(value: unknown): value is IconPreset {
  return typeof value === "string" && (ICON_PRESETS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Builds the icon as a Preact node.
export function iconNode(preset: IconPreset, solid: boolean): VNode {
  const paths = PRESET_PATHS[preset].map((path) => h("path", { d: path.d, fill: pathFill(path, solid) }));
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
  for (const path of PRESET_PATHS[preset]) {
    const element = doc.createElementNS(SVG_NAMESPACE, "path");
    element.setAttribute("d", path.d);
    element.setAttribute("fill", pathFill(path, solid));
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
