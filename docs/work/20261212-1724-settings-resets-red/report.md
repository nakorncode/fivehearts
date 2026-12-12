---
work_item: 20261212-1724-settings-resets-red
created: 2026-12-12T17:28:11+07:00
---

# Report: Move the two resets into Settings, in red text

## Result

The Danger entry and its page are gone. The two reset buttons now sit in Settings, under Import ratings, in red text.
Reset total views deletes the play counts. Reset everything deletes the ratings, categories, song details and loved
dates on this device. Both still ask you to type a phrase first, as before. Nothing else in the menu changed.

Not done yet: the look of the rest of the menu and the song table is unchanged. That is the next work item.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open music.youtube.com, click the round logo button, then Settings.
4. You should see Back, Export ratings, Import ratings, and then two red lines: Reset total views and Reset everything.
5. Click Reset everything and type something other than the phrase. You should see a notice that nothing was deleted.

## Checked

- Settings lists Back, Export ratings, Import ratings, Reset total views, Reset everything and the status line, in that
  order: ran, in the menu unit tests and the end-to-end suite.
- Both reset buttons show as red text, and no filled style remains: ran, a unit test reads the style text. The Settings
  screenshot was looked at, and it shows both in red.
- No Danger entry, view or note remains: ran, the grep over the source, tests and end-to-end files prints nothing.
- Reset total views and Reset everything keep their prompts, typed phrases and notices: ran, in the reset unit tests and
  the end-to-end reset tests.
- `npm --prefix extension run check` passes: ran, 228 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes, and the Settings screenshot is looked at: ran, 12 passing, 0 failing.

## Unsure choices

- The Danger note was removed, because its view is gone. Each reset's prompt still says what it deletes. If you want
  the note back under the buttons, that is a small change.

## Undo

The work is on branch `loom/20261212-1724-settings-resets-red`. To take it back, revert these commits from newest to
oldest: `bb8c414` (end-to-end), `eed2bf9` (menu) and `4f895f0` (specification).

## Needs you

- person: check the Settings view on the live YouTube Music site by hand. The run checked the local fixture page only.
- No command is needed to push. Nothing has been pushed.

## Lessons

- The earlier decision to put the resets under Danger was reversed here. The reversal is recorded in the spec, so a
  later reader can see why the menu looks as it does.
