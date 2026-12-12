---
id: 20261212-1405-menu-danger-under-settings
status: active
created: 2026-12-12T14:05+07:00
kind: feature
---

# Move Sync and Danger under Settings, put Reset total views under Danger, and confirm resets by typing

## Problem

The main list of the menu still shows the sync checkbox and the Danger entry, next to the everyday items. The
owner wants the menu grouped: Settings holds the rarer settings, Danger sits inside Settings, and Reset total views
sits inside Danger. Both reset actions also change: each asks for a typed phrase, not an OK on a dialog, so a stray
click cannot delete data.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The main list shows Show songs, the categories, + Create category and Settings ›. Sync with browser account and Danger › move into the Settings view. | The owner asked for both to sit under Settings. | the owner's words, 2026-12-12 |
| D2 | Reset total views moves into the Danger view, beside Reset everything. | The owner asked for it under Danger. This answers D6 of 20261212-1300-play-history. | the owner's words, 2026-12-12 |
| D3 | Reset everything asks for the typed text `delete everything`. Reset total views asks for the typed text `delete views`. | The owner asked for a typed confirmation, like the phrase in the owner's words. It replaces the OK dialog of D3 in 20261212-1240-menu-settings-danger. | the owner's words, 2026-12-12 |
| D4 | The typed text must equal the phrase after its spaces at both ends are trimmed. The match is case-sensitive. Cancel, an empty answer or any other text deletes nothing and shows "Nothing was deleted: type the phrase exactly to confirm." | A typed phrase guards against a slip; a loose match would defeat it. | assistant |
| D5 | The Back button of the Danger view returns to Settings; the Back button of Settings returns to the main list. The panel still opens on the main list, and closing it returns there. | The Danger view is now under Settings, so Back should return one level. | assistant |
| D6 | Reset everything stays disabled while Sync with browser account is on, with the hint "Turn off Sync with browser account first.". The hint is shown in the Danger view. | Unchanged from D4 of 20261212-1240-menu-settings-danger; only the checkbox moved. | assistant |
| D7 | The status line stays in the main list too, below the categories. | A page notice, such as "Not saved: browser storage is full", must show whatever view is open. | assistant |

Supersedes: D1 and D2 of 20261212-1240-menu-settings-danger (the main list and the Danger view's one action), and
D3 of that item (the OK dialog). Answers D6 of 20261212-1300-play-history.

## Acceptance

- [ ] The main list shows Show songs, the categories, + Create category and Settings ›, and the status line, and no Danger entry and no sync checkbox. Proof: the menu panel tests and the menu screenshot viewed.
- [ ] The Settings view shows Back, Export ratings, Import ratings, the sync checkbox labelled Sync with browser account, Danger ›, and the status line. Back returns to the main list. Proof: the menu panel tests and the end-to-end test.
- [ ] The Danger view shows Back (to Settings), its title, its note, Reset total views, Reset everything, and the status line. Reset everything is disabled with the hint while sync is on. Proof: the menu panel tests, and the Danger screenshot viewed.
- [ ] Reset everything asks for `delete everything`: the exact text deletes this device's data; Cancel, an empty answer and other text delete nothing and show the notice of D4. Proof: the typed-phrase tests, and the end-to-end test that types the right text and one that types the wrong text.
- [ ] Reset total views asks for `delete views` and deletes only the play counts. Proof: the typed-phrase tests, and the end-to-end test.
- [ ] `npm --prefix extension run check` exits 0 with every test passing, and `npm --prefix extension run e2e` exits 0 with every test passing. Proof: both output files, read for their totals, and the screenshots viewed.

## Out of scope

- Any change to how sync works, to the export or import file, or to the play counts themselves.
- Making the typed phrase localised; the phrases are English, as the owner typed them.
- A keyboard-only or screen-reader review of the new layout.

## Technical shape

The phrases and the exact-match rule live in one pure function in `reset.ts`, and are unit-tested. The panel draws three
views from one state: the main list now holds Settings and the status; Settings holds the sync checkbox and Danger;
Danger holds the two resets. The page asks with `window.prompt` and compares the answer with that function before it
deletes. Nothing else in the sync, storage or playback code changes.

## Registration points

- None. The change touches no skill table, install line, managed block, copy or lock file, glossary term, or test that
  names skills.

## Risks and unverified facts

- `window.prompt` is a native dialog like `window.confirm`; the end-to-end test answers it with Playwright's `dialog.accept(text)`.
- Removing the sync checkbox from the main list changes where the owner finds sync. The owner must check the new layout on the live site by hand.
- The existing end-to-end tests open the menu, click the sync checkbox and the Danger entry from the main list. They must open Settings and Danger first; task 05 covers this.
- undecided: none.

## Provenance

- The owner's order in chat, 2026-12-12: Danger and Sync under Settings, Reset total views under Danger, and a typed
  confirmation: `delete everything` for Reset everything and `delete views` for Reset total views.
- 20261212-1240-menu-settings-danger and 20261212-1300-play-history, whose decisions this item changes.
