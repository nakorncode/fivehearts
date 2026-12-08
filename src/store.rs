//! The library file: saved tracks, heart categories and ratings.

use std::collections::BTreeMap;
use std::fs::File;
use std::io::{ErrorKind, Write};
use std::path::Path;

use anyhow::{Context, Result, bail, ensure};
use serde::{Deserialize, Serialize};

use crate::model::Track;

/// Version of the file format.
const VERSION: u32 = 1;

/// The category every song can be rated in.
pub const OVERALL: &str = "overall";
/// The most hearts a song can have.
pub const MAX_HEARTS: u8 = 5;
/// The longest name of a category, in characters.
const MAX_NAME: usize = 30;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Library {
    version: u32,
    /// Saved tracks. Their order is the user's custom order.
    #[serde(default)]
    pub tracks: Vec<Track>,
    /// Heart categories beyond the built-in `overall`.
    #[serde(default)]
    pub categories: Vec<String>,
    /// Video id to category to hearts (1 to 5). Kept when a track is removed.
    #[serde(default)]
    pub ratings: BTreeMap<String, BTreeMap<String, u8>>,
}

impl Default for Library {
    fn default() -> Self {
        Self {
            version: VERSION,
            tracks: Vec::new(),
            categories: Vec::new(),
            ratings: BTreeMap::new(),
        }
    }
}

impl Library {
    /// Reads `path`; a missing file is an empty library, unless its backup is there.
    pub fn load(path: &Path) -> Result<Self> {
        let bytes = match std::fs::read(path) {
            Ok(bytes) => bytes,
            Err(error) if error.kind() == ErrorKind::NotFound => {
                let backup = path.with_extension("bak");
                if backup.try_exists()? {
                    // Starting empty would replace the backup after two saves.
                    bail!(
                        "{} is missing; copy {} to it to restore",
                        path.display(),
                        backup.display()
                    );
                }
                return Ok(Self::default());
            }
            Err(error) => {
                return Err(error).with_context(|| format!("cannot read {}", path.display()));
            }
        };
        Self::from_json(&bytes).with_context(|| format!("cannot read {}", path.display()))
    }

    pub fn from_json(bytes: &[u8]) -> Result<Self> {
        let mut library: Self = serde_json::from_slice(bytes).context("not a library file")?;
        ensure!(
            library.version <= VERSION,
            "the file was written by a newer version of the app"
        );
        // A hand-edited file may list the built-in category or one name twice.
        let mut seen = std::collections::HashSet::from([OVERALL.to_string()]);
        library.categories.retain(|c| seen.insert(c.clone()));
        Ok(library)
    }

