---
id: 01
status: done
blocked_by: []
owns: [Cargo.toml, Cargo.lock, src/lib.rs, src/model.rs, src/tools.rs, src/resolver.rs, src/catalog.rs]
---

# Package, track model, tool lookup, stream resolver and search

## Goal

A library crate `fivehearts` that can find the helper programs, search songs and resolve a stream address.

## Acceptance

- [x] `cargo test` and `cargo clippy --all-targets -- -D warnings` pass
- [x] The tests below exist

## Notes

Cargo.toml: package `fivehearts`, edition 2024, no licence field, an empty `[workspace]` table. Dependencies: `anyhow`, `serde` (derive), `serde_json`, `tokio` 1 (features `rt-multi-thread, macros, process, net, io-util, sync, time`), `rustypipe` 0.11.4, `slint` 1.19. Build dependency `slint-build` 1.19. `[profile.release] strip = true, lto = true`. `spikes/` stays untouched.

`src/lib.rs`: `pub mod catalog; pub mod model; pub mod resolver; pub mod tools;` and nothing else.

`src/model.rs`: `#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)] pub struct Track { pub video_id: String, pub title: String, pub artists: String, pub album: Option<String>, pub duration_s: Option<u32>, pub views: Option<u64> }` (`artists` is the names joined with ", ").

`src/tools.rs`: `#[derive(Debug, Clone)] pub struct Tools { pub dir: PathBuf, pub mpv: PathBuf, pub ytdlp: PathBuf }`; `pub fn find_tools() -> anyhow::Result<Tools>`; `pub fn tools_in(dir: &Path) -> Option<Tools>` returns Some when `dir/yt-dlp.exe` exists and `dir/mpv.exe` or `dir/mpv/mpv.exe` exists. `find_tools` order: `$FIVEHEARTS_TOOLS`, `<exe dir>/tools`, `.tools` in each ancestor of the exe dir, `.tools` in each ancestor of the current dir. The error lists what is missing and where it looked. Tests: `tools_in` on a temp folder under `std::env::temp_dir()` with both layouts and with a missing file.

`src/resolver.rs`:
- `pub struct Stream { pub url: String, pub available_at: u64 }` (unix seconds, 0 when yt-dlp prints `NA`; accept a decimal number and round up).
- `impl Stream { pub fn wait_from(&self, now_unix_ms: u64) -> std::time::Duration }`: zero when `available_at` is 0 or already passed by 500 ms, otherwise until `available_at * 1000 + 500`.
- `pub fn parse_output(text: &str) -> anyhow::Result<Stream>` for the line `<available_at> <url>`; the url must start with `https://`.
- `pub fn is_video_id(id: &str) -> bool`: exactly 11 characters of `A-Z a-z 0-9 _ -`.
- `pub async fn resolve(tools: &Tools, video_id: &str) -> anyhow::Result<Stream>`: reject a bad id first. Run `tools.ytdlp` with `--ignore-config --no-warnings --encoding utf-8 -f bestaudio --print "%(available_at)s %(url)s" -- https://music.youtube.com/watch?v=<id>`, with `tools.dir` prepended to `PATH` (yt-dlp needs `deno.exe` there), `kill_on_drop(true)`, creation flag `0x08000000` (no window), a 60 s timeout, and the last lines of stderr in the error. Never put the stream url in an error or log.
- Tests: parse with a number, a decimal, `NA`, garbage; `wait_from` before and after; `is_video_id` accepts `m9SMT5ipbxk` and rejects `--exec`, a short and a long string.

`src/catalog.rs`: `#[derive(Clone)] pub struct Catalog` holding a `rustypipe::client::RustyPipe`; `pub fn new(storage_dir: &Path) -> anyhow::Result<Self>` (create the dir; `RustyPipe::builder().storage_dir(..).unauthenticated().build()`); `pub async fn search(&self, query: &str) -> anyhow::Result<Vec<Track>>` using `music_search_tracks`, items in `.items.items`. Map `rustypipe::model::TrackItem` (`id, name, duration, artists, album, view_count`) to `Track`; read the real field types in `~/.cargo/registry/src/*/rustypipe-0.11.4/src/model/mod.rs`. `spikes/resolver/src/main.rs` shows working calls. No network test.

Checks to run: `cargo test`, `cargo clippy --all-targets -- -D warnings`, `cargo fmt`.

- Ran `cargo fmt`, then `cargo test`: 11 passed, 0 failed (log in `target/01-test.log`).
- Ran `cargo clippy --all-targets -- -D warnings`: clean, exit 0 (log in `target/01-clippy.log`).
