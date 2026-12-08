---
id: 20261208-1307-library
status: active
created: 2026-12-08T13:07:00+07:00
kind: feature
---

# Keep songs in a local library

## Problem

Search results vanish. The owner needs a lasting list of songs, filled from search or from a playlist of their own.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The library is one JSON file in the data folder | A few thousand tracks fit easily, and the file can be read, backed up and exported without a database | assistant |
| D2 | A save writes a temporary file, keeps the previous file as `.bak` and then replaces it | A crash must not lose ratings | assistant |
| D3 | A file that cannot be read is left untouched and saving is turned off for that run | Overwriting it would destroy the data | assistant |
| D4 | The order of tracks in the file is the custom order | One list, no second structure | assistant |
| D5 | Removing a track keeps its ratings | Adding it again restores them | assistant |
| D6 | A playlist is imported from its link or id, up to 5,000 tracks | Public and unlisted playlists can be read signed out | docs/ROADMAP.md |

Withdrawn: SQLite.

## Acceptance

- [ ] `cargo test`, clippy and format checks pass, with tests for saving, loading, a broken file, adding twice and reading a playlist link
- [ ] Search results can be added to the library, and the library survives a restart
- [ ] A public playlist link imports its tracks
- [ ] A track can be removed from the library

## Out of scope

- Ratings, sorting, filtering and syncing with the account

## Technical shape

A store module that owns the file format, a playlist call in the catalog, and a second view in the window.

## Risks and unverified facts

- Private playlists and Liked songs cannot be read signed out.

## Provenance

- docs/decisions/20261208-1251-resolver-split.md
