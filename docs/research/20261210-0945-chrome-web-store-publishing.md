---
id: 20261210-0945-chrome-web-store-publishing
created: 2026-12-10T09:50:00+07:00
work_item: 20261210-0945-extension-typescript
status: current
superseded_by: none
---

# How can CI publish a new version to the Chrome Web Store?

## Question

Which API, credentials and requests does a publish workflow need? The publish script waits on it.

## Answer

Use the Chrome Web Store API v2 with a Google service account. Upload the zip to an existing item, wait
while the upload is in progress, then call publish. The first version of an item is uploaded by hand in
the Developer Dashboard.

Base: `publishers/{publisherId}/items/{itemId}`. Scope: `https://www.googleapis.com/auth/chromewebstore`.

- Token: POST `https://oauth2.googleapis.com/token`, form fields `grant_type`
  (`urn:ietf:params:oauth:grant-type:jwt-bearer`) and `assertion`, an RS256 JWT with claims `iss` (the
  service account email), `scope`, `aud` (the token URL), `iat` and `exp`.
- Upload: POST `https://chromewebstore.googleapis.com/upload/v2/{name}:upload`, the raw zip as the body.
- Status: GET `https://chromewebstore.googleapis.com/v2/{name}:fetchStatus`, field
  `lastAsyncUploadState`.
- Publish: POST `https://chromewebstore.googleapis.com/v2/{name}:publish`, response field `state`.

## Findings

| Finding | State | Source |
|---|---|---|
| API v1.1 was supported until 15 October 2026; v2 replaces it | verified | https://developer.chrome.com/docs/webstore/api/v1 |
| Upload, status and publish URLs; bearer token; raw zip body | verified | https://developer.chrome.com/docs/webstore/using-api |
| Response fields `uploadState`, `lastAsyncUploadState`, `state` | verified | https://developer.chrome.com/docs/webstore/api/reference/rest/v2/media/upload and the fetchStatus and publish pages beside it |
| Upload states `SUCCEEDED`, `IN_PROGRESS`, `FAILED`, `NOT_FOUND`; item states include `PENDING_REVIEW`, `STAGED`, `PUBLISHED`, `PUBLISHED_TO_TESTERS`, `REJECTED`, `CANCELLED` | unverified: read through a summarising fetch | https://developer.chrome.com/docs/webstore/api/reference/rest/v2/UploadState |
| A service account works after its email is added under Account in the Developer Dashboard; one per publisher | verified | https://developer.chrome.com/docs/webstore/service-accounts |
| JWT grant type, token URL and claims | unverified: read in summary form; the first real publish settles it | https://developers.google.com/identity/protocols/oauth2/service-account |
| v2 cannot create a new item, so the first upload is manual | unverified: inferred from the announcement | https://developer.chrome.com/blog/cws-api-v2 |
| A one-time registration fee applies | verified; the amount is unverified | https://developer.chrome.com/docs/webstore/register |
| Two-step verification is required to publish | unverified: search summary | https://developer.chrome.com/docs/webstore/program-policies/policies |
| The listing needs a 128x128 icon in the zip and at least one screenshot of 1280x800 or 640x400 | verified | https://developer.chrome.com/docs/webstore/images |
| A privacy policy is required when the product handles user data; whether local ratings count is open | unverified | https://developer.chrome.com/docs/webstore/program-policies/privacy |
| Latest major tags: `actions/checkout`, `actions/setup-node`, `actions/upload-artifact` are `v7` | unverified: read from release pages of moderate legibility | https://github.com/actions/checkout/releases/latest |

## Sources

- https://developer.chrome.com/docs/webstore/using-api
- https://developer.chrome.com/docs/webstore/api/reference/rest.md.txt
- https://developer.chrome.com/docs/webstore/service-accounts
- https://developer.chrome.com/blog/cws-api-v2
- https://developers.google.com/identity/protocols/oauth2/service-account
