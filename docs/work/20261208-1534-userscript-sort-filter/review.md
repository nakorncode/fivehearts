---
work_item: 20261208-1534-userscript-sort-filter
created: 2026-12-08T16:30:00+07:00
base: 05e583c6def821021a25ec3741a8b7da6ab814f5
verdict: pass
---

# Review: Sort and filter the song rows on the page by hearts, title, artist or playlist order

## Checked

- Depth: light. One task changes code; the diff touches no auth, data handling, migration or payment code.
- Spec: D1 to D8 and the five acceptance items, read against `userscript/fivehearts.user.js` and its tests.
- Standards: AGENTS.md checks (node test, cargo checks), plain JavaScript, R18 storage, R19 row and queue rules, R20 category rules, the no-loop rule.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| `node --test` passes with tests for `orderSongs` and `matchesFilter` | ran | `node --test userscript/test/fivehearts.test.js` in this review: 28 tests, 28 pass, 0 fail (`target/r21-review-test.log`) |
| `node --check` passes | ran | Task notes record the run; the test file loads the script in this review |
| Browser: title sort, playlist-order restore, "not rated" filter | ran | Task 01 notes: lead run in Chrome on the playlist page (92 song rows) |
| Browser: hearts high first after a rating click | ran | Task 01 notes: the rated row moved first and storage held 4 |
| cargo fmt, clippy, test still pass | person | Rust code is unchanged; the owner said another check runs cargo, so it was not run here |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Suspected: `originalIndex` is keyed by the row element. If YouTube re-renders a row as a new element, it gets a new index at the end, so "playlist order" would no longer restore the first sequence (`userscript/fivehearts.user.js` applyListView, about line 580). Not seen in the browser run; long scroll was not checked (spec risk). | minor | accepted debt |

Read-through of the points asked: `orderSongs` and `matchesFilter` match D2 and D4 (ties by index, unrated is 0, base sensitivity, `slice` copy). The cursor logic was walked through on [a,b,c] to [c,a,b], [b,c,a], and [a,x,b] to [b,a]: a row moves only when it is not the cursor, the cursor never passes an unprocessed member, a null cursor appends, non-song siblings stay put, and a second pass makes no move. The observer watches `childList` only, so `style.display` changes do not trigger it. Only `ROW_TAG` rows with a song id are moved or hidden. Both selects are inside the control, which stops click propagation; `syncViewSelects` sets values only. `refreshAll` calls `applyListView`, so a rating click re-applies the view.

## Accepted debt

- F1: a long-scroll or re-render check is listed as unverified in the spec risks; fix it in a later item if it shows up.
