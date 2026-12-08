---
id: 20261208-1734-sync-storage-options
created: 2026-12-08T17:36:04+07:00
work_item: none
status: current
superseded_by: none
---

# Which hosted service can keep and sync one small JSON file of ratings?

## Question

Which hosted service can keep one small JSON file (the ratings, at most about 1 MB, rewritten on each change) as a backup and as the sync point between the owner's devices, when the file is read and written by a userscript running in the browser?

The decision that waits on it: whether R17 (sync ratings between devices) starts as a file-based sync, and which service it uses. R17 is `deferred` in `docs/ROADMAP.md`.

## Answer

- **Private backup behind an account:** Google Drive `appDataFolder` fits best. The file is hidden from the user and from other apps. The owner signs in, and the page holds a short-lived token with no client secret. Dropbox is close, and OneDrive's app folder is the second close option, but its browser sign-in is not verified.
- **Stable link that can be read back:** a public bucket (Supabase Storage or Cloudflare R2). Anyone with the URL can read it, so it is not private.
- **Public share link:** a GitHub secret gist, a OneDrive anonymous link, or an unlisted Pastebin paste. None of them is access control. Anyone with the link can read the file.
- **Private writes from a browser page:** from the table, the options that keep the file private and let the page write it (Google Drive, Dropbox, OneDrive) use a sign-in token that the page holds. The other route is a server that signs each request (Cloudflare R2 or S3 presigned URLs). A page with no token and no server cannot write a private file. This last point is an inference from the table, not a single source.

## Findings

| Finding | State | Source |
|---|---|---|
| The userscript header declares `@grant none` and `@match https://music.youtube.com/*`, so it has no privileged storage or request API. Any network call is a plain page request under the other site's CORS rules | verified | `userscript/fivehearts.user.js`, header lines 6 and 8 |
| Google Drive `appDataFolder` is a hidden folder for one app, with scope `drive.appdata` | verified | https://developers.google.com/workspace/drive/api/guides/appdata |
| Google's browser token model needs no client secret, and gives a short-lived token with no refresh token | verified | https://developers.google.com/identity/oauth2/web/guides/use-token-model |
| Google Drive storage is 15 GB per account, shared with Gmail and Photos | verified | https://support.google.com/drive/answer/2375123 |
| Dropbox uses PKCE for browser apps, with no client secret and no refresh token | verified | https://docs.dropboxapi.com/dropbox-api/docs/oauth |
| Dropbox Basic plan includes 2 GB | verified, may change | https://www.dropbox.com/plans |
| OneDrive app folder is reached through Microsoft Graph, and browser sign-in uses MSAL PKCE | unverified: the PKCE browser flow was not read | https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder |
| A OneDrive anonymous link needs no sign-in, and an admin can disable it | verified | https://learn.microsoft.com/en-us/graph/api/driveitem-createlink |
| A GitHub secret gist is not private: anyone with its URL can view it | verified | https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists |
| Creating or editing a gist needs a signed-in token; reading a public gist needs none | verified (write); the anonymous read of a public gist is verified in the same page set | https://docs.github.com/en/rest/gists/gists |
| GitHub does not document when a deleted secret gist is removed | unverified: no retention statement was found | Would be settled by a GitHub statement on gist retention |
| Cloudflare R2 free tier: 10 GB-month storage, 1 million Class A and 10 million Class B operations | verified, may change | https://developers.cloudflare.com/r2/pricing/ |
| R2 browser access needs a CORS policy on the bucket, and writes from a page need a presigned URL signed by a server | verified | https://developers.cloudflare.com/r2/buckets/cors/ |
| An R2 public bucket lets anyone with the URL download the object | unverified: the run named no R2 page for public-bucket access | Would be settled by the Cloudflare R2 public bucket documentation |
| Supabase public buckets allow anyone with the URL to read, with no auth; signed URLs expire | verified for public read; the expiry is from the same page set | https://supabase.com/docs/guides/storage/buckets/fundamentals |
| Supabase free tier: 1 GB storage, and free projects pause after 7 days of inactivity | unverified: taken from search snippets, not the pricing page | Would be settled by the Supabase pricing and pausing docs |
| Firebase Realtime Database Spark plan: 1 GB storage, 10 GB per month, 100 simultaneous connections | verified, may change | https://firebase.google.com/pricing |
| Firebase rules set to `true` let anyone read and write the data | verified | https://firebase.google.com/docs/database/rest/start |
| GitHub Pages serves static files and is read-only from the browser's side; its limits are 1 GB per site and a soft 100 GB per month | limits verified; "public only" is unverified: it is the researcher's reading, and paid plans may serve private repositories | https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits |
| Pastebin pastes expire, and the API defines visibility values 0 (public), 1 (unlisted) and 2 (private) | verified | https://pastebin.com/doc_api |
| Pastebin's docs do not define "unlisted"; reading it as "anyone with the link" is an inference | unverified | Would be settled by a Pastebin statement on unlisted visibility |
| An S3 presigned URL is a bearer credential until it expires | unverified: not read from a page in this run | Would be settled by the AWS presigned URL documentation |
| Amazon S3 free tier and durability figures | unverified: not read from a page in this run | Would be settled by https://aws.amazon.com/s3/pricing/ and the S3 durability page |
| GitHub private repository limits on the free plan | unverified | Would be settled by the GitHub plans page |
| The GitHub API, Microsoft Graph, Dropbox API, Firebase REST, Supabase and Pastebin accept browser requests (CORS) from another origin | unverified: the pages read were silent or redirected | Would be settled by a browser request test from a local test page, with no sign-in |
| Any token a userscript keeps in localStorage can be read by other scripts on the same site | unverified: a general browser fact, not checked in this run | Would be settled by the MDN Web Storage page, or by a local test |
| Google Drive `drive.appdata` may need Google's app verification before a public userscript can use it | unverified | Would be settled by Google's OAuth scope verification page |

## Sources

- https://developers.google.com/workspace/drive/api/guides/appdata
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://support.google.com/drive/answer/2375123
- https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder
- https://learn.microsoft.com/en-us/graph/api/driveitem-createlink
- https://docs.dropboxapi.com/dropbox-api/docs/oauth
- https://www.dropbox.com/plans
- https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists
- https://docs.github.com/en/rest/gists/gists
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/r2/buckets/cors/
- https://developers.cloudflare.com/r2/reference/durability/
- https://docs.aws.amazon.com/AmazonS3/latest/userguide/cors.html
- https://aws.amazon.com/s3/pricing/
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://firebase.google.com/pricing
- https://firebase.google.com/docs/database/rest/start
- https://supabase.com/docs/guides/storage/buckets/fundamentals
- https://pastebin.com/doc_api

## Limits of this record

- No account was created, nothing was signed in to, and nothing was uploaded.
- Prices and free tiers change often. Check the pricing pages before relying on any number.
- Most browser-access claims are unverified. A short test page on a local address, with no sign-in, would settle them.
