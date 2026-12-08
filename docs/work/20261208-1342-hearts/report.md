---
work_item: 20261208-1342-hearts
created: 2026-12-08T13:52:00+07:00
---

# Report: Give songs one to five hearts

## Result

Every song in the table, and the song now playing, shows five hearts that can be clicked to raise,
lower or clear the rating. Rating a song saves it to the library. Hearts survive a restart.

## Try it

1. Run `cargo run --release`, open Library or search for a song.
2. Click the fourth heart of a row, then click it again: four hearts, then none.
3. Close and reopen the app: the ratings are still there.

## Checked

- Checks pass, with tests for setting, changing, clearing and keeping hearts: ran, format, clippy and tests
- The table and the player bar show hearts: ran for the table in a screenshot; read for the player bar
- A person clicks hearts and sees them change and stay: person, clicks posted to the window changed the saved file

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it. Ratings in
`%APPDATA%\fivehearts\library.json` stay and are ignored by older code.

## Needs you

Click a few hearts yourself.

## Lessons

Clicks posted to the window verify controls without moving the mouse.
