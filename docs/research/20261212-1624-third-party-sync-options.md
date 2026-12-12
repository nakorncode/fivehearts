---
id: 20261212-1624-third-party-sync-options
created: 2026-12-12T16:24:31+07:00
work_item: none
status: current
superseded_by: none
---

# Which third-party backend could replace chrome.storage.sync for the extension's ratings?

## Question

Which third-party backend could the Chrome MV3 extension use instead of `chrome.storage.sync`, to keep ratings,
categories, song details and loved dates in step across browsers and devices? It should be free where possible,
and should not need a server of our own.

The decision that waits on it: whether to replace the current sync (20261212-1240-sync-real-use) with a third-party
backend, and whether that must be settled before the release item R33 can go ahead with sync on. The user's own
reason is that the owner now uses Brave, which the Chrome sync route does not reach. That is not verified for Brave
itself, so the backend must also be tested in Brave.

## Answer

No option is ready to adopt. Google Drive `appDataFolder`, used through `chrome.identity`, is the most promising. It
needs no server of our own, keeps its file hidden from the user and other apps, and uses the Google account's 15 GB.
Three things stop adopting it now:

1. The OAuth client is tied to the extension id, so the id must stay fixed. The manifest has no `key` field today.
2. Whether `chrome.identity` works in Brave is unverified. That is the reason for the switch, so it must be tested first.
3. Drive documents no concurrency check for `appDataFolder` files, so the merge needs its own safeguard.

Firebase and Supabase need no server of ours only if an extension page can call them directly. That is unverified.
Cloudflare does not meet the requirement, because its KV binding needs a Worker, which is code we run.
Dropbox and OneDrive can sign in from a public client with PKCE, but the extension flow and the rate limits are
unverified.

Recommendation: keep `chrome.storage.sync` for now. Settle the extension id and the Brave question first, then test
Google Drive `appDataFolder` with the owner's own accounts.

## Findings

### Google Drive and chrome.identity

| Finding | State | Source |
|---|---|---|
| An extension's own pages call Google APIs with `chrome.identity.getAuthToken`, using `interactive: true` | verified | https://developer.chrome.com/docs/extensions/how-to/integrate/oauth |
| The OAuth client must be the "Chrome Extension" type, with the extension id in its Item ID field | verified | https://developer.chrome.com/docs/extensions/how-to/integrate/oauth |
| The manifest `key` keeps the id the same in development, when it matches the dashboard key | verified | https://developer.chrome.com/docs/extensions/reference/manifest/key |
| How the id derives from the `key`, and whether a fixed id holds in production | unverified: the page is silent | settled by a test with the same key set on two computers |
| `launchWebAuthFlow` redirects to `https://<app-id>.chromiumapp.org/*` from `getRedirectURL()` | verified | https://developer.chrome.com/docs/extensions/reference/api/identity |
| `drive.appdata` is listed under non-sensitive scopes | verified | https://developers.google.com/workspace/drive/api/guides/api-specific-auth |
| Whether a public app that uses only `drive.appdata` must pass Google verification | unverified: the page says only that apps using scopes that access user data must be verified | https://developers.google.com/workspace/drive/api/guides/api-specific-auth; settled by Google's OAuth verification page |
| The test-user cap for an unverified app | unverified: the production-readiness page returned 404 | settled by Google's OAuth verification page |
| The Drive quota: 1,000,000 units a minute per project, 325,000 per user per project | verified | https://developers.google.com/workspace/drive/api/guides/limits |
| 15 GB per Google account, shared with Gmail and Photos | verified in 20261208-1734, not read again in this run; the limits page here does not state it | https://support.google.com/drive/answer/2375123 |
| `appDataFolder` is hidden from the user and from other apps, and cannot be shared | verified | https://developers.google.com/workspace/drive/api/guides/appdata |
| The File resource has `headRevisionId` (read-only, for files with binary content) and no `etag` | verified | https://developers.google.com/workspace/drive/api/reference/rest/v3/files |
| The `files.update` page documents no If-Match or other precondition, so no optimistic-concurrency check is documented | verified as absence: the page is silent | https://developers.google.com/workspace/drive/api/reference/rest/v3/files |
| Whether `appDataFolder` data is removed when the app is uninstalled | unverified: reported by the researcher's read of the appdata guide, not re-checked here | settled by re-reading https://developers.google.com/workspace/drive/api/guides/appdata |

### Firebase

