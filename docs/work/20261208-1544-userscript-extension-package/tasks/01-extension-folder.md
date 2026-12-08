---
id: 01
status: done
blocked_by: []
owns: [extension/, AGENTS.md]
---

# Add the unpacked extension folder

## Goal

`extension/` holds a Manifest V3 extension for Chrome and Edge that runs the userscript on music.youtube.com, with a build step, a README and a test.

## Acceptance

- [x] `extension/manifest.json` has manifest_version 3, name "fivehearts", version "0.1.0", one content script with matches ["https://music.youtube.com/*"], js ["fivehearts.js"], world "MAIN" and run_at "document_idle", and no permissions or host_permissions
- [x] `extension/build.js` copies `userscript/fivehearts.user.js` to `extension/fivehearts.js`, with paths built from `__dirname`
- [x] Running `node extension/build.js` leaves `extension/fivehearts.js` byte-for-byte equal to the userscript
- [x] `extension/test/extension.test.js` uses node:test and checks the manifest fields, that the manifest version equals the `@version` of the userscript header, and that the two files are identical
- [x] `extension/README.md`, in English, explains loading it with "Load unpacked": Chrome at chrome://extensions with Developer mode, and Edge at edge://extensions with Developer mode; it states Chrome 111 or Edge 111 or later; it says to run `node extension/build.js` after changing the userscript
- [x] In `AGENTS.md`, the Checks section lists `node --test extension/test/extension.test.js` after the userscript test line; no other line of that file changes, and the loom block stays as it is
- [x] `node --test extension/test/extension.test.js` passes, and `node --check extension/fivehearts.js` passes

## Notes

Use Node built-ins only (`fs`, `path`, `node:test`, `node:assert`). Run the node test by file path, not by folder: Node 24 fails on a folder path. Do not change anything under `userscript/`. Write in English, with no emoji in code or files. Run each check once at the end and record in this file what each showed.

Checks run on Node v24.22.1, each once, output in `target/`:

- `node extension/build.js` (`target/r23-build.log`): exit 0, no output.
- `node --test extension/test/extension.test.js` (`target/r23-extension-test.log`): tests 4, pass 4, fail 0, skipped 0.
- `node --check extension/fivehearts.js` (`target/r23-check.log`): exit 0.
- `cmp userscript/fivehearts.user.js extension/fivehearts.js`: identical.

The non-ASCII characters in `extension/fivehearts.js` are the heart glyphs `♥` and `♡` already in the userscript, not new emoji.
