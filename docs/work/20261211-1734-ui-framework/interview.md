---
work_item: 20261211-1734-ui-framework
created: 2026-12-11T17:34+07:00
---

# Interview: UI framework for the menu and song table

## Facts

| Fact | State | Source |
|---|---|---|
| The stack record says "Framework: none for now", and that a UI framework would be a new decision replacing it | verified | docs/decisions/20261210-0935-stack.md:15 and :36 |
| The song table redraws by hand: a sort or filter change calls draw, buildHead, markSort, buildFilters and loadMissing in order | verified | extension/src/table-dialog.ts (the functions named in the file) |
| The hand-written DOM of the menu and the table is about 540 lines: menu.ts 207, table-dialog.ts 331 | verified | `wc -l extension/src/*.ts`, 2026-12-11 |
| The current source has no innerHTML, insertAdjacentHTML, eval or `new Function` | verified | grep over extension/src, 2026-12-11 |
| music.youtube.com sends the header `require-trusted-types-for 'script'` | verified | `curl -sI https://music.youtube.com/`, 2026-12-11 16:56 |
| Whether Chrome applies the page's Trusted Types rule to a content script's isolated world | unverified | settle by an e2e test on a local page that sends the same header, checking that the content script builds the menu with no TypeError |
| Whole-package size, gzipped: Preact 5,045 B (MIT); Lit 6,024 B (BSD-3-Clause); Solid 48,371 B, its DOM renderer 16,263 B (MIT) | verified for the packages; a real content-script size is unverified | docs/research/20261211-1656-ui-framework-content-script.md, section 1 |
| The built Preact runtime (`dist/preact.mjs`, 11.3.0, 12,064 bytes) writes innerHTML only in the dangerouslySetInnerHTML path, has no eval or Function, and creates DOM with createElement and createElementNS | verified | `curl -s https://unpkg.com/preact@11.3.0/dist/preact.mjs`, grep, 2026-12-11 |
| Solid, Lit and Svelte write HTML strings through their templates; Svelte's full runtime was not grepped | verified for the files read | docs/research/20261211-1656-ui-framework-content-script.md, section 2 |
| Svelte 5 has no official esbuild plugin; Solid needs a Babel transform | verified | docs/research/20261211-1656-ui-framework-content-script.md, section 3 |
| Reactive state for the table, for example Preact Signals, and its size | unverified | settle by reading the package's page |

## Rounds

### Round 1

Asked in the chat: one question. The others depended on it, so they waited for round 2.

**Q1: Should the menu and the song table move to a UI framework instead of the hand-written DOM they use now?**

- **A:** Move the menu and the song table to a UI framework.
  - Purpose: the state (sort, filter, selection) drives the rows and buttons, so nothing is redrawn by hand.
  - Pros: fewer places to update for each change; the state lives in one place.
  - Cons / risk: a new runtime dependency that replaces the stack decision; about 540 lines to rewrite; the framework's
    size is added to the content script (Preact about 5 KB gzip, Solid at least 16 KB, whole packages).
- **B:** Keep the hand-written DOM and add a small state and render helper in this repository.
  - Purpose: no new dependency, and the stack record stays as it is.
  - Pros: no Trusted Types question for any framework; the code stays in our hands.
  - Cons / risk: the helper becomes a small framework of ours that must be tested and maintained.
- **C:** Leave the code as it is.
  - Purpose: no change now.
  - Pros: no cost; the 143 unit tests and 10 end-to-end tests pass today.
  - Cons / risk: each later change repeats the manual wiring behind the trouble in this work: two tasks had their owned
    paths corrected mid-work, and two end-to-end tests depend on state the earlier test left.

**Recommend: A.** The song table holds more state than any other part of the extension, and this work showed the cost of
wiring it by hand. A framework that keeps that state in signals fits its shape. It gives up the no-dependency rule of the
stack record and carries a Trusted Types risk.

**Answer:** A. "Q1=A". Move the menu and the song table to a UI framework.

### Round 2

Asked in the chat: two questions that depend only on Q1=A. Q3 (the Trusted Types check) depends on which framework is
chosen, so it waits for round 3.

**Q2: Which UI framework should the menu and the song table use: Preact, SolidJS, Lit or Svelte?**

Q1=A chose a framework; this chooses which. Preact is the smallest measured (about 5 KB gzip for the whole package) and its
built runtime writes innerHTML only for dangerouslySetInnerHTML. SolidJS has the strongest reactive model of the four, but
its renderer is 16 KB gzip and it needs a Babel transform, not esbuild's own JSX. Lit needs no compiler but writes HTML
strings. Svelte needs a community esbuild plugin, and its runtime size is unmeasured. Choose one of the four.

