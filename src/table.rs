//! What the library table lists: the rules for filtering by hearts.

use crate::model::Track;
use crate::store::Library;

/// Which songs of the chosen category are shown.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub enum Level {
    #[default]
    All,
    AtLeast(u8),
    Unrated,
}

impl Level {
    /// The level at `index` of the chooser: all, 5 down to 1 hearts, then not rated.
    pub fn from_choice(index: i32) -> Self {
        match index {
            1..=5 => Self::AtLeast(6 - index as u8),
            6 => Self::Unrated,
            _ => Self::All,
        }
    }

    fn admits(self, hearts: u8) -> bool {
        match self {
            Self::All => true,
            Self::AtLeast(least) => hearts >= least,
            Self::Unrated => hearts == 0,
        }
    }
}

/// The saved songs that pass `level` in `category`, in their saved order.
pub fn arrange(library: &Library, category: &str, level: Level) -> Vec<Track> {
    library
        .tracks
        .iter()
        .filter(|t| level.admits(library.hearts(&t.video_id, category)))
        .cloned()
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::OVERALL;

    fn library() -> Library {
        let mut library = Library::default();
        for (id, hearts) in [("a", 3), ("b", 0), ("c", 5), ("d", 1)] {
            library.add(&[Track {
                video_id: id.into(),
                title: id.into(),
                artists: String::new(),
                album: None,
                duration_s: None,
                views: None,
            }]);
            library.set_hearts(id, OVERALL, hearts);
        }
        library
    }

    fn ids(category: &str, level: Level) -> String {
        arrange(&library(), category, level)
            .iter()
            .map(|t| t.video_id.as_str())
            .collect()
    }

    #[test]
    fn filters_by_the_least_hearts_and_finds_unrated_songs() {
        assert_eq!(ids(OVERALL, Level::All), "abcd");
        assert_eq!(ids(OVERALL, Level::AtLeast(1)), "acd");
        assert_eq!(ids(OVERALL, Level::AtLeast(3)), "ac");
        assert_eq!(ids(OVERALL, Level::AtLeast(5)), "c");
        assert_eq!(ids(OVERALL, Level::Unrated), "b");
        assert_eq!(ids("Calm", Level::AtLeast(1)), "");
        assert_eq!(ids("Calm", Level::Unrated), "abcd");
    }

    #[test]
    fn chooser_positions_map_to_levels() {
        let levels: Vec<_> = (0..7).map(Level::from_choice).collect();
        assert_eq!(levels[0], Level::All);
        assert_eq!(levels[1], Level::AtLeast(5));
        assert_eq!(levels[5], Level::AtLeast(1));
        assert_eq!(levels[6], Level::Unrated);
        assert_eq!(Level::from_choice(-1), Level::All);
    }
}