    /// Writes `path` so that a crash leaves either the old or the new content.
    /// The previous file is kept beside it with the extension `bak`.
    pub fn save(&self, path: &Path) -> Result<()> {
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?;
        }
        let bytes = serde_json::to_vec_pretty(self)?;
        match std::fs::read(path) {
            // Nothing to write; rotating would drop the older backup.
            Ok(previous) if previous == bytes => return Ok(()),
            Ok(previous) => {
                // A file damaged or upgraded since it was loaded must not be overwritten, nor
                // take the place of a good backup.
                Self::from_json(&previous)
                    .with_context(|| format!("{} was left untouched", path.display()))?;
                replace(&path.with_extension("bak"), &previous)?;
            }
            Err(error) if error.kind() == ErrorKind::NotFound => {}
            Err(error) => {
                return Err(error).with_context(|| format!("cannot read {}", path.display()));
            }
        }
        replace(path, &bytes)
    }

    /// Hearts of a song in a category; 0 means not rated.
    pub fn hearts(&self, video_id: &str, category: &str) -> u8 {
        let rated = self.ratings.get(video_id).and_then(|c| c.get(category));
        rated.map_or(0, |&hearts| hearts.min(MAX_HEARTS))
    }

    /// Rates a song from 1 to 5 hearts; 0 takes the rating away.
    pub fn set_hearts(&mut self, video_id: &str, category: &str, hearts: u8) {
        if hearts > 0 {
            let of_song = self.ratings.entry(video_id.to_string()).or_default();
            of_song.insert(category.to_string(), hearts.min(MAX_HEARTS));
        } else if let Some(of_song) = self.ratings.get_mut(video_id) {
            of_song.remove(category);
            if of_song.is_empty() {
                self.ratings.remove(video_id);
            }
        }
    }

    /// Every category, the built-in one first.
    pub fn category_names(&self) -> Vec<&str> {
        let own = self.categories.iter().map(String::as_str);
        std::iter::once(OVERALL).chain(own).collect()
    }

    /// Adds a category and returns its name as stored.
    pub fn add_category(&mut self, name: &str) -> Result<String> {
        let name = name.trim();
        ensure!(!name.is_empty(), "a category needs a name");
        ensure!(
            name.chars().count() <= MAX_NAME,
            "a name has at most {MAX_NAME} characters"
        );
        let lower = name.to_lowercase();
        ensure!(
            !self
                .category_names()
                .iter()
                .any(|c| c.to_lowercase() == lower),
            "there already is a category with this name"
        );
        self.categories.push(name.to_string());
        Ok(name.to_string())
    }

    /// True for a category of the user's that holds no rating.
    pub fn can_remove_category(&self, name: &str) -> bool {
        self.categories.iter().any(|c| c == name)
            && !self
                .ratings
                .values()
                .any(|of_song| of_song.contains_key(name))
    }

    /// Removes a category that holds no rating, so that nothing rated is ever lost.
    pub fn remove_category(&mut self, name: &str) -> bool {
        let removable = self.can_remove_category(name);
        if removable {
            self.categories.retain(|c| c != name);
        }
        removable
    }

    pub fn contains(&self, video_id: &str) -> bool {
        self.tracks.iter().any(|t| t.video_id == video_id)
    }

    /// Appends the tracks that are not saved yet and returns how many were new.
    pub fn add(&mut self, tracks: &[Track]) -> usize {
        let before = self.tracks.len();
        let mut known: std::collections::HashSet<String> =
            self.tracks.iter().map(|t| t.video_id.clone()).collect();
        for track in tracks {
            if known.insert(track.video_id.clone()) {
                self.tracks.push(track.clone());
            }
        }
        self.tracks.len() - before
    }

    /// Moves a saved track next to another one, in front of it or behind it.
    pub fn move_next_to(&mut self, video_id: &str, other: &str, behind: bool) -> bool {
        let place = |tracks: &[Track], id: &str| tracks.iter().position(|t| t.video_id == id);
        let Some(from) = place(&self.tracks, video_id) else {
            return false;
        };
        if video_id == other || place(&self.tracks, other).is_none() {
            return false;
        }
        let track = self.tracks.remove(from);
        let to = place(&self.tracks, other).map_or(from, |at| at + usize::from(behind));
        self.tracks.insert(to, track);
        true
    }

    pub fn remove(&mut self, video_id: &str) -> bool {
        let before = self.tracks.len();
        self.tracks.retain(|t| t.video_id != video_id);
        self.tracks.len() != before
    }
}

/// Claims the library at `path` for this process until the returned file is dropped. Two writers
/// would overwrite each other's changes, since each saves its whole copy.
pub fn lock(path: &Path) -> Result<File> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let file = File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(path.with_extension("lock"))?;
    file.try_lock()
        .context("the library is open in another instance")?;
    Ok(file)
}

