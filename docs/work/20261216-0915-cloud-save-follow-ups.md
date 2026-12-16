---
status: active
created: 2026-12-16T09:15+07:00
---

# Fix the four weak points of cloud save

## Problem

The review of cloud save left four edge cases (P57): a change can stay unpushed across two tabs, a corrupt cloud copy cannot be replaced from the page, a push at page close may be lost, and a refused database address reads only as "sync is off".

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | The stored sync state carries an edit number shared by the tabs; a push clears `dirty` only when that number did not move | A per-tab counter cannot see another tab's change |
| D2 | A corrupt cloud copy can be replaced only by a button and a confirmation; a copy of a newer format cannot | Replacing is a loss, and a newer copy is not corrupt |
| D3 | On page close the page hands one compare-and-set write to the relay in a synchronous event, without waiting for a reply | Several round trips do not finish while a page closes |
| D4 | A conflict whose two sides are identical is adopted without a dialog | The device never hears the reply of its own close write |

## Done when

- [ ] A change made in one tab while another pushes is pushed by a later sync. Unit test.
- [ ] An unreadable cloud copy can be replaced after a confirmation, and a newer format cannot. Unit tests.
- [ ] A change made just before the page closes reaches the fake database, and the next open shows no dialog. End-to-end test.
- [ ] With a saved address that is not on upstash.io, the menu says why sync is off. Unit test.
- [ ] `npm --prefix extension run check` and `npm --prefix extension run e2e` pass.

## Tasks

- [x] T1 Two tabs. Files: `extension/src/sync-engine.ts`, its test. Check: `check`.
- [ ] T2 Replace a corrupt copy. Files: `sync-rules.ts`, `sync-engine.ts`, `menu.ts`, `menu-panel.ts`, `page.ts`, tests. Check: `check`.
- [ ] T3 Push at close. Files: `sync-protocol.ts`, `relay.ts` path, `sync-engine.ts`, `page.ts`, tests, `e2e/sync.test.ts`. Check: `check`, `e2e`.
- [ ] T4 Say why sync is off. Files: `sync-protocol.ts`, `worker-core.ts`, `sync-engine.ts`, tests. Check: `check`.
