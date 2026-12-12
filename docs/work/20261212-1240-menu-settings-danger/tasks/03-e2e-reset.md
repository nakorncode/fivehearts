---
id: 03
status: open
blocked_by: [02]
owns: [extension/e2e/extension.test.ts]
---

# Check the Danger reset and the restore on the local browser

## Goal

The end-to-end suite proves that Reset everything is disabled while sync is on, deletes this device's ratings
after one confirmation with sync off, and that turning sync on afterwards brings the ratings back.

## Acceptance

- [ ] A new end-to-end test covers, in this order: a rating is set; sync is turned on and the status shows Synced; Danger › shows Reset everything disabled with the hint; the danger view is screenshot to `danger.png`; sync is turned off; Reset everything, with the dialog accepted, removes the ratings from the device; sync is turned on again and the ratings come back.
- [ ] The new test is inserted before the test named "ratings come back from the browser's sync store after the site data is cleared", and it leaves sync off at its end.
- [ ] `npm --prefix extension run e2e` exits 0 with every test passing, read from its output file.
- [ ] The file `extension/e2e/screenshots/danger.png` is written and viewed by the lead.

## Notes

- Read `extension/e2e/extension.test.ts` in full first. It uses a shared page, the helpers `library()`, `NOTICE`, `SHOTS` and `errors`, and it runs its tests in file order. Follow its patterns and names.
- Sync is off before the new test, because only the test named "ratings come back" turns it on, and that test runs after this one.
- Turning sync on: click the checkbox with `page.locator("input.fivehearts-sync").evaluate((box: HTMLInputElement) => box.click())`, then wait for `.fivehearts-sync-status` with text `Synced`. Turning it off: click the same checkbox, then wait until `localStorage.getItem("fivehearts.sync.v1") === "off"`.
- Accept the dialog with `page.once("dialog", (dialog) => dialog.accept())` registered before the click on Reset everything.
- Reset everything's selector is `button.fivehearts-reset`; Danger ›'s is `button.fivehearts-to-danger`; Back's is `button.fivehearts-back`; the logo is `page.getByRole("button", { name: "fivehearts menu" })`.
- After the reset, wait until `localStorage.getItem("fivehearts.library.v1") === null` and assert the rated heart shows the empty heart. Before the reset, read the ratings with `library()` and keep them to compare after the restore.
- Write `danger.png` with `page.screenshot({ path: path.join(SHOTS, "danger.png") })` while the Danger view shows the disabled button and the hint.
- In a `finally` block, turn sync off again if it is on, so that the next test starts with sync off.
- Do not change any other file. Do not run git add or git commit; the lead commits.
- Run the end-to-end suite once in the foreground with a timeout of 600000 ms, sending its output to `e2e-reset.txt` in `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad`. Read the totals from that file, and report the failing test names if any.
- If the browser is missing, report that and stop. Do not download anything.
