---
id: 02
status: done
blocked_by: [1]
owns: [extension/e2e/extension.test.ts]
---

# Point the end-to-end reset tests at Settings

## Goal

When this task is done, the end-to-end suite reaches the two reset buttons from Settings, with no Danger step, and the
suite passes.

## Acceptance

- [x] The helper that opened Danger is removed. The reset tests and the plays test reach the reset buttons from Settings, using the existing Settings helper.
- [x] The reset test checks, in order, that Settings shows the two reset buttons, that Reset everything gives the wrong-answer notice for a wrong phrase, and that the exact phrase removes the rating.
- [x] The Settings screenshot is taken in the reset test, into the screenshots folder under the name settings.png, after the reset buttons are visible. The old danger.png screenshot is no longer written.
- [x] `grep -rn "to-danger\|openDanger\|Danger zone\|Danger ›" extension/e2e` prints nothing.
- [x] `npm --prefix extension run e2e` passes, with its totals read from the output file, and the screenshot settings.png is looked at.

## Notes

- Read the helper functions and the test list before any edit. The Settings helper waits for the Danger entry button today; change it to wait for the Reset everything button instead, class `fivehearts-reset`.
- The plays test that opened Danger to reset total views should open Settings and click Reset total views there.
- Keep the order of tests that depend on each other.
- Both reset buttons carry the class fivehearts-reset, so a plain `button.fivehearts-reset` locator matches two buttons. Select Reset everything with `button.fivehearts-reset:not(.fivehearts-reset-plays)` and Reset total views with `button.fivehearts-reset-plays`.
- Run the end-to-end suite once, in the foreground, with a 600000 ms timeout, and send its output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad.
- Do not commit. The lead commits.
