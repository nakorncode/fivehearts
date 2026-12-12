---
id: 01
status: open
blocked_by: []
owns: [extension/src/reset.ts, extension/test/reset.test.ts]
---

# Add the typed-phrase check for the two resets

## Goal

One pure function decides whether a typed answer confirms a reset, so that the page and the tests use the same rule.

## Acceptance

- [ ] `extension/src/reset.ts` exports `EVERYTHING_PHRASE` (`"delete everything"`), `VIEWS_PHRASE` (`"delete views"`) and `typedMatches(answer: string | null, phrase: string): boolean`.
- [ ] `typedMatches` returns false when the answer is null (Cancel), and true only when `answer.trim()` equals `phrase` exactly, case-sensitive. An empty answer, a different text, or the phrase with different case returns false.
- [ ] `extension/test/reset.test.ts` covers: null, empty, a wrong text, the phrase in upper case, the exact phrase, the exact phrase with spaces around it, and each of the two phrases against the other one. The existing tests in that file still pass.
- [ ] From the `extension` folder, `node --test test/reset.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/reset.ts` and `extension/test/reset.test.ts` first. Keep `DEVICE_KEYS` and `clearDevice` unchanged.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the test file with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\typed-phrase.txt`, and read the totals from that file.
- Also run `npx tsc -p tsconfig.json --noEmit` from the extension folder, with output sent to `...\scratchpad\tsc-phrase.txt`; no `error TS` line is allowed in that file.
