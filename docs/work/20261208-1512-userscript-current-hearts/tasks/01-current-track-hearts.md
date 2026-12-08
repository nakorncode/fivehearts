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

- [ ] `node --test userscript/test/fivehearts.test.js` passes
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] The file starts with a Tampermonkey-style header: `@match https://music.youtube.com/*`, `@run-at document-idle`, `@grant none`
- [ ] `AGENTS.md` `## Checks` lists `node --test userscript/test/fivehearts.test.js` after the cargo commands

## Notes

- Storage key `fivehearts.library.v1`. The stored value is `{"version":1,"categories":[],"ratings":{"<videoId>":{"overall":<1..5>}}}`.
- Export the pure functions with `if (typeof module !== "undefined") module.exports = {...}`. Run the page code only when `typeof document !== "undefined"`.
- `load(storage)` returns `{ library, ok }`. When the stored text is not valid JSON or has a version above 1, `ok` is false and `save` must refuse to write.
- Clicking a heart whose level equals the current level clears it (0). Levels are integers 1 to 5; anything above 5 is capped.
- The song id comes from `new URL(location.href).searchParams.get("v")`, falling back to the `href` of the `a[href*="watch?v="]` link inside `ytmusic-player-bar`.
- Insert the control into `ytmusic-player-bar` with a `MutationObserver` on `document.body` (subtree). Re-insert it when it is missing, and refresh it when the song changes.
- Use no external libraries and no `eval`.
- Run `node --test userscript/test/fivehearts.test.js` once at the end, redirecting its output to `target/r18-test.log`, and read the totals from that file.
- Implementer notes: `load` treats a stored value without a numeric `version` as not ok (refused), the same as an unreadable one. The `ytmusic-player-bar` element name and the title link are not yet checked on the live page; the browser check is still pending.
- Live check, 2026-12-08, a watch page in the browser tab with the script injected by hand (no userscript manager):
  the bar has no `watch?v=` link, so the song id comes from `#movie_player.getVideoData().video_id`;
  a stored rating of 4 showed as four hearts after a reload; clicks set 2 and cleared 2 with the stored
  value updated each time; the URL stayed on the watch page after a click.
- Found and fixed during that check: a click on the control reached the player bar, which navigated to the
  home page. The control now stops click propagation.
- Not checked: a page with no song playing, and a real userscript manager.
