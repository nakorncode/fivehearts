---
id: 20261211-0900-play-rated-list
created: 2026-12-11T09:00:00+07:00
work_item: none
status: current
superseded_by: none
---

# How can the extension play a list of song ids at once in YouTube Music's own player?

## Question

How to turn "all songs with these hearts" into something that plays immediately. The browse and play
feature of the hearts-only redesign waits on it.

## Answer

Start the first song by in-app navigation, ask the app for the queue entries of the other ids, and put
them in the app's own queue. This worked on the live site with a three song list, without a reload and
without creating a playlist in the account. It rests on undocumented internals of the page, which can
change at any time.

## Findings

All live checks ran on 2026-12-11 in the owner's Chrome, with this extension installed.

| Finding | State | Source |
|---|---|---|
| A `yt-navigate` event with a `watchEndpoint` on `ytmusic-app` starts a song with an empty queue and no reload | verified | live page |
| `ytmusic-app.networkManager.fetch('music/get_queue', {videoIds})` returns one queue entry per id, in the order asked, for 50, 100 and 200 ids | verified | live page |
| One id that does not exist makes the whole request fail, so a failed batch must be split to find the bad id | verified for the failure; the split is not tried | live page |
| `#queue.dispatch` with `REMOVE_ITEM` and `ADD_ITEMS` replaced what follows the current song, and the next button played the second id | verified | live page |
| With a queue already there, navigating to a new song can leave `selectedItemIndex` pointing past the new one-song queue, also after `CLEAR`; `SET_INDEX` puts it right | verified | live page, 2026-12-11 |
| Finding the song by id, removing the others, adding the rest and `SET_INDEX` 0 replaced the queue in order in four cases: empty, existing queue, same list while a later song played, and first song already playing | verified | live page, with the module of work item 20261211-1100-browse-and-play |
| `CLEAR_AUTOMIX_ITEMS` left the 50 suggested songs in place | verified | live page |
| After the last song of the queue, YouTube Music goes on with its suggestions while its own Autoplay is on | verified | live page, one song queue |
| Queue entries carry `longBylineText` with artist, album (page type ALBUM) and year; a video has a channel, views and likes, and no album | verified | live page |
| More than 200 ids in one request | unverified: try with a larger library | |
| `music.youtube.com/watch_videos?video_ids=...` only leads to the home page | verified | live page |
| The player's `loadPlaylist` did not switch songs, and adding rows through each row's "Play next" menu needs the rows on screen | verified on 2026-12-08 | git history, work item 20261208-1543-userscript-queue-playback |

## Sources

- https://music.youtube.com
