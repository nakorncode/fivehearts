---
id: 20261211-0920-plain-labels
status: active
created: 2026-12-11T09:20+07:00
kind: change
---

# Plainer labels, Overall, hearts tabs and shuffle default

## Problem

The browse form uses words the owner finds hard: "Browse", "Date loved", and two number fields that read as a
range even when one value is wanted. The default category shows in lower case.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The browse entry reads "Play by hearts", and its back button reads "‹ Back". CSS class names stay. | The owner asked for plainer words. | docs/ROADMAP.md (R41) |
| D2 | Overall is shown as "Overall" in the category list, the browse category list and the chip. The stored key stays `overall`. | Stored data and exports keep their key. | docs/ROADMAP.md (R41 note) |
| D3 | The hearts filter has two tabs: Between (lowest and highest, the default) and Exactly (one value). Exactly passes the same value as lowest and highest. | Equal bounds were not clear to the owner. | assistant |
| D4 | Sort defaults to Shuffle. Labels: Shuffle, Song name A–Z, Album name A–Z, Artist name A–Z, Recently loved first. Recently loved first still puts undated songs last. | The owner asked for shuffle and clearer names. | docs/ROADMAP.md (R41) |
| D5 | A small chip between the hearts and the logo shows the active category's display name. | The owner asked to see which mode is active. | assistant |
| D6 | The button text "Fetch and play" stays. | It is not part of the roadmap row. | noted by assistant |

## Acceptance

- [ ] The menu shows "Play by hearts", "‹ Back", "Overall", the Between and Exactly tabs and the chip, as D1, D2, D3 and D5 say. Test.
- [ ] The sort options have the labels and order of D4, and Shuffle is the default. Test.
- [ ] In Exactly mode the count and the play use one value as both bounds. Test.
- [ ] The stored key `overall` is unchanged, and the existing tests pass.
- [ ] The browser test passes with the sort set to Song name, and its screenshots show the new labels.

## Out of scope

- Changing the stored key, the button text, the song table (R43) or the details (R42).

## Technical shape

The sort labels live in the ORDERS list of the play module. The menu builds the browse form and shows the
display name through one function.

## Registration points

- none: the vision and the README do not name these labels (checked by search).

## Risks and unverified facts

- none

## Provenance

- docs/ROADMAP.md, R41 and its note
- docs/work/20261211-1100-browse-and-play/spec.md, which introduced the labels
