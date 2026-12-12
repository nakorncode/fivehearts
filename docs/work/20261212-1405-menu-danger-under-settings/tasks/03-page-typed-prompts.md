---
id: 03
status: done
blocked_by: [01, 02]
owns: [extension/src/page.ts]
---

# Ask for the typed phrase before either reset deletes anything

## Goal

Reset everything and Reset total views ask with `window.prompt`, and delete only when the answer matches the phrase.

## Acceptance

- [x] `resetEverything` in `extension/src/page.ts` keeps its sync refusal, then calls `window.prompt` with the text "Type delete everything to delete everything on this device. This cannot be undone." It calls `clearDevice` only when `typedMatches(answer, EVERYTHING_PHRASE)` is true. Otherwise it sets the menu status to "Nothing was deleted: type the phrase exactly to confirm." and returns. Its other behaviour is unchanged.
- [x] `resetViews` calls `window.prompt` with the text "Type delete views to delete every play count on this device. Ratings and songs stay." It calls `resetPlays` only when `typedMatches(answer, VIEWS_PHRASE)` is true. Otherwise it sets the same notice of the previous item. The status texts for a done reset and a blocked reset are unchanged.
- [x] A cancelled prompt (null) is handled by `typedMatches` and gives the same notice as a wrong text.
- [x] The constant for the notice sits next to the other status texts of the page.
- [x] The page keeps its existing DOM calls and writes no HTML strings.
- [x] From the `extension` folder, `npx tsc -p tsconfig.json --noEmit` exits 0, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\tsc-prompts.txt`; no `error TS` line is allowed.
- [x] From the `extension` folder, `node --test "test/*.test.ts"` passes every test, with output sent to `...\scratchpad\unit-prompts.txt`; read the totals from that file.

## Notes

- Read `extension/src/page.ts` around `resetEverything`, `resetViews` and the status constants first. `typedMatches`, `EVERYTHING_PHRASE` and `VIEWS_PHRASE` come from `extension/src/reset.ts` (task 01).
- Do not add a second prompt or a second confirmation; the typed phrase replaces the OK dialog.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Do not run the end-to-end suite here.
- Ran `npx tsc -p tsconfig.json --noEmit` in `extension`: exit 0, zero `error TS` lines in tsc-prompts.txt.
- Ran `node --test "test/*.test.ts"` in `extension`: 244 tests, 244 pass, 0 fail (unit-prompts.txt).
- Added `RESET_NOT_CONFIRMED` beside the other reset status texts; the typed-phrase checks in both resets use `typedMatches`.
