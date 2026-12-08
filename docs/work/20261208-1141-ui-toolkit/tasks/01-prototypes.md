---
id: 01
status: done
blocked_by: []
owns: [spikes/ui-toolkit]
---

# Three table prototypes and a measuring script

## Goal

`spikes/ui-toolkit/egui`, `.../slint` and `.../iced` are independent cargo packages that each show the same table, and `spikes/ui-toolkit/measure.ps1` measures and screenshots them.

## Acceptance

- [x] `cargo build --release` succeeds in all three folders
- [x] `pwsh spikes/ui-toolkit/measure.ps1` prints name, private memory MB and exe size MB for each, and writes `spikes/ui-toolkit/shots/<name>.png` showing the table

## Notes

- Each package is named `ui-<name>` (`ui-egui`, `ui-slint`, `ui-iced`), has an empty `[workspace]` table, and uses the latest stable toolkit version (`cargo add`). Check the real API in the downloaded crate sources instead of guessing.
- Window title `fivehearts-ui-<name>`, inner size 900 x 600.
- Table columns: `#`, `Title`, `Artist`, `Hearts`, `Views`. 1,000 rows. Only visible rows should be laid out where the toolkit supports it (egui: `egui_extras::TableBuilder` with `body.rows`; Slint: `StandardTableView` or `ListView`).
- Row `i` takes sample `i % 6`: ("ที่นี่ที่เดิม น้ำตาผู้หญิง", "ปั๊มป์ ฟ้าใส"), ("อยู่ต่อเลยได้ไหม", "สิงโต นำโชค"), ("ฝั่งฝัน ปิ๊งรัก", "บอดี้สแลม"), ("夜に駆ける", "YOASOBI"), ("アイドル", "YOASOBI"), ("Bohemian Rhapsody", "Queen"). Title is followed by ` (<i>)`. Hearts is `♥` repeated `1 + i % 5` times. Views is `i * 12345`.
- Thai and Japanese must have a font: egui loads `C:\Windows\Fonts\LeelawUI.ttf` and `C:\Windows\Fonts\YuGothM.ttc` as fallback fonts. Slint and iced should use system fallback; load the same files only if text shows as boxes. iced text must use advanced shaping.
- `measure.ps1` (PowerShell 7): for each prototype, start `target/release/ui-<name>.exe`, wait 12 s, read `WorkingSetPrivate` from `Win32_PerfRawData_PerfProc_Process` for that process id, capture only that window with the Win32 `PrintWindow` function (flag 2) via `Add-Type` and `System.Drawing`, save the PNG, then stop that process id only. Print exe size.
- `target/` is already ignored by git. Commit `Cargo.lock` and the screenshots.
- No tests and no repository check command exist; the check is the two acceptance items.
- Run: `cargo build --release` passed in egui, slint (1.19.1) and iced (0.14.0); `pwsh measure.ps1` exited 0. Private MB / exe MB: egui 110.5 / 13.97, slint 48.9 / 13.6, iced 127.7 / 10.3. Thai and Japanese render in all three; Lead then fixed the row number in the title and made measure.ps1 DPI aware (the cut-off columns were a capture artifact), rebuilt and remeasured: egui 110.5, slint 48.6, iced 127.8 MB; all five columns show.
