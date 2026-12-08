---
work_item: 20261208-1518-userscript-list-hearts
created: 2026-12-08T16:00:00+07:00
base: dd0799948a739c84a348d8ecca85dcc5e18ca745
verdict: pass
---

# Review: Show 1-5 hearts on each song in YouTube Music's lists

## Checked

- Depth: light. One task changes code, and the diff touches no auth, data-handling, migration or payment code.
- Spec: decisions D1 to D8 and the seven acceptance items, read against `userscript/fivehearts.user.js` and its tests.
- Standards: AGENTS.md (checks, loom rules), plain JavaScript with no libraries, R18 storage rules.
- Observer loop: `refreshAll` runs from the MutationObserver. Its work is idempotent: `sync` returns when the bar exists and `drawnId` equals the song id, and `syncListElement` returns when `dataset.song` and `dataset.hearts` match. Only a real change calls `draw`, which rewrites button text and so mutates the DOM once; the next pass then does nothing. A reset of `drawnId` inside `refreshAll` would redraw the bar on every pass and loop, so moving the reset into `rate()` (click only) is correct. After a click, `rate()` clears `drawnId` and calls `refreshAll`, so the bar redraws even when the song did not change, and rows redraw because their `dataset.hearts` changed.
- Per element: a control is found with `:scope > .fivehearts-row` and added only when absent; it is removed when the element has no song id; `songIdOf` reads the id from the element on every sync and every click.
- Click isolation: each row and queue control stops click propagation, so the row or item does not start playing. Row controls are separate elements from the bar control, so a row click does not reach it. The bar control keeps its own handler and its id `fivehearts-hearts`.
- R18 storage: the diff does not touch `load`, `save`, `STORAGE_KEY`, the refusal of unreadable values or the clear rule; `rate()` calls the same `setHearts` and `save` as the old `onClick`.
- Full check: `node --test userscript/test/fivehearts.test.js` ran once (target/r19-review-test.log): 15 tests, 15 pass, 0 fail. `node --check` passes. `cargo fmt`, `clippy` and `cargo test` were not run here, by the caller's order; the diff contains no Rust file.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| `node --test` passes with the new tests | ran | 15 of 15 pass in this review |
| `node --check` passes | ran | passes in this review |
| Playlist rows show hearts; click updates row, same-song rows and bar | ran | task notes: Chrome run on a playlist (99 rows, 92 with an id) and on search (duplicate song updated both rows) |
| Search rows show hearts; click does not change the playing song | ran | task notes: Chrome run on search, the click did not reach the row |
| Queue items show hearts; click sets hearts and does not change the song | ran | task notes: Chrome run on the queue, 51 items, the playing song stayed |
| Hearts show again after a reload | ran | task notes: a stored rating showed 4 hearts after a page load |
| `cargo fmt`, `clippy`, `cargo test` still pass | read | no Rust file in the diff; another check runs cargo, so the item is left unticked |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Minor, beyond the spec: only `click` is stopped. A row that starts playback on `dblclick` or `pointerdown` would still do so; the lead's browser run saw no such behavior. Axis: Spec (D6). | minor | accepted debt |

## Accepted debt

- F1: not observed in the browser run; revisit if a double click on a control starts playback.
- D8: album, artist and home pages are unverified, as the spec states.
