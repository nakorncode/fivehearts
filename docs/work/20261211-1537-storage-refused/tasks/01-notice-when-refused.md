---
id: 01
status: done
blocked_by: []
owns: [extension/src/page.ts, extension/e2e/extension.test.ts]
---

# Show a notice when a library save is refused

## Goal

When a heart click cannot be saved because the browser refuses the write, the menu's status line says so, and the
heart still shows on the page. A later save that succeeds clears the notice.

## Acceptance

- [x] A new end-to-end test is written first, and it fails before the change: it fills the page's local storage up to
      its limit with a filler key, clicks a heart on a song that has none, and expects the status line to contain
      "Not saved: browser storage is full or blocked".
- [x] The same test then passes after the change, and the heart still shows on the page.
- [x] The same test removes the filler, rates the same song again, and expects the library to hold that rating and the
      status line to no longer contain "Not saved".
- [x] `npm --prefix extension run check` passes.
- [x] `npm --prefix extension run e2e` passes.

## Notes

- In the page script, the function that saves after a rating changes calls the library save inside a try block. The
  library save may throw when the browser refuses the write. Keep a flag in the closure. When the write is refused,
  call the menu's status function with the notice text and set the flag. When a later write succeeds and the flag is
  set, call the status function with an empty string and clear the flag. Keep the existing sync trigger on success.
- A save that returns false because the stored text could not be read is not a refusal: show no notice for it.
- The menu object is created later in the same function; the sync code already calls its status function from a
  closure, so the same pattern works here.
- In the end-to-end test, follow the existing tests: the logo button opens the menu, and a song in the queue is
  rated. Fill the storage by running a function in the page that finds the largest length `n` for which
  `localStorage.setItem("filler", "x".repeat(n))` does not throw, using a binary search from 0 up to 2^24, and then
  writes that length. Remove the filler with `localStorage.removeItem("filler")` at the end of the test.
- Run `npm --prefix extension run check` once at the end. The e2e run is done by a separate tester step.
- Before the change, the new e2e test failed on the notice wait (timeout, text missing); after it, e2e 6 of 6 pass, check 132 of 132 pass.
- The e2e test also writes extension/e2e/screenshots/notice.png; the screenshot was not viewed.
