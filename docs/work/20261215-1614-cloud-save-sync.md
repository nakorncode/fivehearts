---
status: active
created: 2026-12-15T16:14+07:00
---

# Keep ratings and settings in step between the owner's browsers, like a cloud save

## Problem

Ratings move between browsers only through a file export and import. The owner wants them saved to a place of their own and brought back on another machine, without instant sync, and wants to choose when two machines disagree. The decision is `docs/decisions/20261215-1614-cloud-save-sync.md`; this file holds the tasks.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Follow the decision file for store, data, timing and conflict | The owner asked the assistant to decide, 2026-12-15 |
| D2 | The client is TypeScript in `extension/src`, taken from `spikes/upstash/lib.js`, with no new dependency | `docs/decisions/20261211-1734-stack.md` |
| D3 | The decision logic (pull, push, conflict) is a pure function of the device state and the cloud state, tested without a browser | Every branch needs a test, and a browser test per branch would be slow |
| D4 | The device name comes from the options page, with a short random default | The conflict dialog must say which machine wrote the cloud copy |

## Done when

- [ ] With no URL and token saved, nothing is sent anywhere and the menu says sync is off. Checked by a unit test that fails when any request is made.
- [ ] Every row of the decision table of the conflict rule has a test: take cloud, push, conflict, both unchanged, and a push refused by a newer version. `npm --prefix extension run test`.
- [ ] A change is pushed once, 30 seconds after the last of a burst, and at once on hide. Checked by a unit test with a fake clock.
- [ ] The conflict dialog offers Merge, Use cloud and Keep this device, and nothing is overwritten before the choice. Checked by a unit test and an end-to-end test with a fake Upstash server.
- [ ] The token never reaches the page: the menu, the relay messages and the exports hold no token. Checked by a test that searches them for it.
- [ ] `npm --prefix extension run check` and `npm --prefix extension run e2e` pass, and the screenshots are looked at.
- [ ] The owner runs it once against their real database in two browsers and confirms a heart set in one appears in the other. Checked by a person.
- [ ] `docs/GOAL.md`, the extension README, `STORE.md` and the glossary describe the new sync and no longer say "browser account".

## Tasks

- [x] T1 Cloud client and sync rules. Files: `extension/src/cloud.ts`, `extension/src/sync-rules.ts`, tests for each. The client wraps the REST calls of the spike (get version, get data, compare-and-set write); the rules are the pure decision function and the debounce timer. Check: the new unit tests.
- [ ] T2 Plumbing. Files: `extension/manifest.json`, `extension/build.ts`, a service worker, a relay content script, an options page with the URL, token and device name. Restore the shape of the removed bridge from `e5ac734`'s parent. Check: the build unit test reads the manifest; the token appears only in the worker and the options page.
- [ ] T3 Menu and dialog. Files: `extension/src/menu*.ts`, a conflict dialog. A status line, a Sync now button, and the three-button conflict dialog. Check: menu unit tests.
- [ ] T4 Triggers. Files: `extension/src/page.ts`. Pull on open and on focus after 5 minutes, push after the delay and on hide. Check: unit tests with a fake clock.
- [ ] T5 End to end and documents. Files: `extension/e2e`, `docs/GOAL.md`, README, `STORE.md`, glossary. A fake Upstash server in the test serves the REST calls. Check: `npm --prefix extension run e2e`.

## Result

(Written when the work closes.)
