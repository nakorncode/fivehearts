---
id: 01
status: open
blocked_by: []
owns: [userscript, AGENTS.md]
---

# Userscript: five hearts for the playing song

## Goal

`userscript/fivehearts.user.js` holds the pure rating functions and the page code of the spec, and
`userscript/test/` tests the pure functions with node.

## Acceptance

- [ ] `node --test userscript/test` passes
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] The file starts with a Tampermonkey-style header: `@match https://music.youtube.com/*`, `@run-at document-idle`, `@grant none`
- [ ] `AGENTS.md` `## Checks` lists `node --test userscript/test` after the cargo commands

## Notes

- Storage key `fivehearts.library.v1`. The stored value is `{"version":1,"categories":[],"ratings":{"<videoId>":{"overall":<1..5>}}}`.
- Export the pure functions with `if (typeof module !== "undefined") module.exports = {...}`. Run the page code only when `typeof document !== "undefined"`.
- `load(storage)` returns `{ library, ok }`. When the stored text is not valid JSON or has a version above 1, `ok` is false and `save` must refuse to write.
- Clicking a heart whose level equals the current level clears it (0). Levels are integers 1 to 5; anything above 5 is capped.
- The song id comes from `new URL(location.href).searchParams.get("v")`, falling back to the `href` of the `a[href*="watch?v="]` link inside `ytmusic-player-bar`.
- Insert the control into `ytmusic-player-bar` with a `MutationObserver` on `document.body` (subtree). Re-insert it when it is missing, and refresh it when the song changes.
- Use no external libraries and no `eval`.
- Run `node --test userscript/test` once at the end, redirecting its output to `target/r18-test.log`, and read the totals from that file.
