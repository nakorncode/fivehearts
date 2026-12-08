---
id: 20261208-1138-popularity-data
created: 2026-12-08T11:38:00+07:00
work_item: none
status: current
superseded_by: none
---

# Where can global popularity, all time and this month, come from?

## Question

Sorting the track table by worldwide listening needs a data source. The design of that sort waits on this.

## Answer

All-time popularity can use the video view count that yt-dlp already returns. No source for a worldwide monthly count was found; the app would have to store view count snapshots and compare them, starting from the day it begins collecting.

## Findings

| Finding | State | Source |
|---|---|---|
| yt-dlp returns a view count for each resolved track with no API key | verified | `spikes/playback/resolve.ps1`, 20 of 20 tracks |
| The flat radio listing returns no view count | verified | `yt-dlp --flat-playlist --print "%(view_count)s"` on a radio URL printed `NA` |
| The view count is for the video, not plays of the song across all its versions | unverified | compare the audio and video versions of one song |
| The YouTube Data API returns the same lifetime statistic; `videos.list` costs 1 unit of 10,000 a day | verified | https://developers.google.com/youtube/v3/determine_quota_cost |
| No public source gives a per-track worldwide count for the current month | unverified | check YouTube Charts; none was found in a limited search |
| ListenBrainz gives total listen counts among its own users | verified | https://listenbrainz.readthedocs.io/en/latest/users/api/popularity.html |
| Last.fm `track.getInfo` gives a total play count among its own users | verified | https://www.last.fm/api/show/track.getInfo |

## Sources

- The links above and `spikes/playback/`.
