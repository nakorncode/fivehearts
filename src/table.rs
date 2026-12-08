//! What the table lists: the rules for filtering by hearts and for sorting.

use std::cmp::Ordering;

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

/// A column the table can be sorted by.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Column {
    Title,
    Artist,
    Hearts,
}

/// The chosen order. Without a column the tracks stay in their own order.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct Sort {
    pub column: Option<Column>,
    pub reversed: bool,
}

impl Sort {
    /// The order after a click on a header: that column, then reversed, then no sort.
    pub fn click(self, column: Column) -> Self {
        let again = self.column == Some(column);
        Self {
            column: (!again || !self.reversed).then_some(column),
            reversed: again && !self.reversed,
        }
    }
}

/// The tracks that pass `level` in `category`, in the order of `sort`.
pub fn arrange(
    library: &Library,
    tracks: &[Track],
    category: &str,
    level: Level,
    sort: Sort,
) -> Vec<Track> {
    let hearts = |t: &Track| library.hearts(&t.video_id, category);
    let mut listed: Vec<Track> = tracks
        .iter()
        .filter(|t| level.admits(hearts(t)))
        .cloned()
        .collect();
    let directed = |order: Ordering| {
        if sort.reversed {
            order.reverse()
        } else {
            order
        }
    };
    // The sort is stable, so equal tracks keep their own order.
    match sort.column {
        None => {}
        Some(Column::Title) => {
            listed.sort_by(|a, b| directed(text_key(&a.title).cmp(&text_key(&b.title))));
        }
        Some(Column::Artist) => {
            listed.sort_by(|a, b| directed(text_key(&a.artists).cmp(&text_key(&b.artists))));
        }
        // Most liked first. Not rated is not disliked, so it stays last both ways.
        Some(Column::Hearts) => listed.sort_by(|a, b| match (hearts(a), hearts(b)) {
            (0, 0) => Ordering::Equal,
            (0, _) => Ordering::Greater,
            (_, 0) => Ordering::Less,
            (a, b) => directed(b.cmp(&a)),
        }),
    }
    listed
}

/// What text is compared by: lower case, with each Thai leading vowel after its
/// consonant. Tone marks only decide between otherwise equal words.
fn text_key(text: &str) -> (String, String) {
    let mut letters: Vec<char> = text.to_lowercase().chars().collect();
    let mut at = 0;
    while at + 1 < letters.len() {
        let leading = ('\u{0E40}'..='\u{0E44}').contains(&letters[at]);
        if leading && ('\u{0E01}'..='\u{0E2E}').contains(&letters[at + 1]) {
            letters.swap(at, at + 1);
            at += 1;
        }
        at += 1;
    }
    let primary = letters
        .iter()
        .filter(|c| !('\u{0E47}'..='\u{0E4E}').contains(*c))
        .collect();
    (primary, letters.into_iter().collect())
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
        let library = library();
        arrange(&library, &library.tracks, category, level, Sort::default())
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

    fn song(id: &str, title: &str, artists: &str) -> Track {
        Track {
            video_id: id.into(),
            title: title.into(),
            artists: artists.into(),
            album: None,
            duration_s: None,
            views: None,
        }
    }

    fn sorted(tracks: &[Track], library: &Library, sort: Sort) -> String {
        arrange(library, tracks, OVERALL, Level::All, sort)
            .iter()
            .map(|t| t.video_id.as_str())
            .collect()
    }

    fn by(column: Column, reversed: bool) -> Sort {
        Sort {
            column: Some(column),
            reversed,
        }
    }

    #[test]
    fn sorts_by_hearts_with_unrated_songs_last_both_ways() {
        let library = library();
        let tracks = &library.tracks;
        assert_eq!(sorted(tracks, &library, by(Column::Hearts, false)), "cadb");
        assert_eq!(sorted(tracks, &library, by(Column::Hearts, true)), "dacb");
        assert_eq!(sorted(tracks, &library, Sort::default()), "abcd");
    }

    #[test]
    fn sorts_text_without_case_and_keeps_equal_songs_in_their_order() {
        let tracks = [
            song("1", "beta", "Zed"),
            song("2", "Alpha", "amy"),
            song("3", "alpha", "Amy"),
        ];
        let library = Library::default();
        assert_eq!(sorted(&tracks, &library, by(Column::Title, false)), "231");
        assert_eq!(sorted(&tracks, &library, by(Column::Title, true)), "123");
        assert_eq!(sorted(&tracks, &library, by(Column::Artist, false)), "231");
    }

    #[test]
    fn thai_words_sort_under_their_consonant() {
        let tracks = [
            song("1", "ขอ", ""),
            song("2", "เก่า", ""),
            song("3", "กา", ""),
            song("4", "แมว", ""),
        ];
        let by_title = by(Column::Title, false);
        assert_eq!(sorted(&tracks, &Library::default(), by_title), "3214");
    }

    #[test]
    fn a_header_click_sorts_then_reverses_then_returns() {
        let first = Sort::default().click(Column::Title);
        assert_eq!(first, by(Column::Title, false));
        let second = first.click(Column::Title);
        assert_eq!(second, by(Column::Title, true));
        assert_eq!(second.click(Column::Title), Sort::default());
        assert_eq!(second.click(Column::Hearts), by(Column::Hearts, false));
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
