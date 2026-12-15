# Publishing to the Chrome Web Store

These steps need your own accounts, so only you can do them. Facts and their sources are in
[the research record](../docs/research/20261210-0945-chrome-web-store-publishing.md). Points marked
"check" were not verified; confirm them on the page when you get there.

## Once

1. Register as a Chrome Web Store developer. There is a one-time fee (check the amount).
2. Turn on two-step verification for that Google account (check: required to publish). In the Developer
   Dashboard, under Account, verify the publisher contact email (check: required to publish).
3. Run `npm ci` and `npm run pack` here. In the Developer Dashboard, create a new item and upload
   `dist-zip/fivehearts-<version>.zip` by hand (check: the API cannot create an item).
4. Fill in the listing: description, at least one screenshot of 1280x800 or 640x400, and the privacy
   practices tab. The extension keeps ratings in the browser, in this site's own storage. Nothing goes to the
   developer. The user can save the ratings to a file and load them again. An optional cloud save sends the
   ratings and one setting to a database the user created at Upstash, and only after the user saves that
   database's address and token on the extension's options page. The address and token stay in the extension's
   own storage. The permissions are `storage` (for that address and token) and the host `*.upstash.io` (to
   reach the user's database). A privacy policy
   link may be required (check). Replace the placeholder icons in `icons/` if you want your own. Then submit
   this first version for review in the Dashboard (check: needed before the API can publish updates).
5. Note the publisher id and the item id from the Dashboard.
6. In Google Cloud Console, create or pick a project, enable the Chrome Web Store API, create a service
   account with no roles, and create a JSON key for it (check: the API must be enabled and no role is
   needed).
7. In the Developer Dashboard, under Account, add the service account email.
8. Put the repository on GitHub. Under its settings, create the environment `chrome-web-store` with:
   - secret `CWS_SERVICE_ACCOUNT_KEY`: the whole JSON key file;
   - variables `CWS_PUBLISHER_ID` and `CWS_EXTENSION_ID`.
   Add yourself as a required reviewer of the environment if you want to approve each release
   (check: may be unavailable for a private repository on a free plan).
9. Delete the local key file after it is stored. Never commit it.

## Each release

1. Raise `version` in `package.json`, run `npm install --package-lock-only`, and commit.
2. Tag the commit `v<version>` and push the commit and the tag. The publish workflow checks, packs,
   uploads and submits for review.

The store reviews each submission before users get it (check).

## Without GitHub

Set `CWS_SERVICE_ACCOUNT_KEY`, `CWS_PUBLISHER_ID` and `CWS_EXTENSION_ID` in your shell, then run
`npm run pack` and `npm run store:publish`.
