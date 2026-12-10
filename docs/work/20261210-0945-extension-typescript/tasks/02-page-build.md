---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/page.ts, extension/src/content.ts, extension/build.ts, extension/manifest.json, extension/icons, extension/test/page.test.ts, extension/test/build.test.ts, extension/fivehearts.js, extension/build.js, extension/test/extension.test.js, userscript]
---

# Typed page code, build and removal of the userscript

## Goal

`npm run build` writes a loadable extension to `extension/dist`, and no JavaScript source remains.

## Acceptance

- [x] `npm --prefix extension run check` passes.
- [x] `extension/dist` holds `manifest.json`, `content.js` and `icons/16.png`, `48.png`, `128.png`.
- [x] `userscript/`, `extension/fivehearts.js`, `extension/build.js` and `extension/test/extension.test.js` are deleted.

## Notes

- `src/page.ts`: lines 353 to 979 of `userscript/fivehearts.user.js`, typed, exporting `startPage()`.
  Keep behaviour, comments, class names, ids and storage keys exactly. Import from `./library.ts`.
  The storage may be null; keep the existing guards. No `any`.
- `src/content.ts`: lines 981 to 987, calling `startPage`.
- `build.ts`: export `async function build(outDir = <extension>/dist)`: empty outDir, bundle
  `src/content.ts` with esbuild (`format: "iife"`, `target: "chrome111"`, `charset: "utf8"`, no minify) to
  `content.js`, write `manifest.json` with `version` from `package.json`, copy `icons/`. Run it when the
  file is the entry point (`import.meta.main` or compare `process.argv[1]`).
- `manifest.json` (source, no `version` key): as today plus `"minimum_chrome_version": "111"`,
  `"icons": {"16": "icons/16.png", "48": "icons/48.png", "128": "icons/128.png"}`, `js: ["content.js"]`.
  Keep `world: "MAIN"`, `run_at`, `matches`, and no permissions.
- Icons: a red heart on transparent background, generated once with a throwaway script outside the repository.
- `test/build.test.ts`: the old manifest assertions against a build into a temporary folder, version equals
  `package.json`, icons exist with the right PNG sizes.
- `test/page.test.ts`: build to a temporary folder, create a JSDOM with `url: "https://music.youtube.com/"`,
  `runScripts: "outside-only"`, a body holding `ytmusic-player-bar` and one
  `ytmusic-responsive-list-item-renderer` containing `<a href="watch?v=abc123">`; `window.eval` the bundle.
  Assert the row gets five `button[data-hearts]`, clicking the fourth stores
  `{"abc123":{"overall":4}}` under `fivehearts.library.v1`, and the bar gets `#fivehearts-hearts`.
- Write both tests first and see them fail.
- Done: page code is typed copy of lines 353-979 (only annotations and casts; `finishImport` also refuses a null library, `store` null paths are guarded). `extension/README.md` is outside `owns` and still describes the removed `fivehearts.js` copy; `AGENTS.md` still names `userscript/test/fivehearts.test.js`. Both need a follow-up task.
