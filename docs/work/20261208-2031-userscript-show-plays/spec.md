---
id: 20261208-2031-userscript-show-plays
status: dropped
created: 2026-12-08T20:31+07:00
kind: feature
---

# Show the plays count on song rows in the userscript

## Problem

YouTube Music shows a "N plays" figure on each song row, but the userscript shows nothing about
popularity. The owner rates songs without seeing how far each one has reached.

This work item shows the figure that the page already displays, next to the hearts. It is the first
step of R12 (sort by worldwide popularity of all time, deferred). Sorting by the figure is not part of
this work item.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The label shows the number from each song row's own "N plays" text, as displayed. | The owner chose to test the displayed count instead of the YouTube Data API. | the user's words, 2026-12-08 |
| D2 | The feature reads text already drawn in the row and makes no network request. | It adds no new data source. Whether reading the rendered text is allowed is still open (see Risks). | research record 20261208-1804-view-count-local-access; the user's words, 2026-12-08 |
| D3 | Only song rows get a plays label. Video rows show "views", a different count, and get none. | The 2026-12-08 check found a song row at 3.7B plays and its video page at about 1B views. Mixing the two counts would mislead. | assistant, from the browser check of 2026-12-08 |
| D4 | The label is the displayed number written in full with separators, for example 3,700,000,000. A row without plays text gets no label. | The page rounds to one or two significant digits (2B, 3.7B), so the label shows what the page shows and nothing is guessed. | assistant |
| D5 | The label is display only. No sorting, filtering or storage is added. | Sorting by the figure is the next step of R12 and needs its own decision about the all-time figure. | assistant |
| D6 | Only the English page text is covered. Other languages are out of scope until they are tested. | The 2026-12-08 check ran on the English page, and the wording on other languages is unknown. | assistant |

Withdrawn: the YouTube Data API `viewCount` (dropped by the owner, 2026-12-08); a separate request for
each page or an internal endpoint (it adds requests that the rendered text does not need).

Size: small. One task owns at most three paths, no decision has a source starting with `proposed`, and
no auth, data handling, migration or payment change is involved. Sized for the Haiku implementer.

## Acceptance

- [ ] A parser turns plays text into a whole number, and the userscript tests cover "3.7B plays" as 3700000000, "988M plays" as 988000000, "1.2K plays" as 1200, "1,234 plays" as 1234, "9.8M views" as null and an empty text as null. Check: `node --test userscript/test/fivehearts.test.js` passes.
- [ ] On the search page for "popular songs", each song row with plays text shows its label, and the other rows show none. In the 2026-12-08 check that was 12 labelled rows and 25 unlabelled rows.
- [ ] A label is not duplicated when the list is drawn again. Check: the label count on the page stays the same after scrolling away and back.
- [ ] The feature adds no network call: the added lines contain no `fetch`, `XMLHttpRequest`, `sendBeacon` or `WebSocket`.
- [ ] Hearts, sort, filter, queue and storage behave as before. Check: `node --check userscript/fivehearts.user.js` passes, and the existing userscript tests still pass.
- [ ] The extension copy matches the userscript. Check: `node extension/build.js`, then `node --test extension/test/extension.test.js` passes.

## Out of scope

- Sorting or filtering by plays. This belongs to R12.
- Video rows and their views.
- Pages in other languages.
- Any API key, sign-in or stored token.

## Technical shape

The parser is a pure function exported through the module's existing test seam, the same way the other
pure functions are. The DOM step runs in the existing row-drawing pass: for each song row it reads the
row's text, adds one label, and replaces any label it added before, so a redraw never doubles it. The
label sits where it does not cover the hearts or the title. The task file names the functions.

## Risks and unverified facts

- The YouTube Terms of Service ban automated access, including scraping, by their wording (research
  record 20261208-1804; read from a localized page). Whether reading the rendered text of a row in the
  owner's own browser is allowed is unverified. The owner chose to proceed on 2026-12-08 and accepts this
  risk. YouTube's written answer would settle it.
- Whether "plays" equals a video's total views is unverified, and the 2026-12-08 check does not support
  it. The song row showed 3.7B plays while the watch page of the same video ID showed 1B views, rounded.
  The figure may count across uploads, or it may be another counter. This work item shows the figure as
  displayed and does not claim it is a view total.
- The page rounds counts, so close values cannot be ordered finely. This matters for R12, not here.
- The label depends on the row's text. A change in the page layout or wording breaks it.

## Provenance

- Browser check of 2026-12-08 in this conversation: the search page for "popular songs" showed 37 rows,
  of which 12 song rows had plays text. The Blinding Lights row linked to a video ID whose watch page
  showed 1B views (rounded), while the row showed 3.7B plays.
- Research record 20261208-1955-playlist-routes-for-r12 (route d, the displayed plays).
- Research record 20261208-1951-view-counts-on-pages (what the pages show).
- Research record 20261208-1804-view-count-local-access (the terms, and the API option that was dropped).
