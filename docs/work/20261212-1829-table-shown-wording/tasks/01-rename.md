---
id: 01
status: open
blocked_by: []
owns: [extension/src/table-rows.ts, extension/src/table-dialog.ts, extension/test/table-rows.test.ts]
---

# Song table: rename "on this page" and allOnPage to "shown" and allShown

## Goal

When this task is done, the select-all box of the song table reads "Select all shown songs", its property is named
`allShown`, and no source or test file under extension/ still says "on this page" or "allOnPage".

## Acceptance

- [ ] `extension/src/table-rows.ts` labels the select-all box "Select all shown songs", renames the property `allOnPage` to `allShown` in its props type and its destructuring, and its comment says every shown row is selected.
- [ ] `extension/src/table-dialog.ts` passes `allShown:` where it passed `allOnPage:`. Its behaviour does not change.
- [ ] `extension/test/table-rows.test.ts` names the label and the property with the new words in the test titles and the selectors, and its expectations still hold.
- [ ] A search of `extension/` (excluding node_modules) finds no "on this page" and no "allOnPage".
- [ ] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes.

## Notes

- The exact lines as of this task's start:
  - `extension/src/table-rows.ts` line 22 (the comment "True when every row on this page is selected."), line 23 (`allOnPage: boolean;`), line 102 (the destructuring), line 122 (the aria-label "Select all on this page"), line 123 (`checked: allOnPage`).
  - `extension/src/table-dialog.ts` line 172 (`allOnPage: visible.length > 0 && ...`).
  - `extension/test/table-rows.test.ts` line 51 (`allOnPage: false,`), line 178 (the test title "the select-all box is labelled and follows allOnPage"), line 180 (the selector with the label), line 199 (the title "... reports the page state").
- Change the wording and the name only. Do not change what the box selects: it selects the shown rows, as before.
- Do not change `docs/` files, the spec, or the roadmap. The lead writes them.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and the e2e suite once in the foreground with a 600000 ms timeout; send both outputs to files too.
- Do not commit. The lead commits.
