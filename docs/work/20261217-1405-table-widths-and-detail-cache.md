---
status: active
created: 2026-12-17T14:05+07:00
---

# Song table columns can be resized, and titles are not asked for again and again

## Problem

A long song name widens its column without limit, and no column can be resized. Titles, artists and albums are
saved on the device for good, but two kinds of song are asked from YouTube Music on every table open: one that
the app answers with another version (the details are saved under that version's id), and one that cannot load.

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Saved details keep no expiry | The owner wants fewer calls; an expiry would add calls |
| D2 | Details of another version are also saved under the asked id | The row is keyed by the asked id |
| D3 | A song with no answer is not asked again for 24 hours, kept in page memory only; nothing is noted while the browser is offline | A reload retries, so a passing error cannot stick; no new stored data |
| D4 | Every column has a fixed default width; long text is cut with an ellipsis and shown in full on hover | The owner asked for a sensible max width per column |
| D5 | Widths are kept on this device under their own key, like column order, and Reset everything deletes them | Same rule as the other column choices |

## Done when

- [ ] A song answered with another version is asked for once (test).
- [ ] A song that cannot load is not asked for again within 24 hours in the same page (test).
- [ ] A long title no longer widens its column (screenshot).
- [ ] Dragging a column edge resizes it with a resize cursor, and the width survives a reload (e2e).

## Tasks

- [ ] T1 Stop repeated title requests. Files: extension/src/play.ts, extension/src/page.ts, a new
  extension/src/detail-misses.ts, their tests under extension/test/. Check: `npm --prefix extension run check`.
- [ ] T2 Resizable columns with saved widths. Files: extension/src/table-columns.ts, table-rows.ts,
  table-dialog.ts, reset.ts, their tests, extension/e2e/extension.test.ts. Check:
  `npm --prefix extension run check` and `npm --prefix extension run e2e`.

## Result
