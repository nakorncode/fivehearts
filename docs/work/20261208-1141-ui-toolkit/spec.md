---
id: 20261208-1141-ui-toolkit
status: active
created: 2026-12-08T11:41:00+07:00
kind: chore
---

# Choose the Rust UI toolkit for the track table

## Problem

The player is a table of many tracks with Thai, Japanese and English titles, and it exists to use little memory. No toolkit has been checked for either.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Compare egui, Slint and iced | All three are Rust toolkits with no web view; GPUI is harder to depend on and is left out | assistant |
| D2 | Each prototype shows the same 1,000 rows in a window of the same size | A fair comparison | assistant |
| D3 | Judge in this order: correct Thai and Japanese text, memory while idle, table features | Wrong Thai text rules a toolkit out, whatever its memory | assistant |
| D4 | One task covers all three prototypes, although together they pass the usual task size | They are throwaway code that shares one measuring script | assistant |
| D5 | The app uses Slint | Half the memory with correct Thai; unsure because of the licence terms and the custom table it needs. If wrong, the interface is rewritten | proposed by assistant |

Withdrawn: Tauri and other web view shells, rejected by the memory goal.

## Acceptance

- [ ] Three prototypes build in release mode and show 1,000 rows
- [ ] A script reports private memory and writes one screenshot for each prototype
- [ ] A research record states how each renders Thai tone marks and vowels and Japanese text, its memory, and its licence
- [ ] A decision record names the chosen toolkit

## Out of scope

- Sorting, filtering, playback and visual design

## Technical shape

Three small independent programs and one measuring script, all throwaway.

## Risks and unverified facts

- Memory is measured idle at the top of the list; scrolling is not measured.

## Provenance

- docs/research/20261208-1131-signed-out-playback.md
