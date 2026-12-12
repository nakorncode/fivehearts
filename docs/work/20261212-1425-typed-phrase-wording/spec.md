---
id: 20261212-1425-typed-phrase-wording
status: active
created: 2026-12-12T14:25+07:00
kind: change
---

# Name the typed phrase in the prompts and in the notice, and match it exactly

## Problem

The two reset prompts do not stand out the phrase the owner must type, and the notice on a wrong answer does not
say what to type. The match also trims spaces at both ends, so a variant such as `delete everything ` is accepted.
The owner wants the phrase shown clearly, and a clear error when it is wrong.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Each prompt starts with the exact phrase in quotes, then a blank line, then what is deleted. Everything: `Type "delete everything" exactly to confirm.` then `This deletes every rating, category, song detail and loved date on this device. It cannot be undone.` Views: `Type "delete views" exactly to confirm.` then `This deletes every play count on this device. Ratings and songs stay.` | The owner asked for the phrase to stand out, so it is the first thing read. `window.prompt` shows plain text, so quotes and position give the emphasis. | the owner's words, 2026-12-12 |
| D2 | A wrong answer, or Cancel, shows in the menu's status line: `Nothing was deleted. Type "delete everything" exactly, in lowercase with no extra words or spaces, to confirm.` Reset total views shows the same with `"delete views"`. Each reset has its own notice. | The owner asked for a clear error that names the phrase. | the owner's words, 2026-12-12 |
| D3 | The match is exact: no trimming. `delete everything ` with a trailing space, `Delete everything` and `delete everything!` are all refused. | The owner wants to stop variants of the phrase; a trimmed match still accepts one. This changes the trim rule of D4 in 20261212-1405-menu-danger-under-settings. | assistant, from the owner's wish to stop variants |

Supersedes: the notice wording of D4 and the trim rule of D4 in 20261212-1405-menu-danger-under-settings. D4's
rule that Cancel and any other text delete nothing still holds.

## Acceptance

- [ ] The everything prompt and the views prompt read as D1, with the phrase in quotes first. Proof: read in `extension/src/page.ts`.
- [ ] The two notices read as D2, one per reset. Proof: read in `extension/src/page.ts`, and the end-to-end Danger test checks the everything notice.
- [ ] `typedMatches` is exact as D3: a phrase with a space at either end, and a phrase in another case, return false. Proof: unit tests in `extension/test/reset.test.ts` ran and passed.
- [ ] `npm --prefix extension run check` exits 0 with every test passing, and `npm --prefix extension run e2e` exits 0 with every test passing. Proof: both output files, read for their totals.
- [ ] A reviewer pass on the deletion guard before the merge. Proof: review.md, read.

## Out of scope

- An inline confirm field in the panel in place of `window.prompt`. It would let the phrase show in bold, but it is a bigger change, so it is not done here.
- Any change to the menu layout, to sync, or to the play counts.

## Technical shape

`typedMatches` in `extension/src/reset.ts` compares the answer with the phrase and nothing else. The page keeps two notice constants, one per reset, next to the other reset status texts. The unit tests and the end-to-end Danger test follow the new texts.

## Registration points

- None. The change touches no skill table, install line, managed block, copy or lock file, glossary term, or test that names skills.

## Risks and unverified facts

- Quotes around the phrase are the only emphasis `window.prompt` allows. The owner should check the real prompt in the browser by hand.
- undecided: none.

## Provenance

- The owner's message in chat, 2026-12-12: the phrase should be emphasised in the prompt, and a wrong entry should show an error that says what to type.
