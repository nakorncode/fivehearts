---
work_item: 20261211-1537-storage-refused
created: 2026-12-11T16:20+07:00
---

# Report: Tell the owner when a rating cannot be saved

## Result

When the browser refuses to save a rating, for example because its storage is full, the menu now says:
"Not saved: browser storage is full or blocked. Export a backup to keep a copy." The heart still shows on the
page, but the change lasts only until the page reloads. When a later save works, the message goes away.

Not done yet: a refused change is not retried or queued, so the owner must free space or export a backup
themselves. A refused write of the song names or of the category choice still fails silently. Both are left
out on purpose (see the spec).

## Try it

1. In the repository, run `npm --prefix extension run e2e`.
2. Look for the test "a save the browser refuses shows a notice and keeps the heart; a later save clears the notice". It should pass.
3. Open `extension/e2e/screenshots/notice.png`. The message "Not saved: browser storage is full or blocked" sits under the menu, and the heart still shows.

## Checked

- End-to-end test: a refused save shows the notice and keeps the heart. ran: the test fails before the change and passes after it; the full end-to-end run gave 6 of 6 pass. The screenshot was viewed.
- A later successful save clears the notice. ran: the same test removes the filler, rates again, and checks the rating is kept and the notice is gone.
- A save that succeeds shows no notice. ran: the other end-to-end tests pass unchanged.
- `npm --prefix extension run check` passes. ran: 132 of 132 pass, exit 0.
- `npm --prefix extension run e2e` passes. ran: 6 of 6 pass.

## Unsure choices

None. Decisions D1 to D4 are the assistant's, and D5 (details and the category choice stay silent) is a noted choice that binds nothing else.

## Undo

Revert the change commit: `git revert 741ce9b` on master. The spec commit `f2834ff` and this closing commit can stay, or be reverted with it.

## Needs you

None. The work is committed on master and nothing is pushed, because the repository has no remote.

## Lessons

- The first version of the e2e test wrote an acceptance line that did not match what the test did ("a song that has none" versus the same song). Read the test against the acceptance line before ticking it.
