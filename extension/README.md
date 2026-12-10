# fivehearts extension

A Manifest V3 extension for Chrome and Edge that adds 1-5 hearts to songs on YouTube Music
(https://music.youtube.com). It is written in TypeScript. It is not published yet.

## Requirements

- Chrome 111 or later, or Edge 111 or later.
- To build: Node 22.22.2 or a later 22, Node 24.15 or a later 24, or Node 26 or later.

## Build and load

Run these in this folder:

```
npm ci
npm run build
```

Then open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click
**Load unpacked** and choose `extension/dist`. After a change, build again and reload the extension.

An earlier copy loaded from the `extension` folder itself no longer works: remove it and load `dist`.
Ratings are kept in the site's own storage, so they stay.

## Commands

| Command | What it does |
| --- | --- |
| `npm run check` | Type check, build and tests |
| `npm run e2e` | Load the built extension in Chromium on a local page; run `npx playwright install chromium` once |
| `npm run build` | Write the unpacked extension to `dist` |
| `npm run pack` | Write the store zip to `dist-zip` |
| `npm run store:publish` | Upload the zip and submit it; see [STORE.md](STORE.md) |

The version is the one in `package.json`.

## Layout

- `src/library.ts`: ratings, categories, filters, import and export, with no page access.
- `src/page.ts`: the controls on the YouTube Music page.
- `src/songs.ts`: reads songs from the data of the page's elements.
- `src/table.ts`: sorting and filtering of the compact table.
- `src/details.ts`: what is kept about rated songs beside their ratings.
- `src/similar.ts`: links to outside sites about similar songs.
- `src/keepplaying.ts`: answers the "still listening?" dialog when the user turns that on.
- `src/compact.ts`: the Classic and Compact switch and the song table.
- `src/presets.ts`: the one-time suggestion of heart categories.
- `src/sync.ts`, `src/syncer.ts`: merging and the sync with the browser account.
- `src/bridge.ts`, `src/relay.ts`: the isolated script that reaches the browser's sync store.
- `src/content.ts`: the entry point.
