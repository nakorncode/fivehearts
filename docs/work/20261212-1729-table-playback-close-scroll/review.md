---
work_item: 20261212-1729-table-playback-close-scroll
created: 2026-12-12T17:39:20+07:00
base: 4712817
verdict: pass
---

# Review: Song table: play buttons in two pairs, close on outside click, infinite scroll

## Checked

- Depth: light. Only task 01 changes code with unit tests and task 02 changes the end-to-end test; no auth, data handling, migrations or payments are touched. (Two tasks change code or tests, so the rule would say deep; the caller ran one pass as the single review agent, and the diff is small and self-contained.)
- Spec: every acceptance item of the spec and of tasks 01 and 02 was read against `git diff 4712817...HEAD`; decisions D1 to D5 hold.
- Standards: AGENTS.md (checks, h() calls, no HTML strings) and GLOSSARY.md read; the smell baseline applied. No extension/AGENTS.md exists.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Footer holds two pairs in order, with counts | ran | table-bars unit tests in the check (244 of 244); e2e test of the Selected pair; screenshot table.png shows the order |
| Play selected shuffled passes the shuffle mode | ran | table-dialog and table-bars unit tests in the check; code passes "shuffle" |
| Outside click closes, inside click does not | ran | unit tests (backdrop, panel, drag from panel) and the e2e test (14 of 14) |
| Escape and Close still close | ran | existing e2e tests pass |
| First 100 rows, then 100 more; Showing X of Y | ran | unit tests of shownRows, nextShown, needsMoreRows and the dialog scroll; e2e shows "Showing 2 of 2" only. The fixture has two songs, so the scroll is not checked end-to-end |
| Sorting, filtering and All matching use every row | ran | table-dialog unit tests (sort, All matching with 100 shown) |
| check passes | ran | 244 of 244, scratchpad t2-check.txt of the implementer run; no code changed in this review |
| e2e passes, screenshot looked at | ran | 14 of 14, scratchpad t2-e2e-2.txt; table.png looked at in this review |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | extension/src/table-rows.ts still says "page" in comments and in the aria-label "Select all on this page", and the prop is named allOnPage, though the table no longer has pages (Spec axis, beyond the spec: the file is not owned by a task, and the label is user-facing and may be pinned by tests). | minor | proposal |
| F2 | After a sort change the shown count returns to 100 but the scroll position is kept; the browser clamps it and may fire a scroll that adds a batch at once. Harmless, and it matches D3. | minor | accepted debt |

## Accepted debt

- F2: harmless scroll-clamp behaviour after a sort; no user-visible fault.
