---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, extension/fivehearts.js]
---

# Play the shown rows next, in their order

## Goal

On a playlist or search page, a "Queue shown" button in the More group plays the shown rows in their page order, right after the song that plays, without clearing the queue (spec D1, D2, D6).

## Acceptance

- [ ] A "Queue shown" button sits in the More group of the bottom panel (R25), with `stopPropagation` on its click
- [ ] The button reads the shown rows in page order: rows with `style.display` not `none`, with a song id, and not the song that plays
- [ ] With a song playing, the rows are clicked in reverse order, each with its "Action menu" and then the item whose text is exactly "Play next"
- [ ] With nothing playing, the first shown row is clicked with "Add to queue" first, and the rest follow with "Play next" in reverse order
- [ ] The loop never clicks Like or Dislike; it records each label it clicks in a list kept on the page for the check
- [ ] A row whose menu or item is not found is counted as failed and skipped; the loop goes on
- [ ] The button label shows the count added and the count failed when the loop ends
- [ ] `node --test userscript/test/fivehearts.test.js` passes (36 tests)
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] `node extension/build.js` runs after the last edit, and `node --test extension/test/extension.test.js` passes (4 tests)

## Notes

Read first: `userscript/fivehearts.user.js` as it is on master since R25 (`ensureControl` builds the More group; `appendTransfer`, `appendViewSelects` and `appendChooser` take the wrapper). The button goes into the wrapper the same way.

The earlier append loop (commit `ace933e`, dropped in the rebase) is not the model: it used "Add to queue" for every row. Do not reuse it.

Do not touch the R25 code except to add the button and its loop. Write in English, with no emoji in code or files. Send the output of each test run to a file under `C:/Users/NAKORN~1/AppData/Local/Temp/claude/s/542595339757/scratchpad/`, and read the totals from that file. Do not run any browser check; the lead does that. Do not change the frontmatter status or the acceptance ticks; the lead ticks them. Commit nothing. In your reply, say what each check showed.
