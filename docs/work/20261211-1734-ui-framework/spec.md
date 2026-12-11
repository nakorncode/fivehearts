---
id: 20261211-1734-ui-framework
status: active
created: 2026-12-11T17:45+07:00
kind: chore
---

# Move the menu and the song table to Preact

## Problem

The menu and the song table are built by hand with plain DOM code. A change to the table updates several parts in a fixed
order, and a missed part shows up as a quiet bug. The last table change needed its file ownership corrected twice. The
owner decided to move both parts to a UI framework, and to move them in one change.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The menu and the song table move to a UI framework. | The table holds the most state in the extension, and wiring it by hand caused the trouble above. | the interview of this work item, round 1, answer Q1=A (owner, 2026-12-11) |
| D2 | The framework is Preact 11.3.0, with Preact Signals 2.12.0 for the table's state. | Smallest measured runtime (about 5 KB gzip for the whole package); its built runtime writes innerHTML only for dangerouslySetInnerHTML and has no eval; MIT licence; no compiler plugin. | the interview, round 2, answer Q2=A (owner, 2026-12-11); the research record dated 2026-12-11 |
| D3 | The menu and the song table move in one change. | The owner chose one switch-over, with no period of two UI styles. | the interview, round 2, answer Q4=A (owner, 2026-12-11) |
| D4 | Components are written as calls to the framework's element function, in plain TypeScript files, not as JSX. | The test script runs TypeScript files directly and cannot read JSX; JSX would need a loader and a build change. | assistant |
| D5 | Class names, ids and element structure stay as the end-to-end tests select them. | The tests pin the selectors; changing the markup would change the tests in the same change. | assistant |
| D6 | The functions that the page and the tests call keep their signatures. | Only the internals change, so the page's wiring changes little. | assistant |
| D7 | The two framework packages go under the runtime dependencies of the extension. | They ship in the bundle. This replaces the stack decision's note about runtime dependencies. | assistant |
| D8 | A guard test fails when source code writes HTML strings into the page. | The page sends a Trusted Types header. The framework's element path avoids HTML strings, and the guard keeps the code that way. | assistant |
| D9 | The stack decision is replaced by a successor record that restates what still binds, and the old record is deleted in the same commit. | The stack decision says a framework would replace it, and the instruction file links to the old record. | assistant |
| D10 | The pure logic stays as it is: row sorting, selection, playing and the library. | It is tested already and does not touch the page. | assistant |

Withdrawn: keep hand-written DOM with a helper of our own (Q1=B); move the menu before the table, or the table before the
menu (Q4=B and Q4=C); JSX syntax (see D4).

## Acceptance

- [ ] The check passes: the project's check command exits 0, with every unit test passing.
- [ ] The end-to-end tests pass, and the menu and table screenshots are viewed.
- [ ] The menu shows Show songs, the category list, create, export, import, the sync checkbox and the rating chip, as before. Proven by the end-to-end tests and the menu screenshot.
- [ ] The song table sorts by a header click, filters by category and hearts, and plays selected, all matching and shuffled, as before. Proven by the unit tests and the end-to-end tests.
- [ ] No source file writes HTML strings into the page. Proven by the guard test.
- [ ] The two framework packages are runtime dependencies at the versions in D2. Proven by reading the package file.
- [ ] The successor stack record exists, the old record is deleted, and the instruction file links the successor. Proven by listing the decision records and reading the link.
- [ ] The content script's gzipped size before and after is recorded in the report. It is not a pass or fail gate.

## Out of scope

- Any change of behaviour or look. This is a change of framework, not a redesign.
- Storage, sync, play and the library, beyond what the moved UI calls.
- Trusted Types on isolated-world content scripts beyond the guard test. It is unverified and stays a risk.
- DOM code outside the menu and the song table keeps its current form.

## Technical shape

- Each part has a state module of framework signals. The table's signals hold the filter, the sort, the page, the
  selection and the rows. The menu's signals hold the open state, the status line and the category list.
- The row rules stay in the existing song table module, and the state module calls them.
- Each view is a function that takes props and returns framework elements. The controllers keep the public functions of
  each module and mount the views into the containers they create today.
- Unit tests stay on the test runner with the jsdom environment. A test helper flushes pending renders before it asserts.
- Tasks run in the order of the task list, one at a time. Each task ends with the check.

## Registration points

- The instruction file's link to the stack decision: touched by the stack record task.
- The old stack decision record: deleted by the stack record task.
- GLOSSARY.md: the term "song table" is already added; not touched again.
- The extension's package file and lock file: touched by the dependency task.
- README and the store listing: not touched. They name no framework and no dependency.

## Risks and unverified facts

- The Trusted Types rule on isolated-world content scripts is unverified. The guard keeps the code free of HTML strings, so the question matters less, but the risk remains.
- Preact Signals' size and fit with the table are unverified. The dependency task records the bundle size before and after.
- Running the framework under the test runner with the jsdom environment is unverified. The first table task checks it before the rest depends on it.
- The bundle grows by the framework's size. The measured size is recorded, not gated.

## Provenance

- The interview of this work item: rounds 1 and 2, answers Q1=A, Q2=A and Q4=A, from the owner on 2026-12-11.
- The research record on UI frameworks for a content script, dated 2026-12-11 at 16:56.
- The stack decision of 2026-12-10, replaced by D9.
- The closed work item on the sortable song table, dated 2026-12-11, whose report describes the table this change moves.
