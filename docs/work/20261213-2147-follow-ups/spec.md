---
id: 20261213-2147-follow-ups
status: active
created: 2026-12-13T21:47:00+07:00
kind: chore
---

# Two follow-ups: the song table's select-all prop and a report time

## Problem

After R55 the song table's select-all box says shown, but its prop is still named onSelectPage, so the code still speaks of pages. The report of work item 20261212-1712-remove-browser-sync gives 19:10 as its created time, but that work item closed at 17:23:22.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Rename the prop onSelectPage to onSelectShown in the table rows, the table dialog and the table rows test, and rename the test's record key selectPage to selectShown. | The table has no pages, and R55 already renamed the wording to shown. | the user's words, 2026-12-13: the order to run loom-implement with this change |
| D2 | Set the created time of the report of work item 20261212-1712-remove-browser-sync to 2026-12-12T17:23:22+07:00. | That is the time of its closing commit, 7b98f4b. | git history of work item 20261212-1712-remove-browser-sync |
| D3 | Put both changes in this one work item, with one task each. | Both are small and unrelated; one branch and one merge keep the run simple. | noted by assistant |

Withdrawn: none.

## Acceptance

- [ ] `grep -rn "onSelectPage\|selectPage" extension/src extension/test` prints nothing.
- [ ] `npm --prefix extension run check` passes with 266 tests passing and none failing, the same count as before the change.
- [ ] Line 3 of the report of work item 20261212-1712-remove-browser-sync reads created 2026-12-12T17:23:22+07:00, and no other line of that report changes.
- [ ] The branch changes only the paths its two tasks own, and this work item's folder.

## Out of scope

- The table's other names and its behaviour.
- The historical report of work item 20261212-1829-table-shown-wording, which mentions the old name and stays as written.
- The set-aside album-art work and the song video mode branch.
- Pushing, and opening a pull request.

## Technical shape

Two independent edits. The first renames one property and one test record key, with no behaviour change. The second corrects one line in a closed work item's report.

## Registration points

none: the change touches none of the places the registration list names.

## Risks and unverified facts

- The set-aside album-art work item 20261212-1828-table-album-art is open on its remote branch and owns the same table files. Its next merge needs the new name. Its spec status is open, so this run does not stop for it.

## Provenance

- The follow-ups in the handoff note of 2026-12-12 and the owner's order of 2026-12-13. The references and the closing commit were checked in this run with grep and git log.
