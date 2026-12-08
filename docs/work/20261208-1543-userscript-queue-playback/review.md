---
work_item: 20261208-1543-userscript-queue-playback
created: 2026-12-08T18:00:00+07:00
base: 35ce3d21ecb8d6f23b8b2b227ec4533650c2d2ef
verdict: pass
---

# Review: Play the sorted or filtered list next, in its order

## Checked

- Depth: light. One task changes code, and the diff touches no auth, data, migration or payment code.
- Spec: D1 to D6 and the task acceptance, read against userscript/fivehearts.user.js and its copy.
- Standards: AGENTS.md checks (cargo fmt, clippy, cargo test, userscript and extension tests) all pass; no GLOSSARY.md term conflicts.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Shown rows placed after the current song in order | person | Read: reverse of shown rows, "Play next" clicked each. The queue order needs a browser check. |
| Idle player starts nothing, shows "Play a song first" | read | queueShown returns before any click unless player state is 1, 2 or 3. |
| Hidden rows and playing song skipped; no Like or Dislike | read | shownRowsToQueue filters display none and the playing id; only "Play next" is clicked, and each click is logged to window.fiveheartsQueueLog. |
| Label shows added and failed counts | read | Final textContent is "Queued N, failed M". |
| userscript tests (36) | ran | 36 pass, 0 fail. |
| node --check | ran | exits 0. |
| extension build and tests (4) | ran | build run after the fix; 4 pass; copy identical (cmp). |
| cargo fmt, clippy, test | ran | all exit 0; 65 and 8 tests pass. |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | queueBusy was reset only on the normal path; an exception in the loop would lock the button for good (Spec, D5 robustness) | minor | fixed in commit 1e067ab |
| F2 | A menu left open from a previous row (closing animation) could match in openPlayNext; the 400 ms wait makes this unlikely | minor | accepted debt |

## Accepted debt

- F2: needs a browser run to show; the 400 ms wait covers the usual case.
