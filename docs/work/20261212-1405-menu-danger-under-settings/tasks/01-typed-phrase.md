---
id: 01
status: done
blocked_by: []
owns: [extension/src/reset.ts, extension/test/reset.test.ts]
---

# Add the typed-phrase check for the two resets

## Goal

One pure function decides whether a typed answer confirms a reset, so that the page and the tests use the same rule.

## Acceptance

- [x] `extension/src/reset.ts` exports `EVERYTHING_PHRASE` (`"delete everything"`), `VIEWS_PHRASE` (`"delete views"`) and `typedMatches(answer: string | null, phrase: string): boolean`.
- [x] `typedMatches` returns false when the answer is null (Cancel), and true only when `answer.trim()` equals `phrase` exactly, case-sensitive. An empty answer, a different text, or the phrase with different case returns false.
- [x] `extension/test/reset.test.ts` covers: null, empty, a wrong text, the phrase in upper case, the exact phrase, the exact phrase with spaces around it, and each of the two phrases against the other one. The existing tests in that file still pass.
- [x] From the `extension` folder, `node --test test/reset.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Before the code change, the new tests were run and failed at import: `node --test test/reset.test.ts` reported 1 test, 0 pass, 1 fail, because the new exports were missing.
- After the change, `node --test test/reset.test.ts` reported 12 tests, 12 pass, 0 fail (exit 0), in `typed-phrase.txt`.
- `npx tsc -p tsconfig.json --noEmit` exited 0 with no `error TS` line, in `tsc-phrase.txt`.

## Notes

- Read `extension/src/reset.ts` and `extension/test/reset.test.ts` first. Keep `DEVICE_KEYS` and `clearDevice` unchanged.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the test file with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\typed-phrase.txt`, and read the totals from that file.
- Also run `npx tsc -p tsconfig.json --noEmit` from the extension folder, with output sent to `...\scratchpad\tsc-phrase.txt`; no `error TS` line is allowed in that file.
