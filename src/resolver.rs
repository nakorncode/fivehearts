use std::process::Stdio;
use std::time::Duration;

use anyhow::{Result, anyhow, bail};

use crate::tools::{CREATE_NO_WINDOW, Tools};

/// Direct audio stream address printed by yt-dlp.
pub struct Stream {
    pub url: String,
    /// Unix seconds when the stream becomes available; 0 when yt-dlp printed `NA`.
    pub available_at: u64,
}

impl Stream {
    /// Time to wait from `now_unix_ms` until the stream is ready (500 ms after `available_at`).
    /// Zero when `available_at` is 0 or the ready time has passed.
    pub fn wait_from(&self, now_unix_ms: u64) -> Duration {
        if self.available_at == 0 {
            return Duration::ZERO;
        }
        let ready_ms = self.available_at.saturating_mul(1000).saturating_add(500);
        Duration::from_millis(ready_ms.saturating_sub(now_unix_ms))
    }
}

/// Parses the line `<available_at> <url>` printed by yt-dlp.
pub fn parse_output(text: &str) -> Result<Stream> {
    let line = text
        .lines()
        .map(str::trim)
        .find(|l| !l.is_empty())
        .ok_or_else(|| anyhow!("yt-dlp printed no stream line"))?;
    let (when, url) = line
        .split_once(char::is_whitespace)
        .ok_or_else(|| anyhow!("yt-dlp output has no stream line"))?;
    let url = url.trim();
    if !url.starts_with("https://") {
        bail!("yt-dlp output has no https stream url");
    }
    let available_at = if when == "NA" {
        0
    } else {
        let secs: f64 = when
            .parse()
            .map_err(|_| anyhow!("yt-dlp printed an unreadable availability time"))?;
        if !secs.is_finite() || secs < 0.0 {
            bail!("yt-dlp printed an out-of-range availability time");
        }
        secs.ceil() as u64
    };
    Ok(Stream {
        url: url.to_owned(),
        available_at,
    })
}

/// True for exactly 11 characters of `A-Z a-z 0-9 _ -`.
pub fn is_video_id(id: &str) -> bool {
    id.len() == 11
        && id
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

/// Asks yt-dlp for the audio stream address of a YouTube Music video.
pub async fn resolve(tools: &Tools, video_id: &str) -> Result<Stream> {
    if !is_video_id(video_id) {
        bail!("not a valid video id");
    }
    let watch = format!("https://music.youtube.com/watch?v={video_id}");

    let mut paths = vec![tools.dir.clone()];
    if let Some(old) = std::env::var_os("PATH") {
        paths.extend(std::env::split_paths(&old));
    }

    let mut cmd = tokio::process::Command::new(&tools.ytdlp);
    cmd.env("PATH", std::env::join_paths(paths)?)
        .args([
            "--ignore-config",
            "--no-warnings",
            "--encoding",
            "utf-8",
            "-f",
            "bestaudio",
            "--print",
            "%(available_at)s %(url)s",
            "--",
            watch.as_str(),
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = tokio::time::timeout(Duration::from_secs(60), cmd.output())
        .await
        .map_err(|_| anyhow!("yt-dlp did not answer within 60 s"))??;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        bail!("yt-dlp failed: {}", error_line(&stderr));
    }

    parse_output(&String::from_utf8_lossy(&output.stdout))
}

/// The line of yt-dlp's error output worth showing, with any address removed.
fn error_line(stderr: &str) -> String {
    let lines = || stderr.lines().map(str::trim).filter(|l| !l.is_empty());
    lines()
        .rfind(|l| l.starts_with("ERROR"))
        .or_else(|| lines().next_back())
        .unwrap_or("no reason given")
        .split_whitespace()
        .map(|word| {
            if word.contains("://") {
                "<address>"
            } else {
                word
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    #[test]
    fn error_line_keeps_the_reason_and_drops_addresses() {
        let stderr = "WARNING: x
ERROR: gone at https://example.com/a?sig=1
trace
";
        assert_eq!(super::error_line(stderr), "ERROR: gone at <address>");
        assert_eq!(super::error_line(""), "no reason given");
    }

    use super::*;

    const URL: &str = "https://rr1.example.invalid/videoplayback?id=1";

    #[test]
    fn parse_accepts_integer_time() {
        let s = parse_output(&format!("1700000000 {URL}\n")).unwrap();
        assert_eq!(s.available_at, 1_700_000_000);
        assert_eq!(s.url, URL);
    }

    #[test]
    fn parse_rounds_decimal_time_up() {
        let s = parse_output(&format!("1700000000.25 {URL}\n")).unwrap();
        assert_eq!(s.available_at, 1_700_000_001);
    }

    #[test]
    fn parse_maps_na_to_zero() {
        let s = parse_output(&format!("NA {URL}\n")).unwrap();
        assert_eq!(s.available_at, 0);
    }

    #[test]
    fn parse_rejects_garbage_and_non_https() {
        assert!(parse_output("garbage").is_err());
        assert!(parse_output("").is_err());
        assert!(parse_output("soon https://x.example.invalid/a").is_err());
        assert!(parse_output("1700000000 http://x.example.invalid/a").is_err());
    }

    #[test]
    fn wait_is_zero_for_na() {
        let s = Stream {
            url: URL.to_owned(),
            available_at: 0,
        };
        assert_eq!(s.wait_from(0), Duration::ZERO);
    }

    #[test]
    fn wait_counts_down_until_ready_plus_500_ms() {
        let s = Stream {
            url: URL.to_owned(),
            available_at: 100,
        };
        // Ready at 100_500 ms.
        assert_eq!(s.wait_from(99_000), Duration::from_millis(1_500));
        assert_eq!(s.wait_from(100_000), Duration::from_millis(500));
        assert_eq!(s.wait_from(100_500), Duration::ZERO);
        assert_eq!(s.wait_from(120_000), Duration::ZERO);
    }

    #[test]
    fn video_id_shape() {
        assert!(is_video_id("m9SMT5ipbxk"));
        assert!(is_video_id("abc_-XYZ019"));
        assert!(!is_video_id("--exec"));
        assert!(!is_video_id("m9SMT5ipbx"));
        assert!(!is_video_id("m9SMT5ipbxkk"));
        assert!(!is_video_id("m9SMT5ipbx!"));
        assert!(!is_video_id(""));
    }

    #[tokio::test]
    async fn resolve_rejects_bad_id_before_running_anything() {
        let tools = Tools {
            dir: std::path::PathBuf::new(),
            mpv: std::path::PathBuf::new(),
            ytdlp: std::path::PathBuf::from("yt-dlp-does-not-exist.exe"),
        };
        assert!(resolve(&tools, "--exec").await.is_err());
    }
}
