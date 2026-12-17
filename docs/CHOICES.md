# Choices

Choices made for you that wait for a check. Run `loom-confirm` to answer them. An answered choice leaves
this file.

Highest id used: C19

## C1 - CI and publishing run on GitHub Actions, and publishing needs a tag or a manual start

- Work: 20261210-0945-extension-typescript (decision D8)
- Date: 2026-12-10
- Chosen: CI and publishing use GitHub Actions. Publishing runs only on a version tag or by hand, and does nothing without the owner's credentials.
- Instead of: not recorded in the spec
- Why unsure: The owner pushes to nowhere yet; GitHub is the assumed host. (proposed by assistant)

## C2 - The release column shows the year only

- Work: 20261210-1050-column-sources (decision D2)
- Date: 2026-12-10
- Chosen: The release column shows the year only.
- Instead of: a full release date from an outside source
- Why unsure: No outside source was confirmed to give a full date without caveats, and showing outside data would change the vision. The owner asked for the study, so this may be reopened. (proposed by assistant)

## C3 - Removing a category also removes its ratings

- Work: 20261210-1150-categories-presets (decision D1)
- Date: 2026-12-10
- Chosen: Removing a category also removes its ratings, after a question that says how many. `overall` cannot be removed.
- Instead of: keeping the ratings of a removed category
- Why unsure: Hidden ratings would come back unexpectedly under the same name. (proposed by assistant)

## C4 - Sync keeps what is missing, records removals, and this device wins a conflict

- Work: 20261210-1210-browser-sync (decision D2)
- Date: 2026-12-10
- Chosen: A removal is recorded in the synced copy; something merely missing there is kept. When both sides changed the same rating, this device wins.
- Instead of: not recorded in the spec
- Why unsure: A copy may be new, reset or overwritten, and no timestamps exist. A removed rating can come back, which is safer than losing one. (proposed by assistant)

## C5 - The Last.fm link ships with an unverified address pattern

- Work: 20261210-1245-similar-links (decision D2)
- Date: 2026-12-10
- Chosen: The Last.fm link ships although its pattern was not verified.
- Instead of: not recorded in the spec
- Why unsure: It is the only one of the three that lists similar songs. (proposed by assistant)

## C6 - The keep-playing dialog markup is taken from another project, unverified

- Work: 20261210-1305-keep-playing (decision D3)
- Date: 2026-12-10
- Chosen: The markup comes from another project's script and is not verified on the live site.
- Instead of: not recorded in the spec
- Why unsure: The dialog appears only after a long idle time. (proposed by assistant)

## C7 - Export, import and sync carry loved dates

- Work: 20261211-1030-loved-date (decision D3)
- Date: 2026-12-11
- Chosen: Export, import and sync carry the dates. Sync then holds roughly half as many songs, still over a thousand.
- Instead of: not recorded in the spec
- Why unsure: A date lost on another device would break the sort there. (proposed by assistant)

## C8 - The table filters by category and a hearts range, without Between and Exactly tabs

- Work: 20261211-1554-song-datatable (decision D4)
- Date: 2026-12-11
- Chosen: The table filters by category, Lowest hearts and Highest hearts (1 to 5). The Between and Exactly tabs go: an exact match is the same value for both.
- Instead of: keeping the Between and Exactly tabs
- Why unsure: It keeps the same filter in fewer controls. The owner did not choose between this and keeping the tabs. (proposed by assistant)

## C9 - The Recently loved sort goes, and loved dates stay stored

- Work: 20261211-1554-song-datatable (decision D9)
- Date: 2026-12-11
- Chosen: The Recently loved sort and the sort list of the form go with it. Loved dates stay stored, and play no longer uses them.
- Instead of: keeping the Recently loved sort
- Why unsure: The form was the only caller. (proposed by assistant)

## C10 - A play counts each time the playing song changes to a different song

