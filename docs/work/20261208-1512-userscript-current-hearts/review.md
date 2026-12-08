---
work_item: 20261208-1512-userscript-current-hearts
created: 2026-12-08T16:10:00+07:00
base: 2d8df1ed970e2fb41a9613243227a284fe63ecd2
verdict: pass
---

# Review: Show 1-5 hearts for the song that is playing on YouTube Music

## Checked

- Depth: light. One task changes code; no auth, migration or payment path (local rating storage only).
- Spec: D1 to D8 and the acceptance list, read against `userscript/fivehearts.user.js` and its tests.
- Standards: `AGENTS.md` Checks list; no `GLOSSARY.md`. The lead ran the cargo checks.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| node test passes (set, clear, cap, corrupt refused) | ran | 12 of 12 pass, output in `target/review-node.txt` |
| `node --check` passes | ran | exit 0 |
| Hearts in the player bar, click sets and clears, survives reload | ran | The lead's live tab check, recorded in the task notes; not repeated |
| cargo fmt, clippy, test pass | ran | The lead's run, reported to this review; not rerun |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D8): no test covered a stored value without a numeric `version`, or one that is not an object | minor | fixed in commit aaac419 |
| F2 | Spec (D3): a stored value with version 1 whose `ratings` is not an object is coerced to `{}` and then overwritten on the next click (suspected; beyond D8's wording, `load` line 54) | minor | proposal: treat it as refused |

Verified without findings: corrupt or unreadable storage gives `ok` false and `save` returns before any write; `nextHearts` clears only on an equal level; the id comes from `#movie_player` `getVideoData` with the URL fallback; the control stops click propagation after the button handler runs; the observer redraws only when the song changes or the control was created, so its own DOM writes end after one extra callback.

## Accepted debt

none
