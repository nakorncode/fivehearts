---
id: 10
status: open
blocked_by: [08, 09]
owns: [extension/e2e/extension.test.ts]
---

# Keep the end-to-end tests passing and review the screenshots

## Goal

The end-to-end suite passes on the framework build. The menu and table screenshots are viewed and look as they did before, and
the gzipped size of the content script is recorded.

## Acceptance

- [ ] `npm --prefix extension run e2e` exits 0 with every end-to-end test passing.
- [ ] The menu screenshot and the table screenshot are viewed, and the notes say what each shows.
- [ ] The gzipped size of the built content script is recorded in the notes and compared with the baseline from task 01.
- [ ] `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- Change the end-to-end file only where a selector changed because of the framework. Keep every assertion on behaviour.
- Run the end-to-end file once in the foreground with a 600000 ms timeout, sending its output to a file in the scratchpad, and read the totals from that file.
- Measure the size: run the build, then gzip `dist/content.js` with the same one-line command as task 01, and record the number.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
