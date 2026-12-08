use std::path::{Path, PathBuf};

use anyhow::{Result, bail};

/// Helper programs found in one folder.
/// Process creation flag that keeps a console window from appearing.
pub const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone)]
pub struct Tools {
    /// Folder that holds `yt-dlp.exe`. It is put first on `PATH` when yt-dlp runs.
    pub dir: PathBuf,
    pub mpv: PathBuf,
    pub ytdlp: PathBuf,
}

/// Names of the required programs that are missing from `dir`.
fn missing_in(dir: &Path) -> Vec<&'static str> {
    let mut missing = Vec::new();
    if !dir.join("yt-dlp.exe").is_file() {
        missing.push("yt-dlp.exe");
    }
    if mpv_in(dir).is_none() {
        missing.push("mpv.exe");
    }
    missing
}

/// Finds `mpv.exe` in `dir` (flat) or `dir/mpv/mpv.exe`.
fn mpv_in(dir: &Path) -> Option<PathBuf> {
    [dir.join("mpv.exe"), dir.join("mpv").join("mpv.exe")]
        .into_iter()
        .find(|p| p.is_file())
}

/// Returns the tools when `dir` holds `yt-dlp.exe` and `mpv.exe` (flat or in `mpv/`).
pub fn tools_in(dir: &Path) -> Option<Tools> {
    let ytdlp = dir.join("yt-dlp.exe");
    if !ytdlp.is_file() {
        return None;
    }
    let mpv = mpv_in(dir)?;
    Some(Tools {
        dir: dir.to_path_buf(),
        mpv,
        ytdlp,
    })
}

/// Searches `$FIVEHEARTS_TOOLS`, `<exe dir>/tools`, `.tools` in each ancestor of the exe dir,
/// then `.tools` in each ancestor of the current dir.
pub fn find_tools() -> Result<Tools> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(dir) = std::env::var_os("FIVEHEARTS_TOOLS").filter(|v| !v.is_empty()) {
        candidates.push(PathBuf::from(dir));
    }
    let exe = std::env::current_exe()?;
    if let Some(exe_dir) = exe.parent() {
        candidates.push(exe_dir.join("tools"));
        // A development build looks beside its `target` folder. No other parent folder is
        // searched, so that a program planted higher up is never run.
        candidates.extend(
            exe_dir
                .ancestors()
                .find(|a| a.file_name().is_some_and(|n| n == "target"))
                .and_then(Path::parent)
                .map(|root| root.join(".tools")),
        );
    }

    for candidate in &candidates {
        if let Some(tools) = tools_in(candidate) {
            return Ok(tools);
        }
    }

    let looked: Vec<String> = candidates
        .iter()
        .map(|c| format!("  {} (missing: {})", c.display(), missing_in(c).join(", ")))
        .collect();
    bail!(
        "helper tools not found; need yt-dlp.exe and mpv.exe (or mpv\\mpv.exe) in one folder. Looked in:\n{}",
        looked.join("\n")
    )
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::*;

    /// A fresh folder under the system temp dir, removed on drop.
    struct TempDir(PathBuf);

    impl TempDir {
        fn new(name: &str) -> Self {
            let path = std::env::temp_dir()
                .join(format!("fivehearts-tools-{name}-{}", std::process::id()));
            let _ = fs::remove_dir_all(&path);
            fs::create_dir_all(&path).unwrap();
            Self(path)
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn tools_in_accepts_flat_mpv_layout() {
        let dir = TempDir::new("flat");
        fs::write(dir.0.join("yt-dlp.exe"), b"").unwrap();
        fs::write(dir.0.join("mpv.exe"), b"").unwrap();

        let tools = tools_in(&dir.0).expect("flat layout should be found");
        assert_eq!(tools.dir, dir.0);
        assert_eq!(tools.ytdlp, dir.0.join("yt-dlp.exe"));
        assert_eq!(tools.mpv, dir.0.join("mpv.exe"));
    }

    #[test]
    fn tools_in_accepts_nested_mpv_layout() {
        let dir = TempDir::new("nested");
        fs::write(dir.0.join("yt-dlp.exe"), b"").unwrap();
        fs::create_dir_all(dir.0.join("mpv")).unwrap();
        fs::write(dir.0.join("mpv").join("mpv.exe"), b"").unwrap();

        let tools = tools_in(&dir.0).expect("nested layout should be found");
        assert_eq!(tools.mpv, dir.0.join("mpv").join("mpv.exe"));
    }

    #[test]
    fn tools_in_rejects_missing_files() {
        let no_ytdlp = TempDir::new("no-ytdlp");
        fs::write(no_ytdlp.0.join("mpv.exe"), b"").unwrap();
        assert!(tools_in(&no_ytdlp.0).is_none());

        let no_mpv = TempDir::new("no-mpv");
        fs::write(no_mpv.0.join("yt-dlp.exe"), b"").unwrap();
        assert!(tools_in(&no_mpv.0).is_none());
    }
}
