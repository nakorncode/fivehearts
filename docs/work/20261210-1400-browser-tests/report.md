---
work_item: 20261210-1400-browser-tests
created: 2026-12-10T14:20:00+07:00
---

# Report: browser tests and named heart buttons

## Result

`npm --prefix extension run e2e` loads the built extension in Chromium and checks the table, a rating
and a sync round trip. Heart buttons in rows now carry the song's title. AGENTS.md says when to run
the tests and how to look around with agent-browser.

## Try it

1. Run `npm --prefix extension run e2e` and open `extension/e2e/screenshots`.

## Checked

- `check` and `e2e`: ran.
- The review found Chromium contacting a Google autofill service during the tests; they now block all
  outside connections.
- The live site: not run.

## Unsure choices

None.

## Undo

Revert the commits of this work item.

## Needs you

None.

## Lessons

Blocking page requests is not enough to keep a test browser offline.
