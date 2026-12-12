---
id: 03
status: open
blocked_by: [2]
owns: [extension/e2e/extension.test.ts]
---

# Drop the sync steps from the end-to-end tests; test the leftover clean-up

## Goal

When this task is done, the end-to-end suite runs against a menu without sync. It covers the new Settings order,
Danger with no sync gate, Reset everything removing the device data, the clean-up of the leftover keys on load, and
export and import.

## Acceptance

- [ ] The helper that opens Settings waits for an element that exists in Settings without the sync checkbox: the Danger entry button, with the class `fivehearts-to-danger`.
- [ ] No comment in the end-to-end file names the sync checkbox or the sync state, except where a comment says the sync was removed.
- [ ] The test named "Danger reset removes this device's ratings, and turning sync on afterwards brings them back" is replaced by a test named "Reset everything removes this device's ratings". It rates a song, opens Danger, types the exact phrase, checks the rating is gone, and checks that Reset everything is enabled and no hint shows.
- [ ] The test named "ratings come back from the browser's sync store after the site data is cleared" is removed.
- [ ] A new test named "leftover sync keys are removed on load and the ratings stay" sets the sync flag key and the sync base key in the page's local storage, reloads the page, and checks that both keys are gone and the rating is still shown.
- [ ] The wrong-answer Danger test and the Reset total views test remain. Their sync lines are removed, including the block that restored the sync checkbox at the end of a test.
- [ ] The export and import end-to-end tests remain and pass.
- [ ] `npm --prefix extension run e2e` passes, and its totals are read from the output file.
- [ ] The screenshots folder is looked at, and the lead describes in the report what the menu screenshots show.

## Notes

- Read the helper functions and the test list of the end-to-end file before any edit. Some tests may rely on state a
  test before them left in the page. Keep the order of tests that depend on each other, and check that a removed test
  was not the one that set up a later test.
- The end-to-end run uses the built extension and the fixture page. The build runs first, so run the check's build
  path or the e2e script, whichever the script names.
- Run the end-to-end suite once in the foreground with a 600000 ms timeout, and send its output to a file.
- Do not commit. The lead commits.