| Finding | State | Source |
|---|---|---|
| Spark (free) Firestore: 1 GiB stored, 10 GiB a month downloaded, 50,000 reads a day, 20,000 writes a day, 20,000 deletes a day | verified | https://firebase.google.com/docs/firestore/quotas and https://firebase.google.com/pricing |
| Spark Realtime Database: 100 simultaneous connections, 1 GB stored, 10 GB a month downloaded | verified | https://firebase.google.com/pricing and https://firebase.google.com/docs/database/usage/limits |
| Identity Platform lists 50,000 monthly active users | verified | https://firebase.google.com/pricing |
| Whether Firebase Auth is free in general, and its anonymous-account rules | unverified: not clearly stated in the pages read | settled by https://firebase.google.com/docs/auth/limits read in full, or a Firebase billing test |
| The default ("Locked") rules deny all reads and writes | verified | https://firebase.google.com/docs/rules/basics |
| Firestore offline persistence is on by default on Android and Apple and off on the web; the default cache is 100 MB | verified | https://firebase.google.com/docs/firestore/manage-data/enable-offline |
| For multiple changes to the same document, the stated rule is last write wins | verified | https://firebase.google.com/docs/firestore/manage-data/enable-offline |
| How two offline devices merge beyond that rule | unverified: the page is silent | settled by a two-device test |
| An extension page can call Firebase Auth or the database directly, without a server of ours | unverified: no page was read for this | settled by a test page with no sign-in |

### Dropbox

| Finding | State | Source |
|---|---|---|
| Dropbox PKCE needs no client secret for browser apps, and the redirect URI must match a registered one | verified | https://docs.dropboxapi.com/dropbox-api/docs/oauth |
| A refresh token is issued only with `token_access_type=offline`. The same guide says single-page apps should use short-lived tokens and no refresh tokens | unverified: the guide says both things, so which applies to an extension is not settled | https://docs.dropboxapi.com/dropbox-api/docs/oauth |
| The App Folder scope limits access to the app's own folder | verified | https://docs.dropboxapi.com/dropbox-api/docs/oauth |
| The Basic plan includes 2 GB (may change) | verified | https://www.dropbox.com/plans and https://www.dropbox.com/basic |
| API rate limits for a small app | unverified: the usage-guide page returned 404 | settled by Dropbox's API usage page |
| `chrome.identity.launchWebAuthFlow` completes the Dropbox flow | unverified | settled by a test in Brave and in Chrome |
| Staff access to customer data "on rare occasions"; encryption at rest with AES-256; most data in the US | verified | https://www.dropbox.com/security |

### Microsoft OneDrive

| Finding | State | Source |
|---|---|---|
| The app folder is reached through `drive/special/approot`, with the scope `Files.ReadWrite.AppFolder` | verified | https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/special-folders-appfolder |
| `Files.ReadWrite` is listed for personal accounts | verified | https://learn.microsoft.com/en-us/graph/api/driveitem-update?view=graph-rest-1.0 |
| Public clients use PKCE with no secret. `offline_access` gives a refresh token. A single-page-app redirect type expires refresh tokens after 24 hours | verified | https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow |
| The redirect type an extension would use for OneDrive | unverified: not read | settled by a test sign-in in Brave with the owner's own account |
| A PATCH of metadata accepts `if-match` with an eTag or cTag, and a mismatch returns 412 | verified | https://learn.microsoft.com/en-us/graph/api/driveitem-update?view=graph-rest-1.0 |
| A PUT of file content accepts `If-Match` | unverified: the page does not mention it | https://learn.microsoft.com/en-us/graph/api/driveitem-put-content?view=graph-rest-1.0 |
| An anonymous link needs no sign-in, and an admin can turn it off | verified in 20261208-1734, restated here | https://learn.microsoft.com/en-us/graph/api/driveitem-createlink |

### Supabase

| Finding | State | Source |
|---|---|---|
| Free plan: 500 MB database, 1 GB file storage, 5 GB egress, 50,000 monthly active users, 2 active free projects | verified | https://supabase.com/pricing |
| A free project is paused after 7 days of low activity | verified | https://supabase.com/docs/guides/platform/paused-projects |
| Row-level security: enable it on exposed tables, and use `auth.uid()` in policies. `service_role` bypasses it and must stay on the server | verified | https://supabase.com/docs/guides/auth/row-level-security |
| Sign-in from an extension page, and the concurrency rules for updates | unverified: not researched | settled by a test page |
| Encryption at rest with AES-256 and TLS in transit | verified | https://supabase.com/security |
| Supabase staff access to customer data | unverified: not stated in the page read | settled by Supabase's security documentation |
| A public bucket can be read by anyone who has the URL, with no auth | verified in 20261208-1734, restated here | https://supabase.com/docs/guides/storage/buckets/fundamentals |

### Cloudflare

