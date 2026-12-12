---
work_item: 20261212-1425-typed-phrase-wording
created: 2026-12-12T14:28+07:00
---

# Report: Name the typed phrase in the prompts and in the notice, and match it exactly

## Result

The two reset prompts now start with the exact phrase in quotes: `Type "delete everything" exactly to confirm.` for Reset everything, and `Type "delete views" exactly to confirm.` for Reset total views. A wrong answer, or Cancel, deletes nothing. The status line then names the exact phrase to type, in lowercase, with no extra words or spaces. Matching is now exact, so a space at either end, or a capital letter, is refused.

Not done yet: the browser shows the prompt as plain text, so the phrase cannot be bold. The quotes and the first line give the emphasis. An inline confirm field would show it in bold, but it is a larger change. The new text was checked only on the local test page.

## Try it

1. Run `npm --prefix extension run build`, then load `extension/dist` as an unpacked extension in Chrome and open YouTube Music.
2. Open the fivehearts menu, then Settings ›, then Danger ›. With sync off, click Reset everything.
3. The prompt should start with `Type "delete everything" exactly to confirm.`, then a blank line.
4. Type `Delete everything` and press OK. Nothing is deleted, and the status line says `Nothing was deleted. Type "delete everything" exactly, in lowercase with no extra words or spaces, to confirm.`
5. Optional: type `delete everything` exactly to delete this device's ratings, songs and loved dates. The synced copy stays.

## Checked

- Both prompts read as D1, with the phrase in quotes first: read. The strings in `extension/src/page.ts` match D1 character for character.
- The two notices read as D2, one per reset: ran. The end-to-end Danger test checks the everything notice, and the e2e suite passed 12 of 12.
- `typedMatches` is exact as D3: ran. The unit tests in `extension/test/reset.test.ts` passed in the check run, 244 of 244.
- check and e2e pass: ran. The totals were read from the output files: check 244 of 244 with no `error TS`, and e2e 12 of 12.
- Reviewer pass on the deletion guard: read. The review verdict is pass, with no findings.

## Unsure choices

None by the proposed rule. For information: D3 removes the trim of surrounding spaces. The owner did not name it, and the assistant chose it to stop variants of the phrase. To accept surrounding spaces again, change one line in `typedMatches` and one unit test.

## Undo

On `master`, revert the work item's commits, which restores the earlier prompts and the trim:

```powershell
git revert --no-edit 40dc5c5..HEAD
```

## Needs you

- Check the real prompt and the status text on YouTube Music, in your own browser. The tests ran on the local test page, and they cannot see the browser's own prompt box.
- Nothing was pushed, and no pull request was opened.

## Lessons

- A change that makes a deletion guard stricter was recorded as an assistant choice. For a guard like this, mark it as `proposed` so the owner confirms it.
- The review table labelled items as read where a test run existed. Name the run that backs each item.
