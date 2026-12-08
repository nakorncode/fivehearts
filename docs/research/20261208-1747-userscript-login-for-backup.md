---
id: 20261208-1747-userscript-login-for-backup
created: 2026-12-08T17:47:58+07:00
work_item: none
status: current
superseded_by: none
---

# Which login and storage let a userscript create and edit one small backup file with no server?

## Question

Which login and storage combination lets a userscript running in the browser on music.youtube.com create and edit one small backup JSON file (about 1 MB at most) with no server of our own? GitHub Gist is the main candidate, and Google login (OAuth) is the alternative. The decision that waits on it: the login and storage choice for R17 (sync ratings between devices). R17 is `deferred` in `docs/ROADMAP.md`.

This record builds on `20261208-1734-sync-storage-options.md`, which surveyed hosted storage. It does not repeat that survey.

## Answer

- **GitHub Gist** is the simplest route. The gist REST API creates and updates a file with plain requests, and a file holds up to 1 MB. The weak point is the token: a token with gist scope reaches every gist its user owns. A paste-in token or the device flow avoids a server, but the device flow asks the user to type a code.
- **Google login** gives the narrowest token. The `drive.appdata` scope reaches only one hidden folder for this app, and the token model needs no client secret. The main risk is origin: the Google client must list the page's origin, and music.youtube.com is not a domain this project controls. This is unverified and is the first thing to test.
- **Others** (Dropbox, Microsoft, Firebase, Supabase) can work from a page with PKCE or security rules, but each needs an app or project the owner controls. None is clearly better than the Google appdata route for a small private file.

Taken together: GitHub Gist is the simplest feasible backup. Google appdata is the better-scoped sync option, with an unverified origin question. A server-less design has to keep a token in the page, so the token's reach is the main design choice.

## Findings

| Finding | State | Source |
|---|---|---|
| Creating a gist is `POST /gists`, and updating one is `PATCH /gists/{gist_id}` | verified | https://docs.github.com/en/rest/gists/gists |
| A gist file holds up to 1 MB | verified | https://docs.github.com/en/rest/gists/gists |
| api.github.com answers cross-origin browser requests with `Access-Control-Allow-Origin` | unverified: the claim comes from a search snippet, not a page read | Would be settled by a browser request from a local test page, with no sign-in |
| The GitHub device flow needs no client secret, and user access tokens expire after 8 hours | verified | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps |
| The GitHub OAuth web flow accepts PKCE with S256 | verified | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps |
| The GitHub OAuth web flow's code exchange still needs a client secret for an OAuth App when PKCE is used | unverified: the page states PKCE is accepted, not whether the secret can be dropped | Would be settled by a test exchange with a client the owner controls |
| New GitHub OAuth apps registered from January 5, 2027 receive only expiring tokens | verified, dated | https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps |
| A classic personal access token with gist scope reaches every gist of its user until revoked | unverified: the scope page was not quoted | Would be settled by the GitHub scopes documentation |
| A fine-grained token can be limited to gists | unverified | Would be settled by the fine-grained token permissions page |
| `drive.appdata` is non-sensitive, hidden from the Drive interface, and inaccessible to other apps | verified | https://developers.google.com/drive/api/guides/appdata |
| Google's browser token model needs no client secret, only a client ID | verified | https://developers.google.com/identity/oauth2/web/guides/use-token-model |
| Google accepts the client ID from a page on music.youtube.com | unverified: the client must list the page's origin, and the project does not control that domain | Would be settled by a test client with a local origin, and by Google's authorized JavaScript origins rules |
| A Google access token from the token model lasts about one hour | unverified: commonly cited, not read | Would be settled by the token model page's `expires_in` text |
| Dropbox PKCE for a single-page app needs no client secret and gives no refresh token | verified | https://docs.dropboxapi.com/dropbox-api/docs/oauth |
| A Microsoft single-page refresh token lasts about 24 hours and does not slide | unverified: from a search snippet | Would be settled by the MSAL token lifetime page |
| Firebase rules can restrict a document to `request.auth.uid == userId` | verified | https://firebase.google.com/docs/rules/rules-language |
| The Firestore document size limit is 1 MiB | unverified: not on the page read | Would be settled by the Firestore quotas page |
| Supabase row-level security can restrict rows to the signed-in user | verified in part: the page was read only partly | https://supabase.com/docs/guides/auth/row-level-security |
| localStorage is scoped to one origin, and other origins cannot read it | verified | https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API |
| Any script running on music.youtube.com can read a token kept in its localStorage, including a userscript running in the page | unverified: an inference from the same-origin rule, not a quoted statement | Would be settled by reading the same-origin rule on the MDN page and by a test on a page the owner controls |
| music.youtube.com sends a Trusted Types or CSP header that would block a third-party SDK `<script src>` | unverified: the response headers were not read | Would be settled by reading the response headers of music.youtube.com in the browser's network panel, with no sign-in |
| A `<script src>` element added by page code was blocked on music.youtube.com during a browser check in this session | observed in this session; not written in any repository document | Would be settled by repeating the check; a userscript manager may inject code differently |

## Sources

- https://docs.github.com/en/rest/gists/gists
- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- https://developers.google.com/drive/api/guides/appdata
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://docs.dropboxapi.com/dropbox-api/docs/oauth
- https://firebase.google.com/docs/rules/rules-language
- https://supabase.com/docs/guides/auth/row-level-security
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/require-trusted-types-for
- https://learn.microsoft.com/en-us/entra/msal/javascript/browser/token-lifetimes (search snippet only)

## Token-in-page risk

- A token kept in the page is reachable by any script on the same origin. The userscript runs in that page with `@grant none`, so it has the same reach.
- A GitHub token with gist scope exposes every gist of its user. A Google appdata token exposes one hidden folder. For a private file, the narrower token is safer.
- Keep the payload low-value and short-lived where the provider allows. An encryption key stored in the same page does not add protection.

## Limits of this record

- No OAuth app, token, gist or account was created, and nothing was signed in to.
- Token lifetimes and policies change. Re-check the provider pages before relying on them.
- The browser-side questions (origin acceptance, CSP, CORS) need a test on a page the owner controls, with no sign-in on a live account.
