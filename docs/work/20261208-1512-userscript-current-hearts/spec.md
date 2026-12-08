---
id: 20261208-1512-userscript-current-hearts
status: done
created: 2026-12-08T15:12:00+07:00
kind: feature
---

# Show 1-5 hearts for the song that is playing on YouTube Music

## Problem

The owner wants to rate the song that is playing, without leaving YouTube Music's own page. The native
player is no longer developed (see `docs/research/20261208-1502-extension-or-native.md`), so the rating
has to live in the page itself.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The userscript is one plain JavaScript file with no build step | The smallest path; R23 packages the same file | assistant |
| D2 | Ratings are kept in localStorage under `fivehearts.library.v1`, in the shape of the native library (ratings map and categories) | R15 can export it without a conversion | assistant |
| D3 | A stored value that cannot be read is never overwritten, as in the native library | Overwriting it would destroy the owner's ratings | assistant, from the native store decision of 20261208-1307-library |
| D4 | The playing song comes from YouTube's own player (`#movie_player` `getVideoData().video_id`), with the `v` parameter of the URL as the fallback | The player still knows the song after the URL changes to the home page; the player bar holds no watch link on the live page (checked 2026-12-08) | assistant, from the live check in the task notes |
| D5 | Five hearts sit in the player bar; clicking the current level clears the rating, and any other level sets it | Same rule as the native hearts | owner, 2026-12-08 (1-5 meaning) and 20261208-1342-hearts |
| D6 | Only the built-in `overall` category in this item | Categories are R20 | docs/ROADMAP.md |
| D7 | Tests run with `node --test userscript/test/fivehearts.test.js`, and the command is added to the Checks list of `AGENTS.md` | Node 24 treats a folder argument as a file, so the test file is named | assistant |
| D8 | A stored value without a numeric `version`, or with a version above 1, is refused like unreadable text | An unknown format must not be overwritten | assistant |

Withdrawn: a browser storage API that needs an extension permission, because a userscript manager may not
grant it.

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, covering set, clear, the cap at 5, and a corrupt stored value that is refused
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] On music.youtube.com with a song playing, five hearts appear in the player bar; a click sets them, the same level clears them, and the value survives a reload (checked in the browser)
- [x] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass

## Out of scope

- Lists, categories, sorting, filtering, packaging and export

## Technical shape

One file, `userscript/fivehearts.user.js`. Pure functions (load, save, set, get, current song) are exported
through `module.exports` when the file is loaded by node. The page code runs only when `document` exists.

## Risks and unverified facts

- Checked 2026-12-08 in a live tab: `ytmusic-player-bar` exists and holds no `watch?v=` link. The player id is read from `#movie_player`, which exists on the same page.
- YouTube changes its page often; the script must not break when the bar is re-rendered.

## Provenance

- docs/research/20261208-1502-extension-or-native.md
- docs/ROADMAP.md (R18)
