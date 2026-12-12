---
id: 20261212-1724-settings-resets-red
status: active
created: 2026-12-12T17:24:32+07:00
kind: feature
---

# Move the two resets into Settings, in red text

## Problem

The Danger entry in Settings hides the two resets, and the owner finds it unappealing to open. The resets are rare
actions, but they should be listed where the owner looks, marked as dangerous by their colour, and not behind a
second page.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Remove the Danger entry and its view. The two resets sit in Settings after Import ratings, in the place the Danger entry held. | The owner asked for the resets to move there. | the owner's words, 2026-12-12 |
| D2 | The two reset buttons show as red text, not as filled buttons. | The owner asked for red text. | the owner's words, 2026-12-12 |
| D3 | The Danger note is removed. Each reset's confirmation prompt already says what it deletes. | The note had no view to sit in, and the prompts repeat the same facts. | assistant |
| D4 | The reset wording, the typed phrases and the notices do not change. | The owner settled them in an earlier work item. | 20261212-1425-typed-phrase-wording |
| D5 | Reset everything stays enabled at all times. | No sync gate remains, from 20261212-1712-remove-browser-sync. | 20261212-1712-remove-browser-sync |

This reverses the earlier decision that put the resets under Danger, in 20261212-1405-menu-danger-under-settings.

Withdrawn: keeping a Danger page and rewording its entry, because the owner chose to move the buttons instead.

## Acceptance

- [ ] Settings lists, in order, Back, Export ratings, Import ratings, Reset total views, Reset everything and the status line. Checked by the menu panel unit tests and the end-to-end suite.
- [ ] Both reset buttons carry the red-text style, and no filled button style. Checked by a unit test that reads the class of each button and by the Settings screenshot.
- [ ] No Danger entry, view or note remains: `grep -rn "to-danger\|Danger zone\|Danger ›\|openDanger" extension/src extension/test extension/e2e` prints nothing.
- [ ] Reset total views and Reset everything keep their prompts, typed phrases and notices. Checked by the reset unit tests and the end-to-end reset tests.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the Settings screenshot is looked at.

## Out of scope

- Visual polish of the menu beyond the red text. A later work item decides the wider look.
- The song table. Its work items are separate.

## Technical shape

The menu panel's Settings view gains the two reset buttons after Import ratings, with the same handlers they have now.
The Danger view and its view value are removed from the menu's view type and controller. The red text is a style on the
reset buttons, in the menu's style text. The end-to-end helper that opened Danger now opens Settings, and the reset
tests click the buttons there.

## Registration points

- None of the loom registration places is touched, because this change names no skill.
- Roadmap: not touched. The owner's request is not a roadmap row.

## Risks and unverified facts

- none

## Provenance

- The owner's words in chat, 2026-12-12, asking to move the resets into Settings in red text.
- Work items 20261212-1405-menu-danger-under-settings (the decision reversed here), 20261212-1425-typed-phrase-wording and 20261212-1712-remove-browser-sync.
