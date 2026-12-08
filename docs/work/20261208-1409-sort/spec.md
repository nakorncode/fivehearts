---
id: 20261208-1409-sort
status: active
created: 2026-12-08T14:09:00+07:00
kind: feature
---

# Sort the table

## Problem

The owner wants to order the list by liking, title, artist or by hand.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A click on the Title, Artist or Hearts header sorts by it, a second click reverses, a third returns to the custom order | One control that tables usually offer | assistant |
| D2 | Hearts sort most liked first, and songs not rated stay last in both directions | Not rated is not disliked | assistant |
| D3 | Equal values keep the custom order | Predictable | assistant |
| D4 | Text sorts without regard to case, and Thai words sort under their consonant | Plain code order would put words starting with a leading vowel after all others | assistant |
| D5 | The custom order is the saved order of the library, changed with Move up and Move down while no sort is on | Already stored; no drag support is needed yet | assistant |
| D6 | Sorting also applies to search results; the sort is not remembered after a restart | Settings storage does not exist yet | assistant |

Withdrawn: dragging rows.

## Acceptance

- [x] `cargo test`, clippy and format checks pass, with tests for each sort, the header cycle, Thai order and moving
- [x] Header clicks sort the table and Move up and Move down change the saved order
- [x] README says what the app can do now

## Out of scope

- Popularity sorting (roadmap R12 and later), drag and drop

## Technical shape

The table module sorts what it filters; the library gains a move call.

## Risks and unverified facts

- Thai ordering is an approximation of dictionary order.

## Provenance

- docs/ROADMAP.md
