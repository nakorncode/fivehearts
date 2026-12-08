---
id: 01
status: claimed
blocked_by: []
owns: [spikes/resolver]
---

# Probe rustypipe for search, radio and streams

## Goal

`spikes/resolver` is a cargo package `resolver-probe` that tries rustypipe signed out and prints the results.

## Acceptance

- [ ] `cargo run --release` prints: search result count and the first 3 titles for "yoasobi idol"; radio track count for video id `m9SMT5ipbxk`; one line per track for the first 20 radio tracks (id, ok or error, resolve ms, ms until the stream first answered, codec, bitrate); then "ok: N/20, median ms"; then the process's peak working set in MB
- [ ] A run finishes without panicking even when single tracks fail

## Notes

- Use `rustypipe` 0.11.4 and `tokio`. Read the real API in `~/.cargo/registry/src/*/rustypipe-0.11.4/` instead of guessing (music search, radio and player queries are on the `query()` builder). Keep rustypipe's storage and report files inside `spikes/resolver/target/` (there is a builder option for the storage directory); do not write elsewhere.
- Do not install or download `rustypipe-botguard` or any other helper program.
- A stream works when an HTTP GET with header `Range: bytes=0-1000` returns 200 or 206. A new address may answer 403 for several seconds: retry once a second for up to 10 s and report how long it took. Use the highest bitrate audio-only stream.
- Peak working set: Win32 `K32GetProcessMemoryInfo` via the `windows-sys` crate.
- The package has an empty `[workspace]` table. `target/` is ignored by git; commit `Cargo.lock`.
- No repository check command exists; the check is the acceptance run. Save its full output to `spikes/resolver/result.txt`.