/// Writes `bytes` beside `path` and then renames over it, so `path` is never half written.
fn replace(path: &Path, bytes: &[u8]) -> Result<()> {
    let mut temporary = path.as_os_str().to_owned();
    temporary.push(".tmp");
    let mut file = File::create(&temporary)?;
    file.write_all(bytes)?;
    file.sync_all()?;
    drop(file);
    // Replaces the target in one step, also on Windows.
    std::fs::rename(&temporary, path).with_context(|| format!("cannot replace {}", path.display()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn track(id: &str) -> Track {
        Track {
            video_id: id.into(),
            title: "ชื่อเพลง アイドル".into(),
            artists: "a".into(),
            album: None,
            duration_s: Some(1),
            views: Some(2),
        }
    }

    fn folder(name: &str) -> std::path::PathBuf {
        let dir =
            std::env::temp_dir().join(format!("fivehearts-store-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn a_missing_file_is_an_empty_library() {
        let dir = folder("missing");
        assert_eq!(
            Library::load(&dir.join("library.json")).unwrap(),
            Library::default()
        );
    }

    #[test]
    fn a_missing_file_with_a_backup_is_an_error() {
        let dir = folder("lost");
        let path = dir.join("library.json");
        Library::default().save(&path).unwrap();
        std::fs::rename(&path, path.with_extension("bak")).unwrap();
        assert!(Library::load(&path).is_err());
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn saving_and_loading_keeps_everything_and_backs_up_the_old_file() {
        let dir = folder("round");
        let path = dir.join("library.json");
        let mut library = Library::default();
        library.add(&[track("a")]);
        library.save(&path).unwrap();
        let first = library.clone();
        library.add(&[track("b")]);
        library.save(&path).unwrap();
        assert_eq!(Library::load(&path).unwrap(), library);
        assert_eq!(Library::load(&path.with_extension("bak")).unwrap(), first);
        library.save(&path).unwrap();
        assert_eq!(Library::load(&path.with_extension("bak")).unwrap(), first);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_broken_or_newer_file_is_an_error() {
        assert!(Library::from_json(b"{ not json").is_err());
        assert!(Library::from_json(br#"{"version":99}"#).is_err());
    }

    #[test]
    fn saving_leaves_an_unreadable_file_and_the_backup_alone() {
        let dir = folder("damaged");
        let path = dir.join("library.json");
        let mut library = Library::default();
        library.save(&path).unwrap();
        library.add(&[track("a")]);
        library.save(&path).unwrap();
        let backup = std::fs::read(path.with_extension("bak")).unwrap();
        std::fs::write(&path, b"{ half").unwrap();
        assert!(library.save(&path).is_err());
        assert_eq!(std::fs::read(&path).unwrap(), b"{ half");
        assert_eq!(std::fs::read(path.with_extension("bak")).unwrap(), backup);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn only_one_holder_can_lock_the_library() {
        let dir = folder("lock");
        let path = dir.join("library.json");
        let held = lock(&path).unwrap();
        assert!(lock(&path).is_err());
        drop(held);
        assert!(lock(&path).is_ok());
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn adding_skips_tracks_already_saved() {
        let mut library = Library::default();
        assert_eq!(library.add(&[track("a"), track("a"), track("b")]), 2);
        assert_eq!(library.add(&[track("b"), track("c")]), 1);
        assert_eq!(library.tracks.len(), 3);
    }

    #[test]
    fn hearts_are_set_changed_capped_and_cleared() {
        let mut library = Library::default();
        assert_eq!(library.hearts("a", OVERALL), 0);
        library.set_hearts("a", OVERALL, 5);
        library.set_hearts("a", OVERALL, 2);
        assert_eq!(library.hearts("a", OVERALL), 2);
        library.set_hearts("a", OVERALL, 9);
        assert_eq!(library.hearts("a", OVERALL), 5);
        library.set_hearts("a", OVERALL, 0);
        library.set_hearts("b", OVERALL, 0);
        assert!(library.ratings.is_empty());
    }

    #[test]
    fn a_song_has_its_own_hearts_in_each_category() {
        let mut library = Library::default();
        assert_eq!(library.add_category("  Calm ").unwrap(), "Calm");
        library.set_hearts("a", OVERALL, 5);
        library.set_hearts("a", "Calm", 2);
        assert_eq!(library.hearts("a", OVERALL), 5);
        assert_eq!(library.hearts("a", "Calm"), 2);
        assert_eq!(library.category_names(), [OVERALL, "Calm"]);
    }

    #[test]
    fn empty_long_and_repeated_names_are_refused() {
        let mut library = Library::default();
        library.add_category("Calm").unwrap();
        let long = "ก".repeat(31);
        for name in ["", "  ", "calm", "Overall", long.as_str()] {
            assert!(library.add_category(name).is_err(), "{name}");
        }
        assert!(library.add_category(&"ก".repeat(30)).is_ok());
    }

    #[test]
    fn a_loaded_file_lists_every_category_once() {
        let json = br#"{"version":1,"categories":["overall","Calm","Calm"]}"#;
        let library = Library::from_json(json).unwrap();
        assert_eq!(library.category_names(), [OVERALL, "Calm"]);
        assert!(!library.can_remove_category(OVERALL));
    }

    #[test]
    fn only_a_category_without_ratings_can_be_removed() {
        let mut library = Library::default();
        library.add_category("Calm").unwrap();
        library.set_hearts("a", "Calm", 1);
        assert!(!library.remove_category("Calm"));
        library.set_hearts("a", "Calm", 0);
        assert!(library.remove_category("Calm"));
        assert!(!library.remove_category(OVERALL));
    }

    #[test]
    fn a_track_moves_in_front_of_or_behind_another() {
        let mut library = Library::default();
        library.add(&[track("a"), track("b"), track("c"), track("d")]);
        let order = |l: &Library| -> String { l.tracks.iter().map(|t| &*t.video_id).collect() };
        assert!(library.move_next_to("c", "a", false));
        assert_eq!(order(&library), "cabd");
        assert!(library.move_next_to("c", "b", true));
        assert_eq!(order(&library), "abcd");
        assert!(!library.move_next_to("a", "a", true));
        assert!(!library.move_next_to("a", "x", true));
        assert_eq!(order(&library), "abcd");
    }

    #[test]
    fn removing_a_track_keeps_its_ratings() {
        let mut library = Library::default();
        library.add(&[track("a")]);
        library
            .ratings
            .entry("a".into())
            .or_default()
            .insert("overall".into(), 5);
        assert!(library.remove("a"));
        assert!(!library.remove("a"));
        assert_eq!(library.ratings["a"]["overall"], 5);
    }
}
