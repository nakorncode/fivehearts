---
id: 20261212-1828-album-art-source
created: 2026-12-12T18:28:00+07:00
work_item: none
status: current
superseded_by: none
---

# Where the song table can get album art for each song

## Question

Can the song table's full mode show a small album art for every song in the table, including songs that are not in the
current queue? The answer decides whether R53 can be specified now. If the art exists only for songs seen in the queue or
a list, the full mode would show art for some songs only.

## Answer

Not yet. The live page held art URLs for its queue items on 2026-12-08, but that was the page's own image, not data the
table reads. The extension's queue reader keeps no art field, and no captured queue response shows whether art exists
for a song outside the queue. One queue response captured by the owner, in their own browser, would settle it. Until then
the full mode cannot be specified, so R53 is set aside.

## Findings

| Finding | State | Source |
|---|---|---|
| The queue reader keeps only the video id, title, artist, album and length of a song. It reads no thumbnail. | verified | `extension/src/songs.ts` lines 34 to 47 |
| The queue fixtures carry no thumbnail field. | verified | `extension/test/fixtures.ts` lines 15 to 22 |
| On 2026-12-08 the queue had 50 items, each with a string `data.videoId`. Thumbnail URLs carried the id for 11 of the 50 items. The other 39 carried art URLs without the id. | verified as recorded; not run again here | `docs/work/20261208-1518-userscript-list-hearts/spec.md`, decision D2 |
| The queue response that `fetchEntries` reads from the app's network manager holds a thumbnail field for each song. | unverified | Settled by one captured response for a song in the queue: look for a thumbnail list in its renderer |
| Art is available for a song that is not in the current queue or a list. | unverified | Settled by the same capture for a song outside the queue, for example one that only the table lists |
| The art URLs are stable, and their hosts and sizes allow a small image in the table. | unverified | Settled by opening two art URLs in the owner's browser and reading their size and host |

## Sources

- `extension/src/songs.ts`, `extension/test/fixtures.ts` (read in this repository).
- `docs/work/20261208-1518-userscript-list-hearts/spec.md`, decision D2 (the live check of 2026-12-08, recorded by the owner's earlier work item).
- The roadmap note for R53 in `docs/ROADMAP.md`, which asked for this record first.
