---
id: 03
status: done
blocked_by: [02]
owns: [src/main.rs, ui, build.rs, scripts, AGENTS.md]
---

# The window

## Goal

`cargo run --release` opens a player: search, result table, now-playing bar with controls.

## Acceptance

- [x] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` pass
- [x] `pwsh scripts/measure.ps1 -Search "yoasobi" -PlayFirst` saves a screenshot showing results and a playing track, and prints the memory of the app and mpv

## Notes

Files: `ui/app.slint` (component `App`), `build.rs` (`slint_build::compile("ui/app.slint")`), `src/main.rs` (`#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]`, `slint::include_modules!()`). Use the library: `fivehearts::{catalog::Catalog, model::Track, tools::find_tools, playback::{self, Command, State, Handle}}`; read `src/playback/mod.rs`, `src/playback/core.rs` (types `Command`, `State`) and `examples/smoke.rs` first. Do not change library files.

Window (title `fivehearts`, preferred size 900 x 620, resizable):
- Top: a `LineEdit` for the query (Enter searches) and a `Search` button.
- Middle: header `Title | Artist | Album | Time` and a `ListView` of rows (not `StandardTableView`; later work adds clickable cells). Double click on a row plays from it. The row of the current track is highlighted (compare video id). Long text is elided.
- A status line: "Searching...", "No results", "Loading...", or the error text.
- Bottom: current title and artist; buttons `Prev`, `Play`/`Pause`, `Next`; elapsed time, seek slider, total time (`m:ss`); volume slider 0 to 100.
- Slider: send `Seek` when the user releases it, not while state updates move it; updates must not move it while the user drags.

Behaviour:
- A tokio multi-thread runtime with 2 workers, created in `main`; the Slint event loop runs on the main thread. Engine and search results reach the window with `slint::Weak::upgrade_in_event_loop`.
- Data folder: `$FIVEHEARTS_DATA`, otherwise `%APPDATA%\fivehearts`. Pass `<data>/rustypipe` to `Catalog::new`.
- A failure to find tools or start the engine or catalog is shown in the status line; the window still opens.
- Only the newest search may fill the list (count searches and drop older answers).
- Double click sends `Command::Play { tracks: <current results>, start: <row> }`.
- Arguments: `--search <query>` fills the box and searches at start; `--play-first` also plays the first result when it arrives.
- Move the formatting of seconds as `m:ss` into a function in `main.rs` with unit tests (0, 5, 65, 3600).

`scripts/measure.ps1` (PowerShell 7): parameters `-Search`, `-PlayFirst`, `-Seconds` (default 40), `-Out` (default `target/screenshot.png`). Set `$env:FIVEHEARTS_DATA` to `target/measure-data`, start `target/release/fivehearts.exe`, wait, sum `WorkingSetPrivate` (class `Win32_PerfRawData_PerfProc_Process`) over the app process and its child processes, print each process name and MB and the total, capture the app window with `PrintWindow` flag 2 after calling `SetProcessDPIAware` (copy the method from `spikes/ui-toolkit/measure.ps1`), then stop only those processes. The app plays audible sound with `-PlayFirst`: accept a `--volume <0-100>` app argument too and pass `--volume 0` from the script.

`AGENTS.md`: append after the loom block, without touching the block, a section `## Checks` that names `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`, and says `cargo run --release --example smoke` and `pwsh scripts/measure.ps1` need the network and the helper programs in `.tools`.
- Ran: fmt --check, clippy -D warnings, cargo test (23 lib + 4 bin pass), cargo build --release (2m 03s), `pwsh scripts/measure.ps1 -Search "yoasobi" -PlayFirst`. Screenshot shows rows and the playing track (first row highlighted, Pause shown). Memory: fivehearts 108.5 MB, mpv 44.6 MB, total 153.1 MB.
- Lead: fixed misaligned columns and unreadable highlight, set a minimum window size; remeasured 97.4 MB total (app 52.8, mpv 44.5).
