---
id: 03
status: done
blocked_by: [02]
owns: [extension/e2e/extension.test.ts]
---

# Browser test for the new labels

## Goal

The browser test follows the new labels and the default sort.

## Approach

Change the role name of the Overall pick to "Overall". Rename the Browse test to say "Play by hearts". Before
the test reads the queue order, set the sort select (class fivehearts-order) to "title", so the order is
deterministic. Keep every other assertion.

## Acceptance

- [x] `npm --prefix extension run e2e` passes, with the same number of tests as before.
- [x] The screenshot of the browse page is saved under extension/e2e/screenshots by that run.

## Notes

The lead looks at the screenshots after this task.
