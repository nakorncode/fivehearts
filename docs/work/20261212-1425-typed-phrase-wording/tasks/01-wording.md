---
id: 01
status: done
blocked_by: []
owns: [extension/src/page.ts, extension/src/reset.ts, extension/test/reset.test.ts, extension/e2e/extension.test.ts]
---

# Name the phrase in the prompts and the notices, and make the match exact

## Goal

The prompts start with the exact phrase in quotes, each wrong answer shows a notice that names its phrase, and
`typedMatches` no longer trims, as spec decisions D1 to D3 say.

## Acceptance

- [x] `extension/src/reset.ts`: `typedMatches` returns `answer === phrase` for a string answer, and false for null. Its comment says the match is exact: same letters, lowercase, no extra spaces. `EVERYTHING_PHRASE` and `VIEWS_PHRASE` keep their values.
- [x] `extension/test/reset.test.ts`: the test named "typedMatches returns true for the exact phrase with spaces around it" is changed to assert false, and renamed "typedMatches refuses the phrase with spaces around it". Every other test in the file still passes.
- [x] `extension/src/page.ts`, `resetEverything`: the prompt text is exactly `Type "delete everything" exactly to confirm.` + two newlines + `This deletes every rating, category, song detail and loved date on this device. It cannot be undone.`
- [x] `extension/src/page.ts`, `resetViews`: the prompt text is exactly `Type "delete views" exactly to confirm.` + two newlines + `This deletes every play count on this device. Ratings and songs stay.`
- [x] `extension/src/page.ts`: the single `RESET_NOT_CONFIRMED` constant is replaced by two constants next to the other reset status texts: `RESET_NOT_CONFIRMED_EVERYTHING` = `Nothing was deleted. Type "delete everything" exactly, in lowercase with no extra words or spaces, to confirm.` and `RESET_NOT_CONFIRMED_VIEWS` = the same text with `"delete views"`. `resetEverything` shows the first on a non-match, `resetViews` the second.
- [x] `extension/e2e/extension.test.ts`: the Danger test's `hasText` for the notice is changed to `Nothing was deleted. Type "delete everything" exactly, in lowercase with no extra words or spaces, to confirm.`. No other e2e assertion changes.
- [x] From the `extension` folder, `npx tsc -p tsconfig.json --noEmit` exits 0, with no `error TS` line, output in `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\tsc-wording.txt`.
- [x] From the `extension` folder, `node --test "test/*.test.ts"` passes every test, output in `...\scratchpad\unit-wording.txt`; read the totals from that file.

## Notes

- Read `extension/src/reset.ts`, `extension/test/reset.test.ts`, the reset section of `extension/src/page.ts` and the Danger test of `extension/e2e/extension.test.ts` first.
- Write the prompt strings in TypeScript so that the quotes are exact; escape them or use single-quoted strings. The text must match the acceptance lines character for character.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Do not run the end-to-end suite; the lead runs it through a tester.
- Ran `npx tsc -p tsconfig.json --noEmit` in `extension`: exit 0, zero `error TS` lines (`scratchpad\tsc-wording.txt`).
- Ran `node --test "test/*.test.ts"` in `extension`: 244 tests, 244 pass, 0 fail (`scratchpad\unit-wording.txt`).
- Not run here: the e2e suite (lead, through tester). The Danger test's `hasText` now carries the new notice; the wrong answer `delete` still reaches it.
