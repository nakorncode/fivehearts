---
id: 01
status: done
blocked_by: []
owns: [extension/src/style.ts, extension/test/style.test.ts]
---

# Add the shared stylesheet with the design tokens

## Goal

`extension/src/style.ts` exports the stylesheet that every extension surface includes, so no surface
keeps browser default button, select or checkbox looks.

## Acceptance

- [x] `UI_CLASS` is `"fh-ui"` and `POPOVER_CLASS` is `"fh-popover"`.
- [x] `BASE_CSS` sets the colour tokens with exactly these values on `.fh-ui`: `--fh-ink: #171512`,
  `--fh-raised: #221F1A`, `--fh-line: #3B352D`, `--fh-text: #F2ECE4`, `--fh-muted: #9D948A`,
  `--fh-heart: #E4577A`, and `--fh-font` set to `"Segoe UI Variable Text", "Segoe UI", Roboto, system-ui, sans-serif`.
- [x] `BASE_CSS` declares `appearance: none` for `button`, `select` and `input[type="checkbox"]` under `.fh-ui`.
- [x] `BASE_CSS` has a `:focus-visible` rule with a 2px outline.
- [x] `box-shadow` appears exactly once in `BASE_CSS`, inside `.fh-popover`.
- [x] `BASE_CSS` has no `text-transform`, no `letter-spacing` and no `font-family: monospace`.

## Notes

- Export `UI_CLASS`, `POPOVER_CLASS` and `BASE_CSS` from `style.ts`. Pure module: no DOM, no imports.
- `BASE_CSS` rules, in order: the `.fh-ui` token block with `font-family: var(--fh-font); color: var(--fh-text);`;
  the reset for `button`, `select` and `input[type="checkbox"]` with `font: inherit; color: inherit;
  background: transparent; border: 0; border-radius: 8px; margin: 0; cursor: pointer;`;
  checkbox as a 16px box with `border: 1px solid var(--fh-muted); border-radius: 4px;` and, when checked,
  `background: var(--fh-heart); border-color: var(--fh-heart);`;
  select with `background-color: var(--fh-raised); padding: 4px 24px 4px 8px; background-repeat: no-repeat;
  background-position: right 8px center;` and a chevron as a CSS `background-image` data URL (a 10x6 SVG
  stroked `%239D948A`);
  `:focus-visible { outline: 2px solid var(--fh-text); outline-offset: 2px; }`;
  `button:disabled { opacity: .4; cursor: default; }`;
  `button { transition: background-color 120ms; }`;
  `@media (prefers-reduced-motion: reduce) { .fh-ui * { transition: none; } }`;
  `.fh-popover { background: var(--fh-raised); border-radius: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); }`.
- Test file first: read `BASE_CSS` as text and check the acceptance items.
- Check, one test file at a time: `node --test test/style.test.ts`.
- Do not add a runtime dependency. Do not write HTML strings.

## Result

- `node --test test/style.test.ts`: 7 pass, 0 fail (failed before `style.ts` existed, then passed).
- `npm --prefix extension run check`: pass. 273 tests, 273 pass, 0 fail.
