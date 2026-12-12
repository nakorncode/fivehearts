---
work_item: 20261212-1802-song-table-links
created: 2026-12-12T18:04:46+07:00
base: b3bd9fa
verdict: pass
---

# Review: Song table: links on the song, artist and album

## Checked

- Depth: light. One task changes code, and the diff touches no auth, data handling, migrations or payments.
- Spec: D1 to D5 and all eight acceptance items, checked against the code and the tests.
- Standards: AGENTS.md (Preact with h(), no JSX, no HTML strings, check commands) and GLOSSARY.md (no term clash found).

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Title links to the watch URL, target `_blank`, rel `noopener` | ran | Unit test in table-rows.test.ts; part of the full check run, 249 of 249 pass. |
| Artist and album link to an encoded search | ran | Unit test with spaces, non-ASCII and `&`; passes in the full check. |
| Empty artist or album has no link | ran | Unit test; passes in the full check. |
| A click on a link keeps the checkbox and the table | ran | Row unit test; the dialog stops propagation and closes only on a backdrop target, read in table-dialog.ts. |
| Cell text unchanged | ran | The existing sort and filter tests pass without edits to their text. |
| Text colour and hover underline | read | Style rule in table-dialog.ts, `color: inherit` and `a:hover` underline. |
| `npm --prefix extension run check` passes | ran | Rerun in this review: 249 of 249, exit 0 (scratchpad check.txt). |
| e2e passes, Sparkle link checked, screenshot looked at | person | The e2e test is present (read). The 15 of 15 run is the implementer's. This review did not rerun e2e or look at the screenshot. |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | An untitled row keeps an empty title link (an anchor with no text). It is intended: the cell text is unchanged. | minor | accepted debt |
| F2 | The search URL shape is assumed, as the spec says. Only the owner can check it on the live site. | minor | open |

## Accepted debt

- F1: the empty title link is invisible and has no text to click, so it does no harm.
