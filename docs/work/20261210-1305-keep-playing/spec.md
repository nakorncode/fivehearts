---
id: 20261210-1305-keep-playing
status: active
created: 2026-12-10T13:05+07:00
kind: feature
---

# Keep playing past the "still listening?" dialog

## Problem

YouTube Music pauses after a while without input and asks whether you are still there.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A "Keep playing" checkbox in More, off by default. | The user decides to answer the app's question automatically. | assistant |
| D2 | While on, the page is checked every few seconds; a shown dialog is answered by its button, or else by clicking the popup container, and a paused player is resumed. | The least intrusive way: nothing in the player is patched. | assistant |
| D3 | The markup comes from another project's script and is not verified on the live site. | The dialog appears only after a long idle time. | proposed by assistant |

Withdrawn: faking user activity, and replacing the video element's pause method.

## Acceptance

- [ ] A shown dialog is answered once and playback resumes. Test.
- [ ] A hidden dialog is left alone. Test.
- [ ] With the setting off nothing happens. Test.

## Out of scope

- Ads and anything tied to Premium.

## Technical shape

A small module answers the dialog; the page runs it on a timer.

## Registration points

- Extension README layout list: task 01.

## Risks and unverified facts

- The dialog's markup (D3).

## Provenance

- https://greasyfork.org/en/scripts/503616-yes-continue/code
