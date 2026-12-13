---
id: 03
status: done
blocked_by: []
owns: [extension/src/icons.ts, extension/test/icons.test.ts]
---

# Add the six category icons and their device-only store

## Goal

`extension/src/icons.ts` gives the six icon presets, one builder for Preact and one for plain DOM, and
a store on this device that maps each category to its preset.

## Acceptance

- [x] `ICON_PRESETS` is `["heart", "bolt", "bookmark", "moon", "note", "leaf"]`, and `DEFAULT_ICON` is `"heart"`.
- [x] Each preset's `iconNode` and `iconElement` render an `svg` with `viewBox="0 0 24 24"`; the solid form
  fills only the paths marked `fill: true`, and the outline form fills none.
- [x] `iconFor(map, "overall")` is `"heart"`, and so is `iconFor` of a missing or unknown name.
- [x] `withIcon(map, "overall", "bolt")` returns the same map, and `withIcon(map, "slow", "bolt")` returns a new map with `slow` set.
- [x] `renameIcon(map, "slow", "fast")` moves the key; `dropIcon(map, "slow")` removes it.
- [x] `loadIcons` returns `{}` for `null`, for bad JSON and for a non-object, and drops entries whose preset is unknown.
- [x] `saveIcons` returns `false` and does not throw when `setItem` throws.

## Notes

- Imports end in `.ts`, as the other files in `src` do. Import `h` and `VNode` from `"preact"`, and
  `StorageLike` as a type from `"./library.ts"`.
- Presets: each preset is an array of `{ d: string; fill: boolean }` in `PRESET_PATHS: Record<IconPreset, ...>`.
  Use exactly these paths:
  - heart: `M12 20.5C8 17.6 3.2 14.2 3.2 9.4 3.2 6.7 5.2 4.8 7.6 4.8c1.7 0 3.2.9 4.4 2.5 1.2-1.6 2.7-2.5 4.4-2.5 2.4 0 4.4 1.9 4.4 4.6 0 4.8-4.8 8.2-8.8 11.1z`, fill true.
  - bolt: `M13.2 2.8 5.4 13.4h5.6l-1 7.8 7.8-10.6h-5.6z`, fill true.
  - bookmark: `M6.4 3.6h11.2v16.8L12 16.6l-5.6 3.8z`, fill true.
  - moon: `M19.6 14.6A8 8 0 0 1 9.4 4.4a8 8 0 1 0 10.2 10.2z`, fill true.
  - note: `M9.2 18.4V5.6l10.4-2v12.8`, fill false; `M6.6 18.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0`, fill true;
    `M17 16.4a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0`, fill true.
  - leaf: `M4.8 19.2C4.6 10.4 9.6 5.2 19.6 4.4c.2 9.8-4.8 14.8-14.8 14.8z`, fill true; `M4.8 19.2 13 11`, fill false.
- `iconNode(preset, solid): VNode` builds `h("svg", { viewBox, width: "1em", height: "1em", "aria-hidden": "true",
  fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round", "stroke-linecap": "round" }, ...)`
  with one `h("path", { d, fill })` per entry, where `fill` is `"currentColor"` when `solid` and `fill` is true, else `"none"`.
- `iconElement(preset, solid, doc: Document): SVGSVGElement` does the same with `createElementNS` and `setAttribute`.
  Never use `innerHTML`.
- Store: `ICONS_KEY = "fivehearts.icons.v1"`. `loadIcons(storage: StorageLike): Record<string, IconPreset>` reads with
  a try block, so blocked storage gives `{}`. `saveIcons(storage, map): boolean` returns `false` on a throw.
- `iconFor(map, category): IconPreset` returns `DEFAULT_ICON` for `"overall"`, for a missing key and for an unknown preset.
- Tests first, in `test/icons.test.ts`, with jsdom as the other tests do. Check one file at a time:
  `node --test test/icons.test.ts`.
- Do not change other files.

## Result

- `node --test test/icons.test.ts`: 15 tests, 15 pass, 0 fail.
- `npm --prefix extension run check` (typecheck, build, full test suite): pass, 298 tests, 298 pass, 0 fail.
- Written in `extension/src/icons.ts` and `extension/test/icons.test.ts`; no other file changed.
