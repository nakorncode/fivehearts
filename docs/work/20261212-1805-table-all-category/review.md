---
work_item: 20261212-1805-table-all-category
created: 2026-12-12T18:09:23+07:00
base: 78d1526
verdict: pass
---

# Review: Song table: All as the default category

## Checked

- Depth: deep by the rule (both tasks change code and tests). The caller forbade sub-agents, so one reader made both passes, reading the whole diff `78d1526...HEAD`.
- Spec: every acceptance item and decisions D1 to D5, checked against the code and the tests, not the task ticks. D3, D4 and D5 are proposed readings; the owner has not confirmed them. The code follows each as written.
- Standards: AGENTS.md (checks, English artifacts, owned paths). Only `extension/src`, `extension/test` and `extension/e2e/extension.test.ts` changed besides the spec, tasks and roadmap row. No smell found.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Select lists All first, selected on menu open | ran | table-bars tests (option order, value "" shows All); e2e Show songs test reads option 0 text and value and the selected option; e2e 15 of 15 |
| Song shown under All when any category is in range, not otherwise | ran | `selectSongs` null branch read; library and songtable tests (5-in-one, 0-everywhere); check 260 of 260 |
| Category column still sorts and filters by its own category | ran | named-category branch unchanged in `selectSongs`; existing tests pass with unchanged expectations |
| With All, loved dates come from Overall | ran | `getLoved(..., category ?? CATEGORY)` and `selectSongs` null branch; unit tests in library and songtable |
| Category named "All" cannot clash | ran | type `string \| null`; unit tests in library, songtable and table-bars for "All" |
| check passes | ran | review run: 260 of 260, 0 failures, `C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad\review-final-check.txt` |
| e2e passes, test expects All, screenshot looked at | ran | implementer run 15 of 15 (`...\scratchpad\e2e.txt`); not re-run here; `extension/e2e/screenshots/table.png` viewed: Category shows All, two songs |

Decision checks: D1 read (select, `page.ts` opener). D2 read (null, option value ""). D3 read (`names.some(inRange)`). D4 read (Overall for loved dates; `tableCategory` stays CATEGORY). D5 read: no category column drawing code is in the diff.

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | None. No correctness, security or data issue found. Note only: with All, a rating held under a category no longer in the list is ignored (spec says "known category"). | minor | accepted debt |

## Accepted debt

- D3, D4 and D5 remain proposed, not confirmed by the owner. D5 especially needs the owner's word.
- The e2e suite was not re-run in this review.
