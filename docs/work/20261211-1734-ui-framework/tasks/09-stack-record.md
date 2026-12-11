---
id: 09
status: done
blocked_by: []
owns: [docs/decisions/20261211-1734-stack.md, docs/decisions/20261210-0935-stack.md, AGENTS.md]
---

# Replace the stack decision with its successor

## Goal

A successor stack record restates everything in the old record that still binds, and replaces the line "Framework: none for
now" with Preact 11.3.0 and Preact Signals 2.12.0. The old record is deleted in the same commit, and the instruction file
links to the successor.

## Acceptance

- [x] The successor record exists with a file name ending in `-stack.md`, a frontmatter `work_item` equal to this work item's id, and `status: in-force`.
- [x] The successor restates: the language is TypeScript for all product code, tests and build scripts; the runtime is a Manifest V3 extension for Chrome and Edge on music.youtube.com; the data is stored on the user's device; the delivery parts (build, check, publishing) stay as the old record states them. It states the framework as Preact and Preact Signals, with the reason in the work item's interview.
- [x] The old stack record is deleted, not marked superseded.
- [x] The instruction file's link to the stack decision points to the successor, and nothing else in that file changes.
- [x] Listing the decision records shows only the successor and the sync route record.

Lead notes (written by the lead, not an implementer): the successor is `docs/decisions/20261211-1734-stack.md`. The old record is deleted in the same commit. A grep outside history (closed work items and the research record) finds no live link to the old file. `AGENTS.md` line 52 now links the successor.

## Notes

- Text only: the lead writes this task directly, not an implementer.
- Read the old record before writing the successor, so that nothing that still binds is dropped.
- The successor's Why names the interview's round 1 and round 2 answers, and the research record's date.
- The check is not affected by these files; run `npm --prefix extension run check` once at the end anyway, since the final tree must pass.
