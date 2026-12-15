---
id: 20261215-1434-realtime-single-owner-sync-store
created: 2026-12-15T14:34:00+07:00
work_item: none
status: current
superseded_by: none
---

# Which free hosted store can sync the extension's data in near real time for one owner who pastes one key?

## Question

Which free hosted service can keep the extension's settings, hearts (ratings) and song data in step across the
owner's browsers in near real time, so that the data comes back on a new machine? The owner is the only user and
may paste one key or token into the extension. No server of ours may run.

The decision that waits on it: P56 in `docs/PLAN.md` ("which hosted service keeps the data, and whether a sign-in
is needed"). This record narrows `20261212-1624-third-party-sync-options` and `20261212-1708-github-gist-sync-store`
on the points they left unverified: realtime push, auth by one key, and calling the service straight from an
extension. It does not replace them; their Google Drive, Dropbox, OneDrive, Cloudflare and gist findings still hold.

## Answer

Two candidates fit "one pasted key, realtime, free, no server of ours". Neither is proven from an extension yet.

1. **Upstash Redis** is the simplest fit on paper. One bearer token authenticates plain HTTP calls. The REST API can
   subscribe over Server-Sent Events. The free tier needs no card. The data is one string key that holds the whole
   library, so a write is a `SET` and other browsers hear a `PUBLISH`. Unknown: CORS, compare-and-set, whether the
   subscribe stream counts against the 500,000 commands a month, and whether an idle free database is removed.
2. **Firebase Realtime Database** also streams over plain HTTP (EventSource) and supports `if-match` on a PUT, which
   gives a safe overwrite check. Free (Spark) needs no card. The weak point is the credential. A rules-open path
   needs no key but anyone who learns the path can read and write it. An ID token expires and needs a sign-in flow.
   Whether a legacy database secret is still accepted, and how to send it, is unverified.

**Supabase** works but does not meet "paste one key". The docs forbid a secret key in a browser, so the owner would
need an email and password account plus row-level-security policies. It has realtime over a plain WebSocket, and a
WebSocket keeps an MV3 service worker alive. Free projects pause after 7 days of low activity, and whether the
extension's own requests count as activity is unverified.

**Ably** is the strongest pure realtime option with indefinite stored state, but its state API, CORS and card rule
were not read. **Turso** and **Neon** are durable but have no push, so they would need polling. The rest are dropped
(see the table).

Recommendation: test Upstash Redis first, with one throwaway database and the owner's own token, from an extension
service worker in Brave and Chrome. Test Firebase Realtime Database second, only if Upstash fails on CORS or on the
command budget. The five checks are listed under "What would settle it".

## Findings

### Upstash Redis

| Finding | State | Source |
|---|---|---|
| Free: 500,000 commands a month, 250 MB, 10 MB largest request, 10 GB bandwidth a month | verified | https://upstash.com/pricing/redis |
| No card needed on the free tier | verified | https://upstash.com/pricing/redis |
| REST calls authenticate with `Authorization: Bearer <token>`, or a `_token` URL parameter | verified | https://upstash.com/docs/redis/features/restapi |
| SUBSCRIBE and PUBLISH work over REST with `Accept: text/event-stream` | verified | https://upstash.com/docs/redis/features/restapi |
| The standard token gives full access to the database, and a read-only token exists | verified | https://upstash.com/docs/redis/features/restapi |
| An anonymous database is deleted after 3 days unless claimed | verified | https://upstash.com/docs/redis/features/restapi |
| Whether an account-owned free database is removed after inactivity | unverified | settled by Upstash's free-tier terms, or a database left idle |
| Whether an open SSE subscription counts commands, and how many | unverified | settled by reading the pricing FAQ, or by watching the usage counter during a test |
| CORS and a `chrome-extension://` origin | unverified | settled by a request from the extension's service worker. Host permissions already allow it (see the Chrome row) |
| Compare-and-set (for example `WATCH`, or a Lua script, over REST) | unverified | settled by the REST page for transactions and `EVAL`, or a two-writer test |

### Firebase (Realtime Database, Firestore, Auth)

| Finding | State | Source |
|---|---|---|
| Spark limits for Realtime Database: 1 GB stored, 10 GB a month downloaded, 100 simultaneous connections | verified | https://firebase.google.com/pricing and https://firebase.google.com/docs/database/usage/limits |
| No payment details are needed for no-cost products, and Realtime Database has no-cost quota on any plan (default instance) | verified | https://firebase.google.com/docs/projects/billing/firebase-pricing-plans |
| Whether a new project or region needs the Blaze plan for Realtime Database | unverified: pages silent | settled by creating a project |
| REST `PUT` and `PATCH` work with plain `fetch()` | verified | https://firebase.google.com/docs/database/rest/save-data |
| The REST API streams over EventSource with `Accept: text/event-stream`, and may answer with a 307 redirect | verified | https://firebase.google.com/docs/database/rest/retrieve-data |
| `if-match` with an ETag works on `PUT` and `DELETE`. PATCH is not supported for it | verified | https://firebase.google.com/docs/database/rest/save-data |
| A path whose rules allow public access is readable and writable over REST with no credential | verified | https://firebase.google.com/docs/database/rest/auth |
| An ID token goes in `auth=`, and it expires after a short time | verified | https://firebase.google.com/docs/database/rest/auth |
| A service-account access token bypasses the rules. It is a full secret and unfit to paste into an extension | verified for the bypass; the "unfit" part is our inference | https://firebase.google.com/docs/database/rest/auth |
| Legacy database secrets are still mentioned as a long-lived credential | verified | https://firebase.google.com/docs/database/rest/auth |
| How a legacy secret is sent, and whether new projects can still get one | unverified: page silent | settled by the project's service-accounts settings page |
| The web API key is not a secret for Firebase services. It should be restricted | verified | https://firebase.google.com/docs/projects/api-keys |
| Firestore free: 1 GiB, 10 GiB a month egress, 50,000 reads and 20,000 writes a day | verified | https://firebase.google.com/pricing |
| Firestore REST accepts an ID token or OAuth token as a bearer, and applies rules to ID-token calls | verified | https://firebase.google.com/docs/firestore/use-rest-api |
| Firestore REST realtime listen | unverified: page covers create, read, update and delete only | settled by the Firestore REST reference |
| Email and password sign-in through the Identity Toolkit REST API with the web key | unverified | settled by the Identity Toolkit reference |
| Firebase's own Chrome guide: popup sign-in is blocked, and needs an offscreen document | verified | https://firebase.google.com/docs/auth/web/chrome-extension |
| Whether the Realtime Database SDK runs inside a service worker | unverified | settled by a test. The REST route needs no SDK |
| Whether an inactive Spark project is paused or deleted | unverified: pages silent. This is absence, not proof of no policy | https://firebase.google.com/support/faq |
| A deleted project needs 30 days to be fully removed | verified | https://firebase.google.com/support/faq |

### Supabase

| Finding | State | Source |
|---|---|---|
| Free: 500 MB database, 5 GB egress, 200 realtime connections, 2 million realtime messages a month, 2 active projects | verified | https://supabase.com/pricing |
| Whether a card is needed to sign up | unverified: pricing page silent | settled by the sign-up flow |
| A project with low activity over 7 days is paused. It restores with its data for up to 1 year (an older changelog said 90 days) | verified, with the conflict noted | https://supabase.com/docs/guides/platform/free-project-pausing |
| Whether requests from the extension itself count as activity | unverified: the page says "a few user requests" are enough but does not say about automated ones | settled by leaving a test project idle with a daily ping |
| The publishable key is safe in a browser. A secret key bypasses row-level security and must never be in a browser | verified | https://supabase.com/docs/guides/api/api-keys |
| The `anon` and `service_role` keys are being deprecated in early 2027 | verified | https://supabase.com/docs/guides/api/api-keys |
| Realtime over a plain WebSocket: `wss://<ref>.supabase.co/realtime/v1/websocket?apikey=<key>`, a `phx_join` message, and a heartbeat at least every 25 seconds | verified | https://supabase.com/docs/guides/realtime/protocol |
| A subscriber receives a change only with a SELECT policy. DELETE events skip the policies | verified | https://supabase.com/docs/guides/realtime/postgres-changes |
| Email and password sign-in through `/auth/v1/token?grant_type=password` with `fetch()` | unverified: the page example uses a phone number | settled by a request against a test project |
| Compare-and-set with a PATCH filter on a version column | unverified: not on the pages read | settled by a two-writer test |
| A service worker idles out after 30 seconds, and an active WebSocket message resets the timer (Chrome 116) | verified | https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle |
| Supabase has no guide for Chrome extensions | unverified: none found in a search | https://supabase.com/docs |

### Other services

| Finding | State | Source |
|---|---|---|
| Turso free: 100 databases, 5 GB, 500 million rows read and 10 million written a month, no card. HTTP calls use a bearer token. No push | verified | https://turso.tech/pricing and https://docs.turso.tech/sdk/http/quickstart |
| Neon free: 1 GB a project, 100 compute-unit hours, no card, free projects not paused for inactivity. It authenticates with Postgres credentials, and has no push | verified | https://neon.com/pricing |
| Ably free: 6 million messages a month, 500 connections, 64 KiB largest message, 30-day message history, LiveObjects state kept with no expiry | verified | https://ably.com/pricing and https://ably.com/docs/platform/pricing/limits |
| Ably docs warn against embedding the basic key in a public web page | verified | https://ably.com/docs/api/rest-api |
| Ably's LiveObjects API, CORS and card rule | unverified | settled by the Ably LiveObjects docs and a test |
| Pusher Channels free: 100 connections, 200,000 messages a day, realtime only, no storage | verified | https://pusher.com/channels/pricing |
| Appwrite Cloud pauses a project after one week of inactivity, and its realtime does not take an API key from a raw client | verified | https://appwrite.io/pricing and https://appwrite.io/docs/apis/realtime |
| Convex's HTTP API is one-shot and its live updates need the client SDK, so a realtime route needs functions of ours | verified | https://docs.convex.dev/http-api/ |
| jsonbin.io free allows a bin of 100 KB at most, below the library size we may reach | verified | https://www.jsonbin.io/pricing |
| The MongoDB Atlas Data API has reached end of life | verified | https://www.mongodb.com/docs/atlas/app-services/data-api/ |
| Deno Deploy is sunsetting in April 2027, and Deno KV is reached only through Deno code | verified | https://docs.deno.com/deploy/reference/deno_kv/ |
| PartyKit was acquired by Cloudflare; it needs code of ours on Durable Objects | verified for the acquisition | https://blog.cloudflare.com/cloudflare-acquires-partykit |
| npoint.io, PocketBase Cloud and IBM Cloudant Lite free-tier terms | unverified: no usable official page was read | settled by their own pricing pages |

### Extension network rules

| Finding | State | Source |
|---|---|---|
| An extension page or service worker can reach remote servers when the manifest lists the host in `host_permissions`. A content script is still subject to CORS | verified | https://developer.chrome.com/docs/extensions/develop/concepts/network-requests |
| The default `extension_pages` policy is `script-src 'self'; object-src 'self';`. It does not mention `connect-src` or `wss://` | verified for the text; that no change is needed for `wss://` is our inference | https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy |
| MV3 forbids remotely hosted code. JSON data is not code | verified | https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code |
| A service worker stops after 30 seconds without an event. A long SSE stream is not stated to hold it open | unverified for SSE: only WebSocket is documented to extend the lifetime | settled by a test, or by an offscreen document |
| All of the above in Brave | unverified: no page covers Brave | settled by a test in Brave |

## What would settle it

1. Create a free Upstash database, with the owner's own account. Read its usage counter and its inactivity terms.
2. From an extension service worker in Brave and Chrome: `SET` a 100 KB string, `GET` it back, and open an SSE
   `SUBSCRIBE`. Check that CORS allows it and that the stream survives the 30-second idle rule. If the stream dies, poll
   with a `GET` every minute (about 43,200 commands a month), or hold the stream in an offscreen document.
3. Try a two-writer test with `SET` and a version field, to see what a lost write looks like.
4. If Upstash fails any of the three, repeat steps 2 and 3 on Firebase Realtime Database with a rules-open,
   hard-to-guess path, then with an ID token.
5. Decide how the library is cut up. A whole-library string is simple. Its worst case is a lost write, which the
   existing three-way merge may cover, as the gist record also assumed.

## Sources

- https://upstash.com/pricing/redis
- https://upstash.com/docs/redis/features/restapi
- https://firebase.google.com/pricing
- https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
- https://firebase.google.com/support/faq
- https://firebase.google.com/docs/database/usage/limits
- https://firebase.google.com/docs/database/rest/auth
- https://firebase.google.com/docs/database/rest/save-data
- https://firebase.google.com/docs/database/rest/retrieve-data
- https://firebase.google.com/docs/firestore/use-rest-api
- https://firebase.google.com/docs/projects/api-keys
- https://firebase.google.com/docs/auth/web/chrome-extension
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://supabase.com/docs/guides/api/api-keys
- https://supabase.com/docs/guides/realtime/protocol
- https://supabase.com/docs/guides/realtime/postgres-changes
- https://turso.tech/pricing
- https://docs.turso.tech/sdk/http/quickstart
- https://neon.com/pricing
- https://ably.com/pricing
- https://ably.com/docs/platform/pricing/limits
- https://ably.com/docs/api/rest-api
- https://pusher.com/channels/pricing
- https://appwrite.io/pricing
- https://appwrite.io/docs/apis/realtime
- https://docs.convex.dev/http-api/
- https://www.jsonbin.io/pricing
- https://www.mongodb.com/docs/atlas/app-services/data-api/
- https://docs.deno.com/deploy/reference/deno_kv/
- https://blog.cloudflare.com/cloudflare-acquires-partykit
- https://developer.chrome.com/docs/extensions/develop/concepts/network-requests
- https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy
- https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code

## Limits of this record

- No account was created, no token was used and no data was sent anywhere. Every claim comes from a page that a
  research sub-agent read in this run, through a fetch that may summarise pages. Quoted wording may differ from the
  page, and a few pages answered 404 or returned a partial page. Those claims are marked unverified.
- A few figures came from a search snippet and were not re-read: the Supabase 1 GB resume limit is left out for that
  reason.
- Prices and free tiers change. Check each pricing page when you sign up.
- Nothing was tested in Brave or from an extension.
