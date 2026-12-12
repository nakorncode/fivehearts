---
work_item: 20261212-1300-play-history
created: 2026-12-12T13:00+07:00
---

# Report: Count plays on this device, show them, and reset them

## Result

The song table shows two new columns for each song: "Plays here" (how many times this device played it) and
"Last played here" (the local date of the last play). The counts are kept on this device only and are never
synced. The page counts a play each time the playing song changes to a different song. The first song it sees
after the page opens is not counted, because the page does not know when that song started.

Settings has a "Reset total views" button. It asks once and then deletes only these counts; ratings and songs stay.
The Danger reset "Reset everything" now also deletes the counts. Sync and the ratings are not changed.

Not done: a list of each play with its time, and a notice when the browser refuses storage during Reset total views
(see Needs you).

## Try it

1. Run the unit tests and the type check. Expect 232 of 232 tests passing:

```powershell
npm --prefix extension run check
```

2. Run the end-to-end suite. Expect 12 of 12 tests passing. It needs `npx playwright install chromium` once, as AGENTS.md says:

```powershell
npm --prefix extension run e2e
```

3. Open `extension/e2e/screenshots/plays.png`. Expect "Plays here" and "Last played here" after Album. The played songs show 1 and a date; a song never played shows 0 and no date.

## Checked

- The count rule: ran, the plays unit tests and the end-to-end test. A change to a different song is counted once; the same song again is not.
- The first song seen is not counted: ran, the plays unit tests of the sampling rule.
- Counts are read again before each write, and nothing is written when the read fails: ran, the plays unit tests.
- The table columns and their sort: ran, the song table and table row tests; `plays.png` viewed.
- Reset total views asks once and deletes only the counts: ran, the menu tests and the end-to-end test.
- Reset everything also deletes the counts: ran, the reset test lists the play key.
- `check` exits 0 with 232 of 232 tests passing; `e2e` exits 0 with 12 of 12 passing: ran, both output files read.
- Not checked by a test: the notice that Reset total views shows when the browser refuses storage. The code was read, not run.

## Unsure choices

- D1 (proposed): a play is the playing song changing to a different song. Playing the same song again does not count,
  and a song skipped at once still counts. The cost: "how many times" is a close count, not an exact one.
- D6 (proposed): Reset total views is in Settings, not in the Danger view. The cost: it is one click away from the
  export and import actions, and it has its own confirmation.

## Undo

Revert the commits of this item with `git revert`, newest first: the close commit, `305b84e` (end-to-end test),
`8ce9be9` (page counting and reset), `5e59b3f` (Settings button), `0cc5fb3` (table columns), `ffe820a` (play store
and reset key), and `d510a81` (spec).

## Needs you

- Decide D1 and D6 (see questions.md). If the counting rule should change, tell me the rule and I will change it.
- Check the live site by hand: play two songs in YouTube Music and see that "Plays here" changes. The counts read the
  page's player through YouTube's own, undocumented, player API, so they stop if YouTube changes that API.
- Ads may add counts for an id that is not in the library. The table shows only library songs, so this costs storage
  and never shows a wrong number.
- A category named "plays" or "lastPlayed" shares a key with a new column, so that column shows counts. The same
  risk already exists for the names title, artist and album. Not changed here.
- Acceptance item "Reset total views shows a notice when storage is blocked" has no test. It is checked only by
  reading the code.

## Lessons

- The end-to-end fixture moves the player when the app plays a song, so counts from earlier tests were already there.
  A test that counts must clear them first.
- The end-to-end fixture's player and its URL can name different songs. A rating through the current-song hearts
  rates the player's song, so a test that rates must rate through those hearts, not through queue labels.
