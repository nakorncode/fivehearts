---
id: 20261208-1804-view-count-local-access
created: 2026-12-08T18:04:08+07:00
work_item: none
status: current
superseded_by: none
---

# Can an offline extension read YouTube view counts on each user's machine without a Google Cloud sign-up?

## Question

Can an offline browser extension or userscript, installed on each user's own machine with no server of ours, read YouTube view counts for songs, both lifetime per video and figures over time, without the developer or the user signing up for a Google Cloud project, and within YouTube's Terms of Service and API Developer Policies?

The decision that waits on it: whether R12 (worldwide popularity of all time) and R13 (worldwide popularity this month) can be built as a local-only feature, and which route they would use. Both rows are `deferred` in `docs/ROADMAP.md`.

This record replaces `20261208-1747-view-count-sources.md`. That older file was never committed, so it is deleted in the same step. What still holds from it is restated in the Findings below.

## Answer

- **No route found gives view counts locally, without a Google Cloud project, and clearly within the terms.** The only route the policies clearly allow is the official YouTube Data API with a key. A key needs a project: either each user makes one, or the developer makes one and all installs share its 10,000-unit daily quota.
- **The keyless routes (c) to (f) are doubtful.** Their terms wording bans automated access, and the policies bar scraping. This record does not recommend building them, and it does not look for ways around bot checks or rate limits.
- **Lifetime per video:** the API returns `statistics.viewCount` as a current total. Each song with several versions needs one ID per version, so an all-time song figure is an approximation.
- **Over time (R12 and R13):** the API returns only current totals. A monthly or period figure needs the app to store snapshots and take the difference. The policies' limit on storing API statistics is unverified, and it may cap how long snapshots can be kept.

Options compared:

| Option | Allowed by terms? | Account or project | Quota | Main risk |
|---|---|---|---|---|
| (a) Key per user | Yes for API data, with caching limits (unverified) | Google account and project per user | 10,000 units/day per user | Sign-up friction for each user |
| (b) One shared key | Not clearly forbidden (unverified) | One project, held by the developer | 10,000 units/day, shared by all installs | One heavy install or a revoked key stops every install |
| (c) User's own music page data | Unclear: automated access ban by wording | None | None | Possible terms breach; no documented route |
| (d) Public watch page | Forbidden by wording | None | None | Blocking; account action |
| (e) Local yt-dlp per machine | Forbidden by wording | None | None | Bot checks; rate limits |
| (f) Undocumented InnerTube | Forbidden by wording; undocumented APIs need express permission (unverified) | None | None | Revocation; account action |

## Findings

| Finding | State | Source |
|---|---|---|
| `videos.list` `statistics.viewCount` is a lifetime count per video | verified (in `20261208-1138-popularity-data`) | https://developers.google.com/youtube/v3/determine_quota_cost |
| `statistics` is returned with a key | verified | https://developers.google.com/youtube/v3/getting-started |
| `videos.list` costs 1 unit, and the default daily quota is 10,000 units, reset at midnight Pacific time | verified | https://developers.google.com/youtube/v3/determine_quota_cost |
| `search.list` costs 100 units, so the 10,000-unit pool allows about 100 searches a day | cost verified; the daily figure is derived from it | https://developers.google.com/youtube/v3/determine_quota_cost |
| A separate 100-per-day bucket for `search.list` and `videos.insert` | unverified: stated in a later run, not confirmed against the quota page | Would be settled by reading the full quota table |
| Quota is counted per project, not per key | verified | https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits |
| Exceeding the default quota requires a compliance audit | verified | https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits |
| API key restriction types listed: Android, iOS, HTTP referrer, IP | verified | https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys |
| A key can be restricted to a Chrome extension origin | unverified: the page read does not list it | Would be settled by the full restrictions page |
| Creating a key needs a Google Cloud project | unverified as a direct statement; implied by the per-project quota | Would be settled by the API key creation page |
| Billing is needed for the free quota | unverified | Would be settled by the Google Cloud billing documentation |
| The YouTube Terms of Service ban automated access, including scraping and bots | verified in substance; the page was Thai-localized, so the English wording was not checked verbatim | https://www.youtube.com/static?template=terms |
| The API Developer Policies bar scraping YouTube applications | unverified: read from a fetch summary, not verbatim | Would be settled by reading the full policy page |
| The Developer Policies limit storing API statistics to 30 days for data the user did not authorize | unverified: from a fetch summary | Would be settled by reading the full policy page, caching section |
| A key placed in an installed extension is visible to every install | unverified: a general fact about shipped code, not sourced here | Would be settled by the extension documentation on shipped code |
| Heavy use or revocation of one shared key stops every install | inference from the per-project quota | Would be settled by a test on a project the owner controls, with no real user data |
| Undocumented APIs need express permission under the policies | unverified: from a fetch summary | Would be settled by reading the full policy page |
| YouTube Analytics data is available only to the authorized owner | verified (earlier record) | https://developers.google.com/youtube/analytics/content_owner_reports |
| YouTube Charts "Weekly Top Songs" is weekly, with no monthly chart and no statement on counts | verified (earlier record) | https://support.google.com/youtube/answer/9014376 |
| Spotify charts show daily and weekly figures, with no monthly chart | verified (earlier record) | https://support.spotify.com/us/artists/article/understanding-spotify-charts/ |
| ListenBrainz documents time ranges for user endpoints, and counts only its own listeners | verified (earlier record); the sitewide range behaviour is unverified | https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html |
| Last.fm chart methods need a key; terms and limits were not read (HTTP 402) | unverified (earlier record) | https://www.last.fm/api/show/user.getWeeklyTrackChart |
| No worldwide per-song all-time count across all versions was found | unverified: a limited search only (earlier record) | Would be settled by a wider search of catalogs and their APIs |
| A monthly figure can be made from stored `viewCount` snapshots | unverified: inference from the cumulative nature of the count; misses deleted or re-uploaded videos | Would be settled by a local test that stores two snapshots |
| YouTube Music pages expose view or player data to a userscript the user runs | unverified: no primary source found | Would be settled by reading the page's loaded data in the browser, with no sign-in |
| The YouTube Data API accepts browser requests from a music.youtube.com page (CORS) | unverified | Would be settled by a browser request from a local test page |

## Sources

- https://developers.google.com/youtube/v3/determine_quota_cost
- https://developers.google.com/youtube/v3/getting-started
- https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits
- https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys
- https://www.youtube.com/static?template=terms (Thai-localized; English wording not checked verbatim)
- https://developers.google.com/youtube/terms/developer-policies (read as a fetch summary only)
- https://developers.google.com/youtube/terms/api-services-terms-of-service (read as a fetch summary only)
- https://developers.google.com/youtube/analytics/content_owner_reports
- https://support.google.com/youtube/answer/9014376
- https://support.spotify.com/us/artists/article/understanding-spotify-charts/
- https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html
- `docs/research/20261208-1138-popularity-data.md`

## Limits of this record

- No Google Cloud project, API key or account was created, and no request carried a key.
- No page was scraped and no bot check was tested. Options (c) to (f) are assessed from the terms' wording only.
- The Developer Policies and the Terms were read through summaries and a localized page. The English wording needs checking before anyone relies on it.
- Quota, billing and policy figures change. Re-check the official pages before relying on them.
- The route the owner should choose is a decision about sign-up and quota risk, not a finding. Asking YouTube in writing whether user-side reads are permitted is the only route that could settle the keyless options.
