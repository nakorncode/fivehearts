---
id: 09
status: done
blocked_by: [08]
owns: [extension/e2e/extension.test.ts, extension/README.md]
---

# End-to-end checks and the README for the new behaviour

## Goal

The end-to-end suite covers the changed behaviour, and the README describes the new modules and the icon count.

## Acceptance

- [x] The e2e test that checked the title link of Sparkle is replaced by one that clicks the title and sees the song play. Test: `e2e/extension.test.ts`.
- [x] The e2e checks for row rating groups load a playlist URL, and one check shows that the home page has none. Test: `e2e/extension.test.ts`.
- [x] A check shows that the Settings checkbox "Ask before clearing a song's hearts" is on by default, and that turning it off clears a heart with no confirm. Test: `e2e/extension.test.ts`.
- [x] `extension/README.md` says fifteen icons in place of six, lists `settings.ts`, and describes the column order and the settings checkbox where it describes the song table and the menu. Read: `extension/README.md`.
- [x] `npm --prefix extension run e2e` passes in full, and the screenshots in `extension/e2e/screenshots` are written by it.

## Notes

- Read `extension/e2e/extension.test.ts` first. Note its fixture page and URL, and which checks load which URL. Rows need a non-home URL, as in task 08.
- The title check: the old check looked for a watch link. Click the title button, then check the `video` player or the queue update as the other play checks do. Use the existing helpers in the file.
- The README: the line that says "six category icons" becomes "fifteen category icons". The module list gets `settings.ts`. Add a short note on the column order and the settings checkbox where the README describes the song table and the menu.
- Run the e2e suite once in the foreground with a 600000 ms timeout, output to a file in the scratchpad, and read the totals from it. It must pass.
- Do not change any other file. Do not change this task's status or ticks.

## Result

Done. The implementer wrote the e2e and README changes. The lead then fixed three things that its run showed.

- `npm --prefix extension run e2e`: 22 of 22 pass, 0 fail. The screenshots in `extension/e2e/screenshots` were written by this run.
- `npm --prefix extension run check`: 435 of 435 pass, exit 0.
- Changed: `extension/e2e/extension.test.ts`, `extension/README.md`.
- The e2e fixture's player bar is now fixed to the bottom, 72px high. Before this, the bar had no height, so a check that the song table stops above the bar measured nothing. The new check reads the table's box against the bar's box.
- The e2e suite loads a playlist URL for its row and queue checks. A new check shows the home page gives its song row no rating group.
- The home-page rule in `page.ts` had also removed the player queue's rating groups. The lead narrowed it to song rows only, as decision D2 says ("row"), with a unit test for the queue. This is a separate commit.
- The Settings checkbox had no room beside its label. The lead added a label rule in `menu.ts`, a separate commit.
