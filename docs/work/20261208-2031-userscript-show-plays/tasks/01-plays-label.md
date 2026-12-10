---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js, extension/fivehearts.js]
---

# Parse the plays text and label each song row

## Goal

Each song row whose text contains "plays" shows one label with its parsed number, written in full with
separators. Rows without plays text, and video rows, show no label. Hearts, sort, filter, queue and
storage behave as before.

## Acceptance

- [ ] The new parser tests exist and pass: "3.7B plays" gives 3700000000, "988M plays" gives 988000000, "1.2K plays" gives 1200, "1,234 plays" gives 1234, "9.8M views" gives null, and an empty string gives null. Check: `node --test userscript/test/fivehearts.test.js`.
- [ ] The parser is the exported pure function `playsFromText(text)`, added to the module's existing export list.
- [ ] A song row with plays text gets exactly one label, and a redraw of the list does not add a second one.
- [ ] The userscript parses. Check: `node --check userscript/fivehearts.user.js`.
- [ ] The extension copy matches. Check: `node extension/build.js`, then `node --test extension/test/extension.test.js` passes.
- [ ] The added lines contain no `fetch`, `XMLHttpRequest`, `sendBeacon` or `WebSocket`.

## Notes

- Write the parser tests first and see them fail, then implement. The example output of the label is
  `3,700,000,000` for a row that shows "3.7B plays" (format with `toLocaleString("en-US")` or an
  equivalent that does not depend on the browser locale).
- Parsing rule: an optional decimal number with commas allowed, then an optional K, M or B suffix
  (case-insensitive), then "plays". A text with "views" and no "plays" gives null.
- Find the existing row-drawing pass in the userscript. The rows are matched by the row tag constant
  and the title is read from the title column. Hook the label into that pass; remove the label this step
  added before it adds a new one, so a redraw never duplicates it.
- Read only the text already in the row. Do not add any request.
- Run one test file at a time and keep each output in a file. Check the totals in that file.
- Leave commits to the owner's workflow.
