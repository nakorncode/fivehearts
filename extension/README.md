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

## Cloud save (optional)

Ratings, categories and the ask-before-clearing setting can be saved to your own free Upstash Redis database, so
they come back on another computer. It is off until you set it up:

1. Create a Redis database at https://console.upstash.com (the free plan needs no card). Copy its REST URL and REST token.
2. Open the extension's options page (`chrome://extensions`, then Details, then Extension options). Paste the URL and
   the token, name this device, press Save and then Test connection.
3. Open YouTube Music. The menu's Settings view shows the sync state and a **Sync now** button.

It pulls when a page opens and when a tab regains focus after five minutes, and it pushes thirty seconds after your
last change and when the tab is hidden. When two devices changed, a dialog asks you to **Merge**, **Use cloud** or
**Keep this device**. Merge keeps this device's hearts and adds what only the cloud has, so a deletion is not spread by
it. Song details and play counts stay on each device. The token is held by the extension's service worker only; the
page never sees it.

If the cloud copy cannot be read, the Settings view shows a **Replace cloud copy** button, which writes this device's
copy over it after you confirm. A copy from a newer version of the extension cannot be replaced: update the extension
instead. When something is saved but cannot be used, the sync line says why: "Sync is off: the saved address is not on
upstash.io" or "Sync is off: no token is saved".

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

- `src/library.ts`: ratings, categories, dates, import and export, with no page access.
- `src/page.ts`: the hearts on the YouTube Music page (song rows, queue, player bar) and what the menu does.
- `src/hearts-control.ts`: the five-heart control, in the player bar and in the rows.
- `src/menu.ts`: the floating group: the logo button, the active category and its menu. It has no hearts. The
  Settings view holds the checkbox "Ask before clearing a song's hearts", on by default.
- `src/icons.ts`: the fifteen category icons, and the category-to-icon map kept on this device only.
- `src/table-columns.ts`: the song table's columns, which of them are hidden on this device, and their order on
  this device. Song is always the first column.
- `src/settings.ts`: the device settings, such as the ask-before-clearing choice. Blocked storage gives the defaults.
- `src/style.ts`: the shared stylesheet and the colour tokens of every extension surface.
- `src/play.ts`: fetches chosen songs and puts them in the app's own queue.
- `src/songs.ts`: reads songs from the data of the page's elements.
- `src/content.ts`: the entry point.
- `src/cloud.ts`, `src/sync-rules.ts`, `src/sync-engine.ts`: the Upstash client, the pure sync rules, and the engine
  that decides when and which way to sync.
- `src/sync-protocol.ts`, `src/relay.ts`, `src/background.ts`, `src/worker-core.ts`: the messages between the page, the
  relay content script and the service worker, which alone holds the token.
- `src/sync-dialog.ts`: the dialog that asks which copy to keep.
- `src/options.ts`: the options page for the database address, token and device name.
