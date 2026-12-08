---
id: 01
status: blocked
blocked_by: []
owns: [userscript/fivehearts.user.js]
---

# Play the sorted list through the queue

## Goal

The sorted or filtered rows of a playlist or search page play in their order, through YouTube Music's own queue.

## Acceptance

- [ ] Playing the list starts its first song, and the queue shows the songs in the sorted order
- [ ] `node --test userscript/test/fivehearts.test.js` still passes

## Notes

Blocked after two failed attempts, so set aside by the autopilot run.

- Attempt 1, survey: `movie_player` exposes `loadPlaylist`, `cuePlaylist`, `clearQueue`, `queueNextVideo`, `getPlaylist`, `getPlaylistIndex` and `playVideoAt`. `loadPlaylist(ids, 0)` with three ids stored them (`getPlaylist()` length 3) but the playing song did not change, and the on-screen queue still showed 51 items.
- Attempt 2, `loadPlaylist(ids, 0)` followed by `playVideoAt(1)`: the playing song did not change and the player state was 5 (cued). The route does not switch songs in this player.
- Third route, the row Action menu "Add to queue": it appends to the end of the current queue, so the sorted list would play after the songs already queued. Clearing the queue first would lose that queue, which reverting commits cannot restore. Which of the two the owner wants is a decision only the owner can make (see `undecided:` in the spec).

No code was changed in this task.
