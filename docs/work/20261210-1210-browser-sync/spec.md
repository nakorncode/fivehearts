---
id: 20261210-1210-browser-sync
status: active
created: 2026-12-10T12:10+07:00
kind: feature
---

# Hearts and categories sync between devices

## Problem

Ratings live in one browser. Moving them means exporting and importing a file, which only adds.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The browser's account sync carries hearts and categories, off by default. | See the decision record. | docs/decisions/20261210-1210-sync-route.md |
| D2 | A removal is recorded in the synced copy; something merely missing there is kept. When both sides changed the same rating, this device wins. | A copy may be new, reset or overwritten, and no timestamps exist. A removed rating can come back, which is safer than losing one. | proposed by assistant |
| D3 | Nothing is merged or written when either side cannot be read, and an absent remote copy never removes local ratings. | A sync must not destroy ratings. | assistant |
| D5 | Turning sync off and on replaces a damaged synced copy with this device's ratings. | Otherwise no device could repair it. | assistant |
| D4 | The file export stays as it is; song details and view settings do not sync. | Quota, and details rebuild from sightings. | assistant |

Withdrawn: Google Drive and a hosted database, for now.

## Acceptance

- [ ] Merge tests: additions from both sides, a removal travelling, a conflict, an absent remote, a removed category.
- [ ] The library is split into items within the limits and read back; a damaged copy is reported, not merged. Test.
- [ ] With sync off, nothing is sent. With it on, a rating reaches the other device's storage. Test with a fake store.
- [ ] A write failure shows a message and keeps local ratings. Test.
- [ ] `npm --prefix extension run check` passes.

## Out of scope

- Google Drive, Supabase, syncing song details.

## Technical shape

A pure module merges and splits; a relay script talks to the browser store; a small client in the page
runs one sync at a time after a change here or there.

## Registration points

- Extension README, store guide and the manifest test: task 01.

## Risks and unverified facts

- Never tried in a real browser or on two devices.
- A few thousand rated songs reach the limit.

## Provenance

- docs/research/20261210-1210-extension-sync-storage.md
- docs/research/20261208-1734-sync-storage-options.md