| Finding | State | Source |
|---|---|---|
| D1 free: 5 million rows read a day, 100,000 written a day, 5 GB in all, 10 databases | verified | https://developers.cloudflare.com/d1/platform/pricing/ |
| KV free: 100,000 reads a day, 1,000 writes a day, 1 GB, 1,000 namespaces; at most one write a second to the same key | verified | https://developers.cloudflare.com/kv/platform/pricing/ and https://developers.cloudflare.com/kv/platform/limits/ |
| R2 free: 10 GB-month of Standard storage, 1 million Class A and 10 million Class B operations a month, free egress | verified in 20261208-1734, restated here | https://developers.cloudflare.com/r2/pricing/ |
| The KV read API is reached through a Worker, which is code we run on Cloudflare | verified | https://developers.cloudflare.com/kv/api/read-key-value-pairs/ |
| D1 has a REST endpoint that takes a bearer token | verified | https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/ |
| A bearer token shipped inside an extension can be read by its users | unverified: our inference, not a source claim | settled by Cloudflare's API token guidance |
| Writes from a page to R2 need a presigned URL signed by a server, and a CORS policy on the bucket | verified in 20261208-1734, restated here | https://developers.cloudflare.com/r2/buckets/cors/ |

### Extension network rules

| Finding | State | Source |
|---|---|---|
| Extension pages and service workers reach remote hosts only through `host_permissions` in the manifest | verified | https://developer.chrome.com/docs/extensions/mv3/xhr/ |
| Content scripts remain cross-origin even with host permissions | verified | https://developer.chrome.com/docs/extensions/mv3/xhr/ |
| Whether Brave supports `chrome.identity.getAuthToken` and `launchWebAuthFlow` for Google or Dropbox | unverified: not researched for Brave | settled by a test in Brave with the owner's account |

### Privacy

| Finding | State | Source |
|---|---|---|
| Google Drive `appDataFolder` is hidden from the user and from other apps | verified | https://developers.google.com/workspace/drive/api/guides/appdata |
| Google's own staff access to Drive data | unverified: not stated in the pages read | settled by Google's privacy and security pages |
| Firebase data is readable by anyone the rules allow. The Locked default denies all | verified | https://firebase.google.com/docs/rules/basics |
| Dropbox staff access "on rare occasions" | verified | https://www.dropbox.com/security |
| Dropbox default link access | unverified: not stated in the page read | settled by Dropbox's sharing documentation |

## Sources

- https://developer.chrome.com/docs/extensions/how-to/integrate/oauth
- https://developer.chrome.com/docs/extensions/reference/manifest/key
- https://developer.chrome.com/docs/extensions/reference/api/identity
- https://developer.chrome.com/docs/extensions/mv3/xhr/
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/workspace/drive/api/guides/limits
- https://developers.google.com/workspace/drive/api/guides/appdata
- https://developers.google.com/workspace/drive/api/reference/rest/v3/files
- https://support.google.com/drive/answer/2375123
- https://firebase.google.com/pricing
- https://firebase.google.com/docs/firestore/quotas
- https://firebase.google.com/docs/database/usage/limits
- https://firebase.google.com/docs/auth/limits
- https://firebase.google.com/docs/rules/basics
- https://firebase.google.com/docs/firestore/manage-data/enable-offline
- https://docs.dropboxapi.com/dropbox-api/docs/oauth
- https://www.dropbox.com/plans
- https://www.dropbox.com/basic
- https://www.dropbox.com/security
- https://learn.microsoft.com/en-us/onedrive/developer/rest-api/concepts/special-folders-appfolder
- https://learn.microsoft.com/en-us/graph/api/driveitem-update?view=graph-rest-1.0
- https://learn.microsoft.com/en-us/graph/api/driveitem-put-content?view=graph-rest-1.0
- https://learn.microsoft.com/en-us/graph/api/driveitem-createlink
- https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/paused-projects
- https://supabase.com/docs/guides/auth/row-level-security
- https://supabase.com/security
- https://supabase.com/docs/guides/storage/buckets/fundamentals
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/kv/platform/pricing/
- https://developers.cloudflare.com/kv/platform/limits/
- https://developers.cloudflare.com/kv/api/read-key-value-pairs/
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/r2/buckets/cors/
- https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/

## Limits of this record

- No account was created, nothing was signed in to, and no data was uploaded. Every claim comes from a page read in
  this run or from the record it names.
- Two research passes read the pages through a fetch that summarises them. Quoted wording may differ from the exact
  page text, so check the exact wording before quoting it.
- Several pages returned 404 or redirected: the Google production-readiness page, the Dropbox usage guide, and the
  OneDrive eTag page. The claims that rest on them are marked unverified.
- Prices and free tiers change. Check each pricing page before relying on a number.
- This record does not replace `20261208-1734-sync-storage-options`. That record covers a userscript, which has
  different limits from an extension. It is still cited by `docs/research/20261208-1747-userscript-login-for-backup.md`
  and by two work items, so it is left in place. It should be marked superseded once those references are updated.
- Nothing here was tested in Brave. The cross-browser question stays open until a test in Brave settles it.
