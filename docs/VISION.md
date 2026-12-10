# Vision

## Goal

A small browser extension that improves the YouTube Music player: a compact song table with sorting
and filtering in place of the plain now-playing view, and 1-5 heart ratings that help people choose
what to listen to. YouTube Music's own features keep working.

## Users

The owner, who uses it every day, and other YouTube Music listeners of any genre. They rate songs by
how much they like them, change a rating whenever their taste changes, and filter and play songs by it.

## Kind

Browser extension only, for Chrome and Edge, published to the Chrome Web Store.

## In scope

- A table view over the player, with a way back to the normal view, that sorts and filters.
- Columns such as title, artist, album, duration, release year or date, play count and hearts.
- The current queue or playlist, and all songs the user has rated, as table sources.
- Hearts from 1 to 5 on every song: 1 is "liked a little", 5 is "could play it on repeat".
- `overall` hearts plus categories the user adds and removes, with suggested presets at first start,
  such as fun, slow, deep meaning and focus.
- Ratings and settings stored on the user's device, with backup and sync between devices. The route
  is still to be surveyed: a file the user keeps, the user's own Google Drive, or a free hosted service.

Later, after the first version: keep playing past the "still listening?" dialog, links to outside
sites that find similar songs, and switching between song and video mode if it proves possible.

## Out of scope

- Blocking ads.
- Unlocking or getting around Premium features.
- A recommendation system of its own.
- Desktop and mobile apps. The earlier native player is no longer developed.

## Constraints

- No server of its own and no running cost. Core features work without any outside service.
- The first version uses only data the YouTube Music page already shows; a column without data stays
  empty. Getting data from outside sources may be studied later.
- YouTube Music can change at any time and break features; the owner updates the extension when it does.
- Publishing requires meeting the Chrome Web Store policies. YouTube's Terms of Service may restrict
  changing or automatically reading its pages.
