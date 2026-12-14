---
id: 03
status: done
blocked_by: [02]
owns: [extension/src/table-rows.ts, extension/test/table-rows.test.ts]
---

# Song table rows: a rating group for the hearts, and a title that plays the song

## Goal

Each heart cell is one rating group. A song title is a play button when the table gives a play handler, and plain text
when it does not. The watch-page link is gone.

## Acceptance

- [x] A category's heart cell renders one `span` with the class `fh-rating` that holds its five buttons. Test: `table-rows.test.ts`.
- [x] `TableRowsProps` has an optional `onPlay: (videoId: string) => void`. When it is given, the title renders as a `button` with the class `fh-title-play`, `aria-label` `Play <title>`, and a click calls `onPlay` with the row's video id. When it is not given, the title renders as plain text. Test: `table-rows.test.ts`.
- [x] No title cell contains a link to a watch page. The artist and album cells keep their search links. Test: `table-rows.test.ts`.
- [x] A heart button still calls `onRate` with the row's video id, the category name and the level, and a click on the current count still sends 0. Existing tests pass.
- [x] `watchUrl` is removed if nothing else reads it, and its test is removed with it.

## Notes

- Import `RATING_CLASS` from `./hearts-control.ts`.
- `heartButtons` currently returns an array of five buttons. Make it return one `span` with `className: RATING_CLASS` whose children are the five buttons. `cellContent` returns that span.
- In `cellContent`, the title branch: when `onPlay` is given, return `h("button", { type: "button", className: "fh-title-play", "aria-label": "Play " + text, onClick: () => onPlay(row.videoId) }, text)`, where `text` is the title or the video id when the title is empty, as the cell does now. When it is not given, return the text as the cell does now.
- Pass `onPlay` through `tableRows`' props. Its caller, `table-dialog.ts`, is changed in a later task, so `onPlay` is optional here.
- Tests first, in `test/table-rows.test.ts`: the rating group wrapper, the title button with a handler, the plain title without one, the absence of a watch link, and the rate click. Run `node --test test/table-rows.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- Test file `node --test test/table-rows.test.ts`: 25 tests, 25 pass, 0 fail (red run before the source change: 5 fail).
- `npm --prefix extension run check`: pass, 388 tests, 388 pass, 0 fail.
- Untitled row, play button: the spec says the text falls back to the video id; the plain-text branch keeps the old
  empty text, as the spec says.
