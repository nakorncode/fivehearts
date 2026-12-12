---
work_item: 20261212-1809-table-row-hearts
created: 2026-12-12T18:14:39+07:00
base: d84ce48
verdict: pass
---

# Review: Song table: set a song's hearts on its row

## Checked

- Depth: deep by the rule (two tasks change code), reviewed in one pass because loom-implement started this single sub-agent.
- Spec: D1 to D5 and every acceptance item of the spec and of tasks 01 and 02, read against the code and the tests.
- Standards: AGENTS.md (checks, h() calls, English artifacts) and the smell baseline. No GLOSSARY.md terms are misused.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Five buttons per category cell, filled and outlined | ran | table-rows.test.ts cell text and button count; run alone, 18 of 18 |
| Click n sets n, click on the current count sets 0 | ran | table-rows.test.ts (onRate calls) and table-dialog.test.ts (host rate log) |
| A rating keeps its row, updated in place | ran | table-state.test.ts rateRow; table-dialog.test.ts row stays after a rating to 0 |
| Same save as a page button, active category unchanged | ran | e2e test "a heart in the table rates that row's category" (e2e 16 of 16, run by the implementer); page.ts rate reads and writes the given category with the same loved-date rule |
| Labels follow D5 | ran | table-rows.test.ts label tests, including the untitled fallback added in F1 |
| `npm --prefix extension run check` | ran | 265 of 265, 0 type errors: C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad\review-check.txt |
| e2e passes, one test sets a row's hearts, screenshot looked at | ran | 16 of 16 in the implementer's run (scratchpad e2e-02.txt); the lead looked at the screenshot. Not rerun here. |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec / D5: the label falls back to the video id for an untitled row, but no test covered it (table-rows.ts heartButtons). | minor | fixed in commit 000beea |
| F2 | Spec / D4: five outlined hearts conflict with the R49 decision to keep filled text in the category columns. The spec marks D4 as proposed. | minor | open: owner must choose between the two looks |
| F3 | Spec / D2: a rated row stays even when it leaves the filter. Proposed reading; the code follows it. | minor | open: owner may change it, a small change |
| F4 | Spec / D5: the label names the video id for an untitled row, a small addition beyond the wording of D5. | minor | accepted debt |

## Accepted debt

- F4: the id fallback keeps the label free of an empty part; the wording of D5 does not mention it.
