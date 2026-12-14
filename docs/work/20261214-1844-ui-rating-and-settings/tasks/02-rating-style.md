---
id: 02
status: done
blocked_by: []
owns: [extension/src/hearts-control.ts, extension/test/hearts-control.test.ts]
---

# One compact style for every five-icon rating group, and a larger one on the player bar

## Goal

`hearts-control.ts` exports the rating class and one style string that the song table, the song rows and the player
bar share. The player bar's group is larger, and the title play button has a reset style.

## Acceptance

- [x] `RATING_CLASS` is exported and equals `"fh-rating"`. Test: `hearts-control.test.ts`.
- [x] `CONTROL_CSS` contains `.fh-rating { display: inline-flex; align-items: center; gap: 0; }`. Test: `hearts-control.test.ts`.
- [x] `CONTROL_CSS` contains a `.fh-rating button` rule with `width: 22px`, `height: 22px`, `padding: 0`, `border: 0`, `background: none`, `color: var(--fh-muted)` and `font-size: 16px`. Test: `hearts-control.test.ts`.
- [x] `CONTROL_CSS` contains a `.fh-player-hearts button` rule with `width: 28px`, `height: 28px` and `font-size: 20px`. Test: `hearts-control.test.ts`.
- [x] `CONTROL_CSS` contains a `.fh-title-play` rule that resets a button to look like text: no border, no background, no padding, `color: inherit`, `font: inherit`, `text-align: left`, `cursor: pointer`, and underline on hover. Test: `hearts-control.test.ts`.
- [x] The player bar group carries both `fh-player-hearts` and `fh-rating`. Test: `hearts-control.test.ts`.
- [x] `CONTROL_CSS` no longer depends on `.fivehearts-row`; the row selector is removed from it. Test: `hearts-control.test.ts`.
- [x] `drawHearts` and `barTarget` keep their behaviour. Existing tests pass.

## Notes

- Add `export const RATING_CLASS = "fh-rating";` near `PLAYER_HEARTS_CLASS`.
- Rewrite `CONTROL_CSS` as one string with these rules, in this order:
  1. `.fh-rating` as above.
  2. `.fh-rating button` as above, with `display: inline-flex; align-items: center; justify-content: center; margin: 0;` added.
  3. `.fh-player-hearts button { width: 28px; height: 28px; font-size: 20px; }`.
  4. `.fh-title-play` as above.
- Solid icon paths already take the rose colour from `BASE_CSS` (`.fh-ui path[fill="currentColor"]`); do not repeat it here.
- In `mountBarHearts`, the control's class becomes `${UI_CLASS} ${PLAYER_HEARTS_CLASS} ${RATING_CLASS}`.
- The tests read the CSS string and the class names; they do not measure layout.
- Tests first, in `test/hearts-control.test.ts`, then the change. Run `node --test test/hearts-control.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- `node --test test/hearts-control.test.ts` (from `extension/`): 21 tests, 21 pass, 0 fail. Before the change the file failed to load (missing `RATING_CLASS` export), as expected.
- `npm --prefix extension run check`: pass. 384 tests, 384 pass, 0 fail, exit 0.
- Added `RATING_CLASS`, rewrote `CONTROL_CSS` with the four rules, `.fh-title-play:hover` as a separate rule right after `.fh-title-play`, and the player bar group now carries `fh-rating`.
