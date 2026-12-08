use std::path::PathBuf;
use std::time::{Duration, Instant};

use rustypipe::client::{ClientType, RustyPipe};
use rustypipe::model::AudioStream;

const RADIO_VIDEO_ID: &str = "m9SMT5ipbxk";
const SEARCH_QUERY: &str = "yoasobi idol";
const RADIO_LIMIT: usize = 20;

#[cfg(windows)]
fn peak_working_set_mb() -> Option<f64> {
    use windows_sys::Win32::System::ProcessStatus::{
        K32GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS,
    };
    use windows_sys::Win32::System::Threading::GetCurrentProcess;
    unsafe {
        let mut pmc: PROCESS_MEMORY_COUNTERS = std::mem::zeroed();
        pmc.cb = std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32;
        let cb = pmc.cb;
        if K32GetProcessMemoryInfo(GetCurrentProcess(), &mut pmc, cb) == 0 {
            return None;
        }
        Some(pmc.PeakWorkingSetSize as f64 / (1024.0 * 1024.0))
    }
}

#[cfg(not(windows))]
fn peak_working_set_mb() -> Option<f64> {
    None
}

struct StreamResult {
    ok: bool,
    first_answer_ms: Option<u128>,
    retry_s: f64,
    detail: String,
}

/// Retries `Range: bytes=0-1000` once a second for up to 10 s.
/// `t0` is the start of the resolve, so `first_answer_ms` counts from there.
async fn probe_stream(http: &reqwest::Client, url: &str, t0: Instant) -> StreamResult {
    let start = Instant::now();
    let mut first_answer_ms = None;
    let mut last = String::from("no response");
    loop {
        match http.get(url).header("Range", "bytes=0-1000").send().await {
            Ok(resp) => {
                if first_answer_ms.is_none() {
                    first_answer_ms = Some(t0.elapsed().as_millis());
                }
                let status = resp.status().as_u16();
                if status == 200 || status == 206 {
                    return StreamResult {
                        ok: true,
                        first_answer_ms,
                        retry_s: start.elapsed().as_secs_f64(),
                        detail: format!("http {status}"),
                    };
                }
                last = format!("http {status}");
            }
            Err(e) => last = format!("request error: {e}"),
        }
        if start.elapsed() >= Duration::from_secs(10) {
            break;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    StreamResult {
        ok: false,
        first_answer_ms,
        retry_s: start.elapsed().as_secs_f64(),
        detail: last,
    }
}

/// Downloads the whole stream, because some addresses serve the first bytes and refuse the rest.
async fn download_all(http: &reqwest::Client, url: &str, expected: u64) -> (bool, String) {
    let start = Instant::now();
    let request = http
        .get(url)
        .header("Range", "bytes=0-")
        .timeout(Duration::from_secs(120));
    let result = match request.send().await {
        Ok(resp) => {
            let status = resp.status().as_u16();
            resp.bytes().await.map(|body| (status, body.len() as u64))
        }
        Err(e) => Err(e),
    };
    match result {
        Ok((status, got)) => (
            (status == 200 || status == 206) && got == expected,
            format!("full=http {status} {got}/{expected} bytes in {:.1}s", start.elapsed().as_secs_f64()),
        ),
        Err(e) => (false, format!("full=request error: {}", e.without_url())),
    }
}

fn median(mut v: Vec<u128>) -> Option<u128> {
    if v.is_empty() {
        return None;
    }
    v.sort_unstable();
    Some(v[v.len() / 2])
}

#[tokio::main]
async fn main() {
    let storage: PathBuf = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("target")
        .join("rustypipe-storage");
    if let Err(e) = std::fs::create_dir_all(&storage) {
        println!("storage dir error: {e}");
    }

    let rp = match RustyPipe::builder()
        .storage_dir(&storage)
        .unauthenticated()
        .build()
    {
        Ok(rp) => rp,
        Err(e) => {
            println!("build error: {e}");
            println!("ok: 0/{RADIO_LIMIT}, median n/a");
            return;
        }
    };

    match rp.query().music_search_tracks(SEARCH_QUERY).await {
        Ok(res) => {
            let items = &res.items.items;
            println!("search \"{SEARCH_QUERY}\": {} results", items.len());
            for t in items.iter().take(3) {
                println!("  {}", t.name);
            }
        }
        Err(e) => println!("search \"{SEARCH_QUERY}\" error: {e}"),
    }

    let radio = match rp.query().music_radio_track(RADIO_VIDEO_ID).await {
        Ok(p) => {
            println!("radio {RADIO_VIDEO_ID}: {} tracks", p.items.len());
            p.items
        }
        Err(e) => {
            println!("radio {RADIO_VIDEO_ID} error: {e}");
            Vec::new()
        }
    };

    let http = match reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .build()
    {
        Ok(c) => c,
        Err(e) => {
            println!("http client error: {e}");
            return;
        }
    };

    let mut url_saved = false;
    let mut ok_n = 0usize;
    let mut ok_resolve_ms: Vec<u128> = Vec::new();
    for track in radio.iter().take(RADIO_LIMIT) {
        let t0 = Instant::now();
        // `tv` as the first argument asks only the TV client; otherwise the library picks.
        let player = if std::env::args().any(|a| a == "tv") {
            rp.query().player_from_clients(&track.id, &[ClientType::Tv]).await
        } else {
            rp.query().player(&track.id).await
        };
        let resolve_ms = t0.elapsed().as_millis();
        match player {
            Err(e) => {
                println!(
                    "{} error resolve={resolve_ms}ms first_answer=- codec=- bitrate=- reason={e}",
                    track.id
                );
            }
            Ok(p) => {
                let best: Option<&AudioStream> = p.audio_streams.iter().max_by_key(|s| s.bitrate);
                match best {
                    None => println!(
                        "{} error resolve={resolve_ms}ms first_answer=- codec=- bitrate=- reason=no audio-only stream",
                        track.id
                    ),
                    Some(s) => {
                        let r = probe_stream(&http, &s.url, t0).await;
                        let fa = r
                            .first_answer_ms
                            .map(|ms| format!("{ms}ms"))
                            .unwrap_or_else(|| "-".into());
                        let (whole, full) = if r.ok {
                            download_all(&http, &s.url, s.size).await
                        } else {
                            (false, "full=skipped".into())
                        };
                        let state = if whole { "ok" } else { "error" };
                        if whole {
                            ok_n += 1;
                            ok_resolve_ms.push(resolve_ms);
                        }
                        println!(
                            "{} {state} resolve={resolve_ms}ms first_answer={fa} retry={:.1}s codec={:?} bitrate={}kbps {} {full}",
                            track.id,
                            r.retry_s,
                            s.codec,
                            s.bitrate / 1000,
                            r.detail
                        );
                        if r.ok && !url_saved {
                            url_saved = true;
                            let file = storage.join("first-url.txt");
                            if let Err(e) = std::fs::write(file, &s.url) {
                                println!("url file error: {e}");
                            }
                        }
                    }
                }
            }
        }
    }

    let med = median(ok_resolve_ms)
        .map(|m| format!("{m} ms"))
        .unwrap_or_else(|| "n/a".into());
    println!("ok: {ok_n}/{RADIO_LIMIT}, median {med} (resolve ms of ok tracks)");

    match peak_working_set_mb() {
        Some(mb) => println!("peak working set: {mb:.1} MB"),
        None => println!("peak working set: error (K32GetProcessMemoryInfo failed)"),
    }
}
