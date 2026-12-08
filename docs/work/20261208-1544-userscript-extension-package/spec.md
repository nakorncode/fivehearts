---
id: 20261208-1544-userscript-extension-package
status: open
created: 2026-12-08T15:44:00+07:00
kind: feature
---

# Package the userscript as an unpacked Chrome and Edge extension

## Problem

The userscript needs a userscript manager to install. The owner wants to load the same code in Chrome or Edge with no manager, and wants one source of truth for the code.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Manifest V3 folder `extension/`, loaded with "Load unpacked" in Chrome and Edge. No store publishing | Works in both browsers with no store account or review | assistant |
| D2 | The content script is `extension/fivehearts.js`, a byte-for-byte copy of `userscript/fivehearts.user.js`, made by `extension/build.js`. The userscript stays the single source | One source of code; no second copy to edit by hand | assistant |
| D3 | `"world": "MAIN"` on the content script, so it can read the page's player element through `getVideoData()` | A content script in the isolated world cannot see properties the page defines | assistant |
| D4 | No `permissions` and no `host_permissions`. `matches` is `https://music.youtube.com/*` only, `run_at` is `document_idle` | The script uses only the page and its localStorage, so it needs no permission | assistant |
| D5 | `version` is `0.1.0`, the same as the userscript header | Keeps the two in step; a test checks it | assistant |
| D6 | No icon files in this item; the browser shows its default icon | An icon is design work and is not needed to load the extension | assistant |

Withdrawn: store publishing (needs accounts), a background service worker (not needed), any extra permission.

## Acceptance

- [ ] `node --test extension/test/extension.test.js` passes, covering the manifest fields (manifest_version 3, matches, world MAIN, run_at, no permissions, version equal to the userscript header) and that `extension/fivehearts.js` equals `userscript/fivehearts.user.js`
- [ ] Running `node extension/build.js` leaves `extension/fivehearts.js` equal to the userscript
- [ ] `node --check extension/fivehearts.js` passes
- [ ] The Checks section of `AGENTS.md` names `node --test extension/test/extension.test.js` next to the userscript test
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Publishing to the Chrome Web Store or Edge Add-ons
- Icons and a popup
- Any change to the userscript's behaviour

## Technical shape

`extension/manifest.json` declares the content script. `extension/build.js` copies the userscript into the extension folder. `extension/README.md` explains how to load it in Chrome and Edge. `extension/test/extension.test.js` reads the manifest and compares the two files.

## Risks and unverified facts

- Loading the unpacked extension in a real browser was not done here: the browser tools cannot open `chrome://extensions` to load it. The manifest test checks the file, not the load. Settled by the owner loading it once.
- `"world": "MAIN"` needs Chrome 111 or later and Edge 111 or later. The README says so.
- `extension/fivehearts.js` must be rebuilt after each change to the userscript. The test fails when it is stale.

## Provenance

- docs/work/20261208-1534-userscript-sort-filter (the last userscript change)
- docs/ROADMAP.md (R23)
