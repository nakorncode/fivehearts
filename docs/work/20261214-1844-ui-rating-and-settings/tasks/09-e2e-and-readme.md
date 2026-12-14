---
id: 09
status: open
blocked_by: [08]
owns: [extension/e2e/extension.test.ts, extension/README.md]
---

# End-to-end checks and the README for the new behaviour

## Goal

The end-to-end suite covers the changed behaviour, and the README describes the new modules and the icon count.

## Acceptance

- [ ] The e2e test that checked the title link of Sparkle is replaced by one that clicks the title and sees the song play. Test: `e2e/extension.test.ts`.
- [ ] The e2e checks for row rating groups load a playlist URL, and one check shows that the home page has none. Test: `e2e/extension.test.ts`.
- [ ] A check shows that the Settings checkbox "Ask before clearing a song's hearts" is on by default, and that turning it off clears a heart with no confirm. Test: `e2e/extension.test.ts`.
- [ ] `extension/README.md` says fifteen icons in place of six, lists `settings.ts`, and describes the column order and the settings checkbox where it describes the song table and the menu. Read: `extension/README.md`.
- [ ] `npm --prefix extension run e2e` passes in full, and the screenshots in `extension/e2e/screenshots` are written by it.

## Notes

- Read `extension/e2e/extension.test.ts` first. Note its fixture page and URL, and which checks load which URL. Rows need a non-home URL, as in task 08.
- The title check: the old check looked for a watch link. Click the title button, then check the `video` player or the queue update as the other play checks do. Use the existing helpers in the file.
- The README: the line that says "six category icons" becomes "fifteen category icons". The module list gets `settings.ts`. Add a short note on the column order and the settings checkbox where the README describes the song table and the menu.
- Run the e2e suite once in the foreground with a 600000 ms timeout, output to a file in the scratchpad, and read the totals from it. It must pass.
- Do not change any other file. Do not change this task's status or ticks.

## Result

Not run yet.
