---
id: 07
status: done
blocked_by: [01, 03]
owns: [extension/src/hearts-control.ts, extension/test/hearts-control.test.ts]
---

# Add the five-heart control for the player bar and the drawing it shares with the rows

## Goal

`extension/src/hearts-control.ts` places five heart buttons beside YouTube Music's like and dislike buttons
and draws any five-heart control with the category icon. Task 08 uses it for the player bar and the rows.

## Acceptance

- [x] `barTarget(bar)` returns the dislike renderer's parent and the dislike renderer itself; without a dislike
  renderer it uses the like renderer; without either it returns `null`.
- [x] `mountBarHearts(bar, doc, onRate)` inserts one `div` with class `fh-player-hearts` and five buttons after the
  dislike renderer. A second call on the same bar returns the same element and adds nothing.
- [x] Clicking button `n` calls `onRate(n)`. Its click, dblclick, pointerdown and mousedown do not reach the bar.
- [x] `drawHearts(control, hearts, preset, enabled, doc)` gives each button `n` an icon whose solid form is used for
  `n <= hearts`; buttons above it are outline. `enabled: false` disables all five.
- [x] A second `drawHearts` with the same arguments writes nothing to the DOM.
- [x] No `innerHTML`.

## Notes

- Constants: `PLAYER_HEARTS_CLASS = "fh-player-hearts"`; each button has `aria-label` `Rate n of 5 hearts`.
- Element selectors: `ytmusic-dislike-button-renderer` and `ytmusic-like-button-renderer`. Search inside the bar with
  `querySelector`. The bar is `ytmusic-player-bar`, passed in by the caller.
- Icons: use `iconElement` from `icons.ts` (task 03). Each button holds one `svg`, replaced only when its form changes.
- Skip work when `control.dataset.shown` already matches `${enabled}:${hearts}:${preset}`, so the page observer does not loop.
- Buttons use the class `fh-ui` from `style.ts` on the control, so `BASE_CSS` applies. Do not add styles here beyond
  the control's own size and gap, which go in a `CONTROL_CSS` string exported from this file.
- Tests first, one file at a time: `node --test test/hearts-control.test.ts`. Use jsdom as the other tests do.
- Do not write HTML strings. Do not change other files.

## Result

- `node --test test/hearts-control.test.ts`: 14 tests, 14 pass, 0 fail (before the module existed: 1 file failure, as expected).
- `npm --prefix extension run check`: pass. Typecheck and build ran clean; `npm test` 357 tests, 357 pass, 0 fail.
- Files changed: `extension/src/hearts-control.ts` (new), `extension/test/hearts-control.test.ts` (new).
