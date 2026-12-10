---
id: 03
status: done
blocked_by: [02]
owns: [extension/package.json, extension/package-lock.json, .gitignore, .github/workflows, extension/pack.ts, extension/publish.ts, extension/test/pack.test.ts, extension/test/publish.test.ts, extension/README.md, extension/STORE.md, AGENTS.md, README.md]
---

# Store package, CI, publish workflow and guide

## Goal

A zip can be built for the store, CI checks every push, and a tag can publish once the owner adds
credentials.

## Acceptance

- [x] `npm --prefix extension run check` and `npm --prefix extension run pack` pass.
- [x] The publish test uses a fake `fetch` and never touches the network.
- [x] `AGENTS.md` names the new check outside the loom block; the userscript and old extension lines are gone.

## Notes

- `pack.ts`: export `async function pack(): Promise<string>`: run `build()`, zip every file of `dist`
  with `fflate` `zipSync` (paths relative to `dist`, `/` separators) to
  `extension/dist-zip/fivehearts-<version>.zip`, return the path. Add `extension/dist-zip/` to the
  ignore list.
- `publish.ts`: export `async function publish(env, zip: Uint8Array, fetchFn = fetch, sleep)`.
  Env: `CWS_SERVICE_ACCOUNT_KEY` (the key JSON), `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`; a missing one
  throws, naming it, before any request. Requests as in the research record
  20261210-0945-chrome-web-store-publishing. Poll status while `IN_PROGRESS`, at most 30 times, 10 s
  apart; any upload state other than `SUCCEEDED` fails; a non-2xx response or a publish state
  `REJECTED` or `CANCELLED` fails. Never print the key or token.
- Tests: missing credential, happy path (URLs, methods, headers, JWT claims verified with a generated
  RSA key), in-progress then success, upload failure. `pack` test: manifest at the zip root.
- `ci.yml`: on push and pull_request; ubuntu-latest, `actions/checkout@v7`, `actions/setup-node@v7`
  with node 24 and npm cache on `extension/package-lock.json`; `npm ci`, `npm run check`,
  `npm run pack` in `extension/`; upload the zip with `actions/upload-artifact@v7`.
  `permissions: contents: read`.
- `publish.yml`: on tags `v*` and `workflow_dispatch`; same setup; fail when a tag does not equal
  `v<package.json version>`; check, pack, `npm run store:publish` with the key from `secrets` and the two
  ids from `vars`. `environment: chrome-web-store`, `permissions: contents: read`.
- `STORE.md`: owner steps: developer account and fee, two-step verification, first manual upload,
  listing assets and privacy tab, service account setup, GitHub secrets and variables, releasing by tag.
  Mark the unverified points of the research record as such.
- `AGENTS.md`, below the loom block only: replace the two `node --test` lines with
  `npm --prefix extension run check`. `README.md`: add a short note at the top that the product is now
  the extension in `extension/`, and that the text below describes the old Rust player.

Ran `npm --prefix extension run check` (53 tests pass) and `pack`. Workflows were not linted or run.
