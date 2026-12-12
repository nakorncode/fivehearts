---
id: 20261212-1828-table-album-art
status: open
created: 2026-12-12T18:28:00+07:00
kind: feature
---

# Song table: full mode with small album art

## Problem

The song table has one mode, the compact one. The owner wants a full mode that also shows a small album art for each
song, and the compact mode stays as it is. Roadmap row R53.

## Research

The album art source is open. See `docs/research/20261212-1828-album-art-source.md`. In short: the queue items held art
URLs on 2026-12-08, but the extension keeps no art field, and it is not known whether a song outside the queue has art.
Only one queue response captured in the owner's browser settles it.

## Decisions

No decision is made yet. The full mode needs the answer to the research's open questions before its design can be
written. Nothing here is decided by the run.

## Acceptance

- [ ] The research's open questions are answered by a captured queue response, recorded in the research record.
- [ ] The spec's decisions are written from that answer, and the tasks are then written.
- [ ] The full mode and the compact mode are both available in the table, and the compact mode is unchanged.
- [ ] `npm --prefix extension run check` and `npm --prefix extension run e2e` pass, and the table screenshot is looked at.

## Out of scope

- A link to an artist or album page; it needs ids the extension does not keep.

## Technical shape

Not yet decided. It depends on whether the queue response holds art for each song.

## Tasks

- 01 (art capture): blocked until the research's open questions are answered.

## Registration points

- None.

## Risks and unverified facts

- The art URLs may differ in host and size across pages. Unverified.
- Art for songs outside the queue may be missing. Unverified.

## Provenance

- The owner's words in chat, 2026-12-12: a full mode that shows small album art next to the compact table.
- The roadmap row R53 and its note.
