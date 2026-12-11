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

- `src/library.ts`: ratings, categories, import and export, with no page access.
- `src/page.ts`: the hearts on the YouTube Music page and what the menu does.
- `src/menu.ts`: the floating hearts, the logo button and its menu.
- `src/play.ts`: fetches chosen songs and puts them in the app's own queue.
- `src/songs.ts`: reads songs from the data of the page's elements.
- `src/sync.ts`, `src/syncer.ts`: merging and the sync with the browser account.
- `src/bridge.ts`, `src/relay.ts`: the isolated script that reaches the browser's sync store.
- `src/content.ts`: the entry point.
