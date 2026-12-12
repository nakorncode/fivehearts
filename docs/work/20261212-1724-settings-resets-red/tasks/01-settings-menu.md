---
id: 01
status: done
blocked_by: []
owns: [extension/src/menu.ts, extension/src/menu-panel.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts]
---

# Put the two resets in Settings, in red text, and remove the Danger view

## Goal

When this task is done, the Settings view lists Back, Export ratings, Import ratings, Reset total views, Reset everything
and the status line, in that order. The two reset buttons show as red text. No Danger entry, view or note remains in the
menu, its controller or its unit tests.

## Acceptance

- [x] The Settings view lists, in order: Back, Export ratings, Import ratings, Reset total views, Reset everything, and the status line. The unit test for the Settings order checks it.
- [x] Both reset buttons carry the class of the reset control and the red-text style, and neither has a filled-button style. A unit test reads each button's class and the style text.
- [x] The view type has only main and settings. The controller has no Danger view and no way to open one.
- [x] The Danger note is gone. The reset prompts, typed phrases and notices are unchanged.
- [x] `grep -rn "to-danger\|Danger zone\|Danger ›\|openDanger" extension/src extension/test` prints nothing. Checked by the grep output in the report. The end-to-end file is task 02's.
- [x] `node --test test/menu.test.ts` and `node --test test/menu-panel.test.ts` each pass alone, with their output sent to a file. The totals are read from those files.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.

## Notes

- Read the menu panel and the menu controller first. The Danger view is a function in the panel, and the Danger entry is a button in the Settings function. The reset buttons are in the Danger function today; move them into the Settings function, after the Import ratings button, and delete the Danger entry, the Danger function and the note.
- The menu controller: remove the Danger value from the view type and any branch that handles it. Keep the view switching for main and settings.
- Red text: add a style rule for the reset buttons in the menu's style text, with a colour that reads on the dark menu background, for example `#ff6b6b`. Remove any filled-background rule that the reset buttons had. Put the rule on the reset button class, not on a new wrapper.
- Keep the status line in Settings. It shows the messages of exports, imports and resets.
- Keep Preact calls with `h()` and no HTML strings; a test in the check enforces that.
- Use the existing style of each file.
- Run the two menu test files one at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Do not commit. The lead commits.