- Work: 20261212-1300-play-history (decision D1)
- Date: 2026-12-12
- Chosen: A play is counted each time the playing song changes to a different song. The page reads the player's song every second. Playing the same song again does not count, and a song skipped at once still counts.
- Instead of: not recorded in the spec
- Why unsure: The owner asked for how many times a song was played; the rule for skips and repeats is not settled. (proposed: the owner has not said how skips and repeats count)

## C11 - Reset total views lives in the Settings view

- Work: 20261212-1300-play-history (decision D6)
- Date: 2026-12-12
- Chosen: "Reset total views" is an action in the Settings view. It asks once with the browser's confirm dialog, deletes only the play counts, and leaves ratings and songs.
- Instead of: the Danger view
- Why unsure: Settings already holds the data actions; the Danger view's one action stays Reset everything (menu item D2). (proposed: the owner may prefer the Danger view)

## C12 - With All, a song counts when any category is within the range

- Work: 20261212-1805-table-all-category (decision D3)
- Date: 2026-12-12
- Chosen: With All, a song counts when at least one category holds hearts within the lowest and highest range.
- Instead of: not recorded in the spec
- Why unsure: The range is per category, so All is the union of the categories. (assistant, proposed: the owner has not confirmed this reading)

## C13 - With All, loved dates and play order use the Overall category

- Work: 20261212-1805-table-all-category (decision D4)
- Date: 2026-12-12
- Chosen: With All, the loved dates and the play order of the table use the Overall category.
- Instead of: not recorded in the spec
- Why unsure: One song has a loved date per category, so All has no single date. (assistant, proposed)

## C14 - The category columns keep showing their filled hearts

- Work: 20261212-1805-table-all-category (decision D5)
- Date: 2026-12-12
- Chosen: The category columns keep showing their filled hearts, as they do now.
- Instead of: not recorded in the spec
- Why unsure: The owner's words "shows the heart count completely" can mean the count already shown. (assistant, proposed: the owner should confirm this part)

## C15 - A rating does not remove the row until the filter changes

- Work: 20261212-1809-table-row-hearts (decision D2)
- Date: 2026-12-12
- Chosen: A rating does not remove the row from the table. The row stays until the filter changes or the table is opened again, even if the rating takes the song out of the filter.
- Instead of: not recorded in the spec
- Why unsure: A row that vanished under the pointer would be confusing. (assistant, proposed)

## C16 - Hearts show as five buttons, filled for the count and outlined for the rest

- Work: 20261212-1809-table-row-hearts (decision D4)
- Date: 2026-12-12
- Chosen: The hearts show as five buttons: filled hearts for the count and outlined hearts for the rest. A zero shows five outlined hearts.
- Instead of: not recorded in the spec
- Why unsure: Five outlined hearts are the only visible targets. (assistant, proposed: this changes the look that P49 kept, so the owner must confirm it)

## C17 - The home page gets no row controls, other pages keep them

- Work: 20261214-1844-ui-rating-and-settings (decision D2)
- Date: 2026-12-14
- Chosen: The row controls are not added on the home page, whose path is `/`. Other pages keep them.
- Instead of: removing the row controls on every page
- Why unsure: The owner said the home list has many songs and the buttons can go there. Read as the home page only. (proposed by assistant; the owner may have meant every page)

## C18 - A title click in the song table plays only that song

- Work: 20261214-1844-ui-rating-and-settings (decision D6)
- Date: 2026-12-14
- Chosen: The title click plays only that song, not the rest of the table.
- Instead of: not recorded in the spec
- Why unsure: The smallest meaning of "click to play". The Play buttons already queue lists. (proposed by assistant)

## C19 - A song with no answer rests for 24 hours, in page memory only

- Work: 20261217-1405-table-widths-and-detail-cache (decision D3)
- Date: 2026-12-17
- Chosen: A song that YouTube Music gives no title for is not asked again for 24 hours in the same page. A reload asks again, and nothing is noted while offline.
- Instead of: saving the misses on the device, so they also rest after a reload
- Why unsure: The owner asked for a cache lifetime without naming one, and a saved miss could keep a title blank after a passing error. (proposed by assistant)
