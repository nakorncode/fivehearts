---
work_item: 20261208-1141-ui-toolkit
created: 2026-12-08T12:05:00+07:00
---

# Report: the interface toolkit is chosen

## Result

The app will use Slint. A 1,000 row table with Thai and Japanese titles used 48.6 MB with Slint, 110.5 MB with egui and 127.8 MB with iced. No part of the real app exists yet.

## Try it

1. Run `cargo build --release` inside `spikes/ui-toolkit/slint`.
2. Run `spikes\ui-toolkit\slint\target\release\ui-slint.exe`; a table of 1,000 rows opens.

## Checked

- Three prototypes build in release mode and show 1,000 rows: ran, `cargo build --release` in each folder.
- A script reports private memory and writes one screenshot for each prototype: ran, `pwsh spikes/ui-toolkit/measure.ps1`.
- A research record states text rendering, memory and licence: read, the research record.
- A decision record names the chosen toolkit: read, the decision record.

## Unsure choices

- Slint as the toolkit. If it is wrong, the interface is rewritten. It brings licence terms (GPL-3.0, or royalty-free with credit) and probably a hand-built table for clickable hearts.

## Undo

Revert the commits listed in `questions.md`, newest first.

## Needs you

- Look at `spikes/ui-toolkit/shots/slint.png` and say whether the Thai text reads correctly, especially the first artist name.
- `git push` when a remote exists; none is configured.

## Lessons

The task wrote the row number as `<i>` and the prototypes printed it literally. Screen captures need a DPI aware process.
