---
id: 20261212-0954-menu-async-render
status: active
created: 2026-12-12T09:54+07:00
kind: chore
---

# Let the menu draw asynchronously, and wait in the tests

## Problem

The menu draws each change at once: after every signal change it calls the framework's render itself. That repeats work the signals already do, and it keeps the signals partly redundant in the menu. Two menu test files read the panel right after a change, so they need to wait one turn first, as the song table tests already do.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The menu draws each of its framework trees once, when it is created. After that the signals redraw them. | Removes the second, synchronous draw, so the signals are the only path. | roadmap row R46, added by the owner (user's words, 2026-12-12) |
| D2 | The menu tests wait one turn after each change before they read the DOM. | The same pattern as the song table tests; no assertion changes. | assistant |
| D3 | The page needs no change. | The page reads only the menu's current-hearts element, its status and its refresh; it reads no panel element after a change. | assistant (read of the page module) |

Withdrawn: keep the synchronous draw (rejected: it repeats the work of the signals and blocks the cleanup).

## Acceptance

- [ ] After creation, the menu's framework trees are redrawn only by the signals; no later call draws them by hand. Proven by reading the menu module and by a search of it for the removed draw.
- [ ] The menu and categories tests wait one turn before they read the DOM after a change, and no assertion is changed. Proven by the test diff.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.
- [ ] The end-to-end tests pass, and the menu screenshot is viewed. Proven by `npm --prefix extension run e2e` and by the screenshot.

## Out of scope

- The page module, the song table and the other modules.
- Any change of behaviour or look.

## Technical shape

- The menu module renders each of its two framework trees once at creation. The signals hold the state, and the views read them while they render, as the song table does.
- The menu tests keep every assertion. Only a wait is added before a read after a change.

## Registration points

- None. No README, install line, instruction file, sync copy, glossary term or skill test changes. The roadmap row takes this item's id when it closes.

## Risks and unverified facts

- The framework redraws asynchronously after a signal change, so a test that reads right after a change must wait. One turn is the wait used by the song table tests; if a test needs more, record why.
- The hidden state of the panel is set through the same signal path. The menu and categories tests and the end-to-end run check it.

## Provenance

- Roadmap row R46 (added 2026-12-12).
- Review finding F2 of work item 20261211-1734-ui-framework, which kept the synchronous draw for the categories test.