- **A:** Preact, with its signals package for the table state.
  - Purpose: the smallest runtime that builds with esbuild's own JSX support.
  - Pros: about 5 KB gzip for the whole package; the built runtime avoids HTML strings; no compiler plugin; MIT licence.
  - Cons / risk: Preact Signals is not checked here (its size and fit are unverified); the community is smaller than Solid's.
- **B:** SolidJS.
  - Purpose: fine-grained reactive state for the table, without a virtual DOM.
  - Pros: the strongest reactive model of the four; MIT licence.
  - Cons / risk: 16 KB gzip for the renderer and 48 KB for the whole package; a Babel transform instead of esbuild's JSX;
    writes HTML strings, which depends on Q3; Solid 2.0 is a new major version.
- **C:** Lit.
  - Purpose: web components with no compile step.
  - Pros: about 6 KB gzip for the whole package; `html` templates need no compiler; BSD-3-Clause licence.
  - Cons / risk: writes HTML strings through its own policy, which depends on Q3; its reactive state would need its own
    design, which was not checked.
- **D:** Svelte.
  - Purpose: compiled components with a small runtime.
  - Pros: compiled output is small; MIT licence.
  - Cons / risk: no official esbuild plugin, and the community plugins' upkeep was not checked; its runtime size is
    unmeasured; writes HTML strings, which depends on Q3.

**Recommend: A.** It is the smallest measured option, it avoids the HTML-string route that Q3 would otherwise have to clear,
and it needs no compiler plugin. It gives up SolidJS's reactive model; Preact Signals may supply the same, which is not
yet verified.

**Q4: Should the menu and the song table move together, or one at a time?**

The song table holds the most state, and the menu is smaller (207 lines). The choice is about the size of each change and
about how long the code stays in two styles. Choose whether to move both in one change, the table first, or the menu first.

- **A:** Both in one change.
  - Purpose: one switch-over, with no mixed codebase.
  - Pros: no time in two UI styles; one review.
  - Cons / risk: the largest change in the project's history, about 540 lines of UI plus tests.
- **B:** The song table first, then the menu.
  - Purpose: start where the state is hardest, and the menu follows the same pattern.
  - Pros: the part that gains most moves first; the risky part is tested earlier.
  - Cons / risk: two UI styles in the codebase until the menu moves.
- **C:** The menu first, then the table.
  - Purpose: start where the change is smallest.
  - Pros: a smaller first change; proves the framework on a simple UI.
  - Cons / risk: the table, which gains most, waits longer.

**Recommend: B.** The table causes most of the trouble, so moving it first proves the framework where it helps most; the
menu is smaller and can follow. It gives up one UI style during the transition.

**Answers:** "Q2=A" (Preact, with Preact Signals for the table state) and "Q4=A" (move both together). The owner then said to go ahead. Recorded as D2 and D3.

**Not asked, now moot:** Q3, whether to check Trusted Types before a framework is chosen. It only matters for frameworks that write
HTML strings (Solid, Lit, Svelte). With Preact, the code writes no HTML strings. The check stays as a risk and as a test
item in the spec, not as a choice.

## Finish

The frontier is empty: Q1 to Q4 are settled or moot.

- **Decisions:** D1 (Q1=A) move the menu and the song table to a UI framework; D2 (Q2=A) the framework is Preact with
  Preact Signals for the table state; D3 (Q4=A) move the menu and the table together, in one change.
- **Plan:** write a spec that replaces the stack record's "Framework: none for now" line with Preact (successor record,
  old record removed in the same commit); add Preact and Preact Signals as the only runtime dependencies; set up the JSX
  build for esbuild; port the menu and the table to Preact components on signals; keep the pure logic (`sortRows`,
  `playChoices`, the library) unchanged; keep the unit tests on jsdom and the end-to-end tests on Playwright; add a guard
  that no code writes HTML strings (no `innerHTML`, no `dangerouslySetInnerHTML`).
- **Out of scope / open items:** the Trusted Types check on a content script's isolated world (unverified; the Preact
  code does not depend on it); Preact Signals' size and fit (unverified; check when adding it); whether jsdom runs Preact
  under node:test without a resolve setting (unverified; check in the first task).
- **Risk and undo:** the change is revertable by commit. The new dependency is removed by reverting the package file and
  the build change. The menu and table rewrite is about 540 lines plus tests; it cannot be undone without reverting the
  whole change.

## Decisions

| # | Question | Chosen | Round |
|---|---|---|---|
| D1 | Should the menu and the song table move to a UI framework? | A: move them to a UI framework. This replaces "Framework: none for now" in the stack record `20261210-0935-stack`, which needs a successor record. | 1 |
| D2 | Which framework? | A: Preact, with Preact Signals for the table state. | 2 |
| D3 | Move the menu and the table together, or one at a time? | A: both together, in one change. | 2 |
