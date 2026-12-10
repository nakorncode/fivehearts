---
id: 20261210-1400-browser-tests
status: active
created: 2026-12-10T14:00+07:00
kind: feature
---

# Test the built extension in a real browser, and name heart buttons after their song

## Problem

Tests run only on a simulated page, so the manifest, the relay and the browser store were never
exercised. Heart buttons of every row share one name.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Playwright, pinned, loads the built extension in its Chromium; the tests use Node's own runner. | Already chosen for browser tests; no second runner. | docs/research/20261209-0959-browser-test-tools.md |
| D2 | Pages are local fixtures and every other request is blocked. | Automated access to the live site conflicts with its terms. | docs/research/20261209-0959-browser-test-tools.md |
| D3 | The browser tests are a separate `e2e` command, not part of `check` or CI. | They need a browser download. | assistant |
| D4 | A row's heart button is named "Rate N of 5 hearts: title". The player panel keeps the short name. | Rows must be told apart. | assistant |

Withdrawn: running the browser tests against the live site.

## Acceptance

- [ ] `npm --prefix extension run e2e` loads the built extension and passes: table, rating, sync round trip.
- [ ] Heart buttons in the table and in list rows carry the song's title. Test.
- [ ] `npm --prefix extension run check` passes.
- [ ] AGENTS.md says when to run the browser tests and how to look around with agent-browser.

## Out of scope

- Running the browser tests in CI.

## Technical shape

One test file under `extension/e2e` with its fixture page; screenshots go to an ignored folder.

## Registration points

- AGENTS.md checks, extension README commands, `.gitignore`, `tsconfig.json`: task 01.

## Risks and unverified facts

- Fixtures cannot notice that YouTube Music changed its markup.

## Provenance

- docs/research/20261209-0959-browser-test-tools.md
