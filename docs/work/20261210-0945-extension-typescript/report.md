---
work_item: 20261210-0945-extension-typescript
created: 2026-12-10T10:00:00+07:00
---

# Report: the extension is now written in TypeScript and ready to be published

## Result

The extension is built from TypeScript with one command, and one command makes the zip for the Chrome
Web Store. Checks run automatically once the repository is on GitHub, and a version tag can publish
once you add your store credentials. The old userscript is removed. Nothing was published, pushed or
tried on the real YouTube Music site.

## Try it

1. Run `npm --prefix extension ci`, then `npm --prefix extension run build`.
2. Open `chrome://extensions`, remove an older fivehearts entry, click Load unpacked and choose
   `extension/dist`.
3. Open https://music.youtube.com. Song rows show five hearts, and your earlier ratings are still there.

## Checked

- `npm --prefix extension run check` passes: ran, 54 tests pass.
- The tracked product code holds no JavaScript source file: ran.
- Every case of the old userscript tests exists as a TypeScript test and passes: ran.
- The built script shows heart controls and stores a rating under the old storage key: ran, on a
  simulated page only.
- `pack` writes one zip with the manifest, content script and icons: ran.
- A workflow runs the check on every push and pull request: read, a real run needs a person.
- The publish workflow uploads, submits and names a missing credential: ran against a fake network.
- A guide lists the owner's steps: read, a person must follow it.

## Unsure choices

- CI and publishing are written for GitHub Actions. If the repository goes elsewhere, the two workflow
  files must be rewritten; the scripts they call stay.

## Undo

Revert the commits of this work item, from `5dadde2` to the closing commit, newest first.

## Needs you

- Try the extension on the live site.
- Create a GitHub repository and push to see CI run.
- Follow `extension/STORE.md` for the store account, first upload and credentials.
- Before the first real publish, pin the workflow actions to commit SHAs (review finding F7).

## Lessons

The merge rule does not list research records among a work item's own paths, although loom commits them
with the item. The active plays label work item had to be parked first because it owned the same files.
