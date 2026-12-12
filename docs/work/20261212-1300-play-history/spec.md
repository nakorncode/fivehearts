---
id: 20261212-1300-play-history
status: active
created: 2026-12-12T13:00+07:00
kind: feature
---

# Count plays on this device, show them in the song table, and reset them

## Problem

The owner wants to see how often this device has played each song, and when it was last played. The
count is for this device only, covers every song (rated or not), and shows in the song table. A
separate action clears these counts. YouTube's own "N plays" figure (R12) is a different number and
stays as it is.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A play is counted each time the playing song changes to a different song. The page reads the player's song every second. Playing the same song again does not count, and a song skipped at once still counts. | The owner asked for how many times a song was played; the rule for skips and repeats is not settled. | proposed: the owner has not said how skips and repeats count |
| D2 | The first song seen after the page opens is not counted, because the page does not know when it started. | Counting it would add a play that may have started before the page opened. | assistant |
| D3 | Counts are kept on this device only, under `fivehearts.plays.v1`, as a map from song id to its total and its last play time. They are never part of the synced copy. | The owner asked for history kept on this device; the synced copy holds ratings and must not grow. | assistant |
| D4 | Each count reads the stored counts again before it writes them, so two open tabs do not overwrite each other's counts. | Two tabs of the player can run at once; a count held in memory would be lost when the other tab writes. | assistant |
| D5 | The song table gets two sortable columns after Album and before the categories: "Plays here" (the total, 0 when never played) and "Last played here" (the local date, empty when never played). | The owner asked for the count in the table, and the stored last play time is otherwise never shown. | assistant |
| D6 | "Reset total views" is an action in the Settings view. It asks once with the browser's confirm dialog, deletes only the play counts, and leaves ratings and songs. | Settings already holds the data actions; the Danger view's one action stays Reset everything (menu item D2). | proposed: the owner may prefer the Danger view |
| D7 | Reset everything also deletes the play counts. | Menu item D8 said that the play-count item would extend the reset. | the owner's words, 2026-12-12 |
| D8 | Play counts do not depend on sync: turning sync on or off leaves them as they are. | The owner asked for history on this device only. | assistant |

Withdrawn: a timeline of plays (the owner asked for a total and a last time, not a list); counting plays
in the synced copy (rejected by D3).

## Acceptance

- [ ] A song that starts after a different song is counted once, and its last play time is set to the time of the count. Proof: `npm --prefix extension run check`, the plays tests.
- [ ] The first song seen after the page opens is not counted. Proof: the plays test of the sampling rule.
- [ ] Counts are read again before each write, so a count made in another tab is kept. Proof: the plays test of the count function.
- [ ] The song table shows "Plays here" and "Last played here", and both sort. Proof: the songtable and table-rows tests, and the table screenshot viewed.
- [ ] Settings › Reset total views asks once, deletes only the play counts, and shows a notice when storage is blocked. Proof: the menu tests and the end-to-end test.
- [ ] Reset everything also deletes the play counts. Proof: the reset test lists the play key.
- [ ] `npm --prefix extension run check` exits 0 with every test passing, and `npm --prefix extension run e2e` exits 0 with every test passing. Proof: both output files, read for their totals, and the screenshots viewed.

## Out of scope

- A list of each play with its time (a timeline).
- Counting plays in the synced copy, or on other devices.
- Counting a repeat of the same song, or a song that ended on its own, as more than one play.
- The YouTube "N plays" figure of R12.

## Technical shape

One pure module holds the stored counts, the count rule and the reset. The song table and its rows read the
counts through a host call. The page samples the player each second and counts through the module. The
Settings view gets one more button. The reset helper gets the new key.

## Registration points

- None. The change touches no skill table, no install line, no managed block of the instruction file, no
  copy or lock file, no glossary term, and no test that names skills.

## Risks and unverified facts

- The player's song id is read through the page's own player API, as the rating code already does. If
  YouTube Music changes that API, counts stop, and the owner must check the live site by hand.
- An advertisement may change the player's song id, and then a count is written for an id that is not
  in the library. The table shows only library songs, so this costs storage, not a wrong number.
- A category named "plays" or "lastPlayed" would share a key with a new column, so its column would show
  counts. The same risk already exists for the names title, artist and album. Not changed in this item.
- With storage blocked, counts are not kept, and no notice is shown while playing.
- undecided: none.

## Provenance

- The owner's order in chat, 2026-12-12: count plays on this device for every song, keep the last play
  time, show the count in the song table, and add a reset for the total views.
- Menu item 20261212-1240-menu-settings-danger, D8: the play-count item extends the reset.
- R12 (YouTube's own plays figure) and its research record, which show the names must differ.
