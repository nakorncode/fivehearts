---
id: 05
status: open
blocked_by: [04]
owns: [extension/e2e/extension.test.ts]
---

# Check the play counts, the table columns and the reset in the local browser

## Goal

The end-to-end suite proves that a song change is counted, that the table shows the counts, and that Settings
› Reset total views removes them, with sync left off.

## Acceptance

- [ ] One new test, placed after the existing Danger reset test and before "ratings come back from the browser's sync store after the site data is cleared", covers in order: the player's song is set to song A and the test waits 1.2 s; it is set to song B, waits 1.2 s; it is set to song A and waits 1.2 s. The stored counts then have A with total 1 and B with total 1, and each has a `last` that is a number above 0.
- [ ] The test opens Show songs, and the table shows "Plays here" and "Last played here" headers, and the cell of song B shows 1 in its Plays column. The screenshot is written to `plays.png` in `SHOTS`.
- [ ] Settings › Reset total views is clicked with the dialog accepted; afterwards `localStorage.getItem("fivehearts.plays.v1") === null`, and the ratings are unchanged.
- [ ] The test leaves sync off and the player's song as the fixture had it, and it closes the table and the menu.
- [ ] `npm --prefix extension run e2e` exits 0 with every test passing, read from its output file. Output is sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\e2e-plays.txt`.

## Notes

- Read `extension/e2e/extension.test.ts` in full first. It uses a shared page, the helpers `library()`, `NOTICE`, `SHOTS` and `errors`, and it runs its tests in file order. Follow its patterns and names.
- The fixture has `<div id="movie_player">` and sets `getVideoData` to return `{ video_id: id }` for a helper; find that helper (near line 33) and set the song through it. Wait at least 1.2 s after each change, because the page samples once a second.
- Read the stored counts with `localStorage.getItem("fivehearts.plays.v1")` and parse them in the test.
- Accept the dialog with `page.once("dialog", (dialog) => dialog.accept())` before each click that opens a confirmation.
- Use the menu selectors that the Danger test uses: the logo `page.getByRole("button", { name: "fivehearts menu" })`, Settings ›'s button `fivehearts-to-settings`, and Back's `fivehearts-back`. The new button is `button.fivehearts-reset-plays`.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the end-to-end suite once in the foreground with a timeout of 600000 ms, only after the new test passes alone. The lead runs the full suite.
