---
id: 20261212-1708-github-gist-sync-store
created: 2026-12-12T17:08:46+07:00
work_item: none
status: current
superseded_by: none
---

# Can a GitHub gist serve as a private sync store for the extension's ratings?

## Question

Can a GitHub gist hold the extension's ratings, categories, song details and loved dates, so that they stay in step
across browsers and devices? The question covers the rate limits, the file size, the token scopes, and whether a
conditional write can prevent overwriting.

The decision that waits on it: whether the gist is a candidate for the sync store, alongside the third-party options
in 20261212-1624-third-party-sync-options. That record asked whether to replace `chrome.storage.sync`.

## Answer

Feasible for personal use, with limits. It is not realtime and not private.

- **Realtime:** no. A gist has no push channel, so the extension polls. The poll interval is the delay. At one read a
  minute, a user spends 60 of the 5,000 authenticated requests an hour.
- **Size:** fits. A file's content through the API is capped at 1 MB, and the library is capped near 100 KB.
- **Token:** use a fine-grained personal access token with the Gists permission at write access. GitHub recommends
  fine-grained tokens. Whether that permission covers secret gists is not yet verified.
- **Writes:** no precondition such as `If-Match` is documented for gist updates. Two devices writing at once would
  overwrite each other. The existing three-way merge can reconcile most cases, but this has not been tested.
- **Privacy:** a secret gist is not private. Anyone with its URL can view it. Whether an anonymous read by ID works is
  not verified. If it does, anyone holding the gist ID can read the ratings.

Three unknowns decide the design, and each can be settled with one request made with the owner's own token:
(1) whether a secret gist can be read without a token, (2) whether the Gists permission covers secret gists, and
(3) whether the extension can reach `api.github.com` from its origin.

Recommendation: do not adopt the gist yet. Settle the three unknowns with the owner's token on a throwaway gist first.

## Findings

### Rate limits

| Finding | State | Source |
|---|---|---|
| Authenticated requests: 5,000 an hour. Unauthenticated: 60 an hour per IP | verified | https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api |
| Secondary limit: 900 points a minute per endpoint for REST. A GET costs 1 point, a PATCH or DELETE costs 5. At most 100 concurrent requests. Content creation: 80 a minute and 500 an hour | verified | same |
| A 304 response to a conditional request does not count against the primary limit, when the request carries an Authorization header | verified | https://docs.github.com/en/rest/overview/resources-in-the-rest-api and https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api |
| Conditional requests with ETag or If-None-Match on GET `/gists/{gist_id}` | unverified: the gists page does not mention ETag. General docs say most endpoints return one | settled by a request with the owner's token that compares the ETag headers |
| Conditional requests are not supported for unsafe methods (PATCH, PUT, POST, DELETE) unless the endpoint says so | verified | https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api |

### File size

| Finding | State | Source |
|---|---|---|
| A file's content in the API is capped at 1 MB. If `truncated` is true, the full content is at `raw_url`. Files over 10 MB need a git clone | verified | https://docs.github.com/en/rest/gists/gists |
| No maximum upload size or file count is stated | verified as absent | https://docs.github.com/en/rest/gists/gists |

### Token scopes

| Finding | State | Source |
|---|---|---|
| The classic `gist` scope grants write access to gists. Coverage of read access and of secret gists is not stated | unverified for personal access tokens: the scope page read is for OAuth apps | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps |
| Fine-grained personal access tokens have a Gists permission, at write access. It covers create, update, delete, fork, star and comments | verified | https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens |
| Which gist kinds (public, secret, private) the Gists permission covers | unverified: the permission page does not say | settled by a request with the owner's token on a secret gist |
| GitHub recommends fine-grained personal access tokens over classic ones | verified | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens |

### Writes and concurrency

| Finding | State | Source |
|---|---|---|
| No precondition such as `If-Match` is documented for PATCH `/gists/{gist_id}` | verified as absent | https://docs.github.com/en/rest/gists/gists |
| No concurrency control is documented for gist updates | verified as absent | https://docs.github.com/en/rest/gists/gists and the best-practices page |
| Two devices writing at once: the later write replaces the earlier one | unverified: an inference from the absence of a precondition | settled by two writers on one gist |

### Privacy and access

| Finding | State | Source |
|---|---|---|
| A secret gist is unlisted and reachable by anyone with its URL. It is not private. It can become public, but not back | verified | https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists |
| Creating or editing a gist needs a signed-in token. Reading a public gist needs none | verified in 20261208-1734-sync-storage-options, restated here | https://docs.github.com/en/rest/gists/gists |
| Whether an anonymous read of a secret gist by ID succeeds | unverified | settled by an anonymous GET of a secret gist that the owner created |
| Whether a gist is removed when the owner deletes it, or how long deleted content is kept | verified as absent: no retention statement on the creating-gists page | https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists |
| Whether the owner can delete a gist with DELETE `/gists/{gist_id}` | unverified: seen only in a search snippet; two gist deletion pages returned 404 | settled by reading the gists REST page in full |

### Polling

| Finding | State | Source |
|---|---|---|
| GitHub advises webhooks over polling, and says to poll only as often as needed on a fixed schedule | verified | https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api |
| If `x-poll-interval` is returned, wait at least that long. GitHub gives no numeric interval | verified | same |

### Extension network rules

| Finding | State | Source |
|---|---|---|
| Fetch requests from the service worker and from extension pages need `host_permissions` for the remote host | verified | https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions and https://developer.chrome.com/docs/extensions/develop/concepts/network-requests |
| `api.github.com` allows browser requests from an extension origin | unverified: not checked | settled by a request from the extension's own page |

### Cost

| Finding | State | Source |
|---|---|---|
| Whether creating gists costs anything on a free GitHub account | unverified: not researched | settled by https://github.com/pricing |

## Sources

- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://docs.github.com/en/rest/overview/resources-in-the-rest-api
- https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api
- https://docs.github.com/en/rest/gists/gists
- https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps
- https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists
- https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- https://developer.chrome.com/docs/extensions/develop/concepts/network-requests

## Limits of this record

- No gist was created, no token was used, no account was signed in to, and no data was sent anywhere.
- The pages were read through a fetch that summarises them. Quoted wording may differ from the exact page text, so
  check the exact wording before quoting it.
- Two GitHub deletion pages returned 404, and the rest of the gist-deletion claims rest on a search snippet.
  They are marked unverified.
- This record does not replace `20261208-1734-sync-storage-options`. That record covers the userscript context and
  is cited elsewhere, so it stays in place.
- Nothing here was tested from the extension. The three unknowns in the answer decide whether the gist is usable.
