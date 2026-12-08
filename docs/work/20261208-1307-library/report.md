---
work_item: 20261208-1307-library
created: 2026-12-08T13:25:00+07:00
---

# Report: Keep songs in a local library

## Result

Search results can be saved to a library that survives a restart. A public or unlisted playlist link
imports its songs, and a song can be removed. The library file is protected against crashes, damage and
a second copy of the app. Private playlists and Liked songs cannot be read.

## Try it

1. Run `cargo run --release`, search, select a song and press Add to library.
2. Press Library, paste a playlist link and press Import.
3. Close and reopen the app: the songs are still in the library.

## Checked

- Checks pass, with tests for saving, loading, a broken file, adding twice and playlist links: ran, format, clippy and tests
- Results can be added and the library survives a restart: read, a test reopens a saved library; the buttons were not clicked
- A public playlist link imports its songs: ran, 99 and 158 songs, repeated after the review fixes
- A song can be removed: read, the store function is tested; the button was not clicked

## Unsure choices

None.

## Undo

Revert the commits from `89b762f` to the close commit of this work item, newest first. The library file
in `%APPDATA%\fivehearts` stays.

## Needs you

Click Add to library and Remove once.

## Lessons

The review found real data-loss paths in the first store code.
Write the failure cases of a file format into the spec's acceptance items.
