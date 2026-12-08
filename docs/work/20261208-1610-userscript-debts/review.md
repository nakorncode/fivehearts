---
work_item: 20261208-1610-userscript-debts
created: 2026-12-08T17:00:00+07:00
base: be929b8
verdict: pass
---

# Review: Close the userscript debts from R19 to R21

## Checked

- Depth: light. One task changes code, and the diff touches no auth, data handling, migration or payment path.
- Spec: D1 to D5 and all eight acceptance items, checked against the diff from be929b8 to 53f36db.
- Standards: AGENTS.md checks and the owned paths. The diff changes only the two owned files and the work item documents. No GLOSSARY.md term is misused.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| dblclick, pointerdown, mousedown on a row heart do not reach the row | read | `stopEvents(control, [...])` on the row control; the lead ran the browser check on a local page. |
| keydown in the panel does not reach `document` | read | `stopEvents` on the panel lists keydown and keyup. |
| `storage` event reloads library and category | read | `onStorage` on `window` filters on both keys and null, reloads, resets `drawnId`, redraws. |
| Replaced row keeps its place under Playlist order | read | `originalIndex` is a WeakMap of container to Map of song id to index. |
| More group starts hidden; category select and hearts stay visible | read | Group has `display: none`; the toggle flips it; select and hearts are outside the group. |
| 36 userscript tests pass | ran | `node --test userscript/test/fivehearts.test.js`: 36 pass, 0 fail. |
| `node --check` passes | ran | Exit 0. |
| Extension build and 4 tests pass | ran | `node extension/build.js` then `node --test extension/test/extension.test.js`: 4 pass; the copy is byte-identical to the userscript. |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| none | No finding | none | none |

Cargo checks are run separately by the lead and were not run here.

## Accepted debt

none
