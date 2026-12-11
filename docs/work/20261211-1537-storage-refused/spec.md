---
id: 20261211-1537-storage-refused
status: active
created: 2026-12-11T15:37+07:00
kind: fix
---

# Tell the owner when a rating cannot be saved

## Problem

When the browser refuses to store the library, for example because its storage is full, a heart click still
shows on the page but is not saved. Reloading the page then loses the change, and nothing says so.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | When a library save is refused, the menu's status line shows: "Not saved: browser storage is full or blocked. Export a backup to keep a copy." | The status line already shows sync messages, and the owner looks there. An alert on every click would be too intrusive. | assistant |
| D2 | The change stays on the page until reload. No retry and no queue are added. | A queue would need storage that may also be full. The export file is the existing safe route. | assistant |
| D3 | The notice is cleared after the next save succeeds. | A notice left on the screen would say the change is lost when it has been saved. | assistant |
| D4 | A refused save is detected from the exception the write throws, not from a size estimate. | The exception is the only signal that the write failed; a size estimate would differ by browser and by the stored text. | assistant |
| D5 | The details cache and the category choice stay silent when refused. | Details are filled again when a song is shown or played, and a category choice is a view setting. Neither loses ratings. | noted by assistant |

Withdrawn: a retry queue kept in memory or in another store (D2); an alert on every refused click (D1); a size
check before each save (D4).

## Acceptance

- [ ] When the browser refuses the library save after a heart click, the menu's status line shows the notice of D1,
      and the heart still shows on the page. Proven by a new end-to-end test that fails before the change and
      passes after it.
- [ ] After a later save succeeds, the notice is gone. Proven by the same end-to-end test.
- [ ] A save that succeeds shows no notice. Proven by the existing end-to-end tests still passing.
- [ ] `npm --prefix extension run check` passes.
- [ ] `npm --prefix extension run e2e` passes.

## Out of scope

- Details and the category choice when a write is refused (D5).
- Retrying or queuing refused saves (D2).
- Freeing space, and any change to the stored format. The stored library stays the same.
- Refused writes to the sync store, which the sync status already reports.

## Technical shape

Only the function that saves after a rating changes is touched. It catches the refused write, keeps a flag, and
shows or clears the notice through the menu's status function, the same one the sync uses. The end-to-end test
fills the page's local storage up to its limit with a filler key, clicks a heart, checks the status line, then
removes the filler and checks that a later save clears the notice.

## Registration points

- none

## Risks and unverified facts

- The local storage limit of the browser is not checked by the test. The filler is sized by a search for the
  largest value the browser accepts, so the test does not depend on the exact limit. Verified when the test runs.
- The notice also covers blocked storage. The wording says so, and no separate case is added.

## Provenance

- The R42 interview, plan step 2, which found that a refused write is not handled (its finish summary).
- The roadmap note of R44.
