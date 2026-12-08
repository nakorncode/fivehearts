---
id: 20261208-1518-userscript-list-hearts
status: open
created: 2026-12-08T15:18:00+07:00
kind: feature
---

# Show 1-5 hearts on each track in YouTube Music's lists

## Problem

The hearts of R18 show only for the song that is playing. The owner rates songs while browsing playlists and
search results, so the hearts must show on each row of YouTube Music's own lists and stay in step with the
player bar.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A row is a `ytmusic-responsive-list-item-renderer`; its song id is the `v` parameter of the first link in the row that contains `watch` | Checked on a public playlist page on 2026-12-08: 99 rows, each with such a link, and no `video-id` attribute | assistant, from the live check in the task notes |
| D2 | Each row has the same five-heart control as R18, with the same click rule and the same storage key | One rule for the whole page | docs/work/20261208-1512-userscript-current-hearts |
| D3 | A click in any row redraws every row and the player bar control for that song | The same song must show the same hearts everywhere | assistant |
| D4 | The control is added once per row element; YouTube may reuse or re-render rows, so the observer adds controls to rows that lack one | Rows change while the owner scrolls | assistant |
| D5 | Queue items and search results are included in the selector list, and each is checked in the browser before the item closes; a selector that cannot be checked is named as unverified in the report | Only the playlist page is verified so far | assistant |
| D6 | Categories are R20 and sorting is R21; this item shows and sets only `overall` | Roadmap order | docs/ROADMAP.md |

Withdrawn: reading the hearts from YouTube's own data, because the page does not expose them.

## Acceptance

- [ ] `node --test userscript/test/fivehearts.test.js` passes, covering the row song id from a link with and without a `list` parameter, and a link with no `v`
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] On a public playlist page, each row shows five hearts; a click in a row sets the hearts in that row, in the other rows of the same song, and in the player bar (checked in the browser)
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass

## Out of scope

- Categories, sorting, filtering, packaging and export

## Technical shape

The same file gets a row function that takes a row element and returns its song id, and a redraw that updates every
control with the same song id. The pure functions are unchanged except `videoIdFrom`, which is exported for tests.

## Risks and unverified facts

- The queue selector `ytmusic-player-queue-item` and the search result rows are not checked yet; see D5.
- A row control appended at the end of a row may disturb the row's layout. A screenshot check settles it.

## Provenance

- docs/work/20261208-1512-userscript-current-hearts (R18)
- docs/ROADMAP.md (R19)
