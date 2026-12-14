---
id: 01
status: done
blocked_by: []
owns: [extension/src/icons.ts, extension/test/icons.test.ts, extension/test/menu-panel.test.ts, extension/test/menu.test.ts]
---

# Fifteen icon presets, each with an outline and a solid form, and a solid note that fills its stems

## Goal

`icons.ts` offers fifteen presets. Each preset is a list of outline shapes (stroked) and a list of solid shapes (filled). The solid note fills its heads, stems and beam.

## Acceptance

- [x] `ICON_PRESETS` is exactly `["heart", "star", "sparkle", "bolt", "flame", "crown", "diamond", "bookmark", "moon", "note", "leaf", "vinyl", "headphones", "mic", "face"]`, and `DEFAULT_ICON` is still `"heart"`. Test: `icons.test.ts`.
- [x] Every preset has at least one outline shape and at least one solid shape. Outline shapes draw with `fill="none"` and `stroke="currentColor"`. Solid shapes draw with `fill="currentColor"` and `stroke="none"`, and a solid shape with `evenodd: true` also has `fill-rule="evenodd"`. Test: `icons.test.ts`.
- [x] The solid note has five shapes: two heads, two stems and the beam. Test: `icons.test.ts`.
- [x] `iconNode` and `iconElement` draw the same shapes for the same preset and form. Test: `icons.test.ts`.
- [x] The menu's icon strip shows fifteen buttons, one for each preset. Test: `menu-panel.test.ts`.
- [x] `loadIcons`, `saveIcons`, `iconFor`, `withIcon`, `renameIcon` and `dropIcon` keep their behaviour. Existing tests in `icons.test.ts` still pass, except those that pinned the six old presets or the old solid pattern.

## Notes

Replace `PathSpec` and `PRESET_PATHS` with the shapes below. Keep the exported names and signatures: `iconNode(preset, solid)`, `iconElement(preset, solid, doc)`, and the rest of the exports.

Use this type and draw rule:

```ts
export type IconShape = { d: string; evenodd?: boolean };
type IconForms = { outline: IconShape[]; solid: IconShape[] };
```

- The `<svg>` root keeps `viewBox="0 0 24 24"`, `width="1em"`, `height="1em"`, `aria-hidden="true"`, `stroke-width="1.8"`, `stroke-linejoin="round"`, `stroke-linecap="round"`. It has no fill or stroke of its own for the shapes.
- An outline shape becomes a `<path>` with `fill="none"` and `stroke="currentColor"`.
- A solid shape becomes a `<path>` with `fill="currentColor"` and `stroke="none"`, plus `fill-rule="evenodd"` when `evenodd` is true.
- Use `undefined` to leave an attribute out in Preact's `h`, and `setAttribute` only when the value exists in `iconElement`.

The shapes, in 24 by 24 units. Copy the strings exactly.

```ts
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
```

Then build `PRESET_SHAPES: Record<IconPreset, IconForms>`:

- heart: outline `[HEART]`, solid `[HEART]`
- star: outline `[STAR]`, solid `[STAR]`
- sparkle: outline `[SPARKLE]`, solid `[SPARKLE]`
- bolt: outline `[BOLT]`, solid `[BOLT]`
- flame: outline `[FLAME]`, solid `[FLAME]`
- crown: outline `[CROWN]`, solid `[CROWN]`
- diamond: outline `[{ d: DIAMOND }, { d: "M3.4 9.2h17.2" }, { d: "M9.4 9.2 12 21l2.6-11.8" }]`, solid `[DIAMOND]`
- bookmark: outline `[BOOKMARK]`, solid `[BOOKMARK]`
- moon: outline `[MOON]`, solid `[MOON]`
- note: outline `[{ d: "M9.2 18.4V5.6l10.4-2v12.8" }, HEAD_LEFT, HEAD_RIGHT]`, solid `[HEAD_LEFT, HEAD_RIGHT, { d: "M8.4 5.6h1.6v12.8H8.4z" }, { d: "M18.8 3.6h1.6v12.8h-1.6z" }, { d: "M9.2 5.6 19.6 3.6v2.4L9.2 8z" }]`
- leaf: outline `[LEAF, { d: "M4.8 19.2 13 11" }]`, solid `[LEAF]`
- vinyl: outline `[VINYL_OUTER, VINYL_HOLE]`, solid `[{ d: VINYL_OUTER + VINYL_HOLE, evenodd: true }]`
- headphones: outline `[{ d: BAND_STROKE }, { d: CUP_LEFT }, { d: CUP_RIGHT }]`, solid `[BAND_SOLID, CUP_LEFT, CUP_RIGHT]`
- mic: outline `[CAPSULE, { d: MIC_STAND }]`, solid `[CAPSULE, MIC_CRADLE, { d: "M11.2 17.5h1.6V20h-1.6z" }, { d: "M9 19.2h6v1.6H9z" }]`
- face: outline `[FACE_HEAD, FACE_EYE_LEFT, FACE_EYE_RIGHT, FACE_MOUTH]`, solid `[{ d: FACE_HEAD + FACE_EYE_LEFT + FACE_EYE_RIGHT, evenodd: true }]`

Where a form is the same shape as the other, reuse the string; where a `{ d }` appears inside an array, the shape has no `evenodd`.

Work in this order:

1. Write the failing tests first in `test/icons.test.ts`: the fifteen names in order, the outline and solid attributes, the note's five solid shapes, the face's evenodd solid, and the `iconNode`/`iconElement` match. Update the menu-panel test in `test/menu-panel.test.ts` that pinned six buttons, so it expects fifteen.
2. Replace the data and the draw functions.
3. Run `node --test test/icons.test.ts` and `node --test test/menu-panel.test.ts` from `extension/`, each writing its output to a file in the scratchpad, and read the totals from the file.
4. At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.

Do not write HTML strings. Do not change any other file. Do not change this task's status or its acceptance ticks; the lead does that.

## Result

- `node --test test/icons.test.ts`: 18 tests, 18 pass, 0 fail (before the source change: 18 tests, 10 pass, 8 fail).
- `node --test test/menu-panel.test.ts`: 21 tests, 21 pass, 0 fail.
- `npm --prefix extension run check`: FAILS. 377 tests, 376 pass, 1 fail. The failing test is
  `choosing a preset from a category row calls setIcon and closes the strip` in `extension/test/menu.test.ts:249`,
  which asserts `6` preset buttons (`15 !== 6`). That file is outside this task's `owns` list, so it was not changed.
- Lead, after moving `test/menu.test.ts` into this task's owns and changing its strip count at line 249 from 6 to 15: `npm --prefix extension run check` passes, 377 tests, 0 fail (output in the scratchpad, t01-lead-check.txt). The lead also ticked the acceptance items after reading the diff and the test totals above.
