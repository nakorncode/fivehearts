---
work_item: 20261208-1532-userscript-categories
created: 2026-12-08T17:00:00+07:00
base: master
verdict: pass
---

# Review: Heart categories: overall plus named ones, one song rated in several

## Checked

- Depth: light. One task changes code, and the diff touches no auth, migration or payment code.
- Spec: decisions D1 to D8 and the five acceptance items, read against `userscript/fivehearts.user.js` and `src/store.rs`.
- Standards: AGENTS.md checks, plain JavaScript, R18 storage rules, R19 row and queue rules, the wrong-shape refusal in `load`.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| `node --test` passes with the new tests | ran | 20 of 20 pass in this review (`target/r20-review-test.log`) |
| `node --check` passes | ran | run in this review |
| Browser: new category, 3 hearts, overall unchanged, switch back | ran | Shown by the lead's browser run in the task 01 notes |
| After reload: list, choice and row hearts kept | ran | Shown by the lead's browser run in the task 01 notes |
| cargo fmt, clippy, test still pass | read | `git diff master..HEAD` touches no Rust file; the cargo run is a separate check and was not run here, so the item is left unticked |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Standards and Spec: none blocking. `addCategory` and `categoryNames` match D1, D2 and `src/store.rs` (trim, 1 to 30 code points, overall and in-use compared case-folded, argument not mutated). `load` refuses non-string or empty entries and keeps the earlier refusals. `syncChooser` rebuilds options only on a difference and sets `select.value` as a property, so the observer does not loop. `chooseCategory` clears `state.drawnId`. `draw` selects only `button[data-hearts]`. Every control reads `state.category`, and rows redraw on a `dataset.category` change. The bar control stops click propagation. | none | none |
| F2 | Beyond the spec: the fixed panel (`userscript/fivehearts.user.js` line 311) can cover the right end of the bottom queue row, including that row's hearts, as the task notes say. It sits 80 px above the viewport bottom, so it does not cover the player bar controls. Keydown and mousedown inside the select are not stopped, so YouTube Music hotkeys may react to typing while it is focused (unchecked). | minor | proposal: move the panel or stop key events; needs a layout decision |
| F3 | Beyond the spec: the stale in-memory library can overwrite categories added in another tab on the next save. The same holds for ratings since R18. | minor | proposal |

## Accepted debt

none
