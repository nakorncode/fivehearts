use std::path::Path;

use anyhow::{Context, Result};
use rustypipe::client::RustyPipe;
use rustypipe::model::TrackItem;

use crate::model::Track;

/// Most tracks taken from one playlist.
const PLAYLIST_LIMIT: usize = 5000;

/// Song search backed by RustyPipe (unauthenticated YouTube Music client).
#[derive(Clone)]
pub struct Catalog {
    rp: RustyPipe,
}

impl Catalog {
    /// Creates `storage_dir` if needed and builds the client with its cache there.
    pub fn new(storage_dir: &Path) -> Result<Self> {
        std::fs::create_dir_all(storage_dir)
            .with_context(|| format!("cannot create {}", storage_dir.display()))?;
        let rp = RustyPipe::builder()
            .storage_dir(storage_dir)
            .unauthenticated()
            .build()?;
        Ok(Self { rp })
    }

    /// Searches YouTube Music for tracks.
    pub async fn search(&self, query: &str) -> Result<Vec<Track>> {
        let result = self.rp.query().music_search_tracks(query).await?;
        Ok(result.items.items.into_iter().map(to_track).collect())
    }

    /// Songs YouTube Music would play after this one.
    pub async fn radio(&self, video_id: &str) -> Result<Vec<Track>> {
        let tracks = self.rp.query().music_radio_track(video_id).await?;
        Ok(tracks.items.into_iter().map(to_track).collect())
    }

    /// Name and tracks of a public or unlisted playlist, given its link or id.
    pub async fn playlist(&self, link: &str) -> Result<(String, Vec<Track>)> {
        let id = playlist_id(link).context("this is not a playlist link")?;
        let query = self.rp.query();
        let mut playlist = query.music_playlist(&id).await?;
        playlist.tracks.extend_limit(&query, PLAYLIST_LIMIT).await?;
        // The paginator stops after the page that reaches the limit, so it can overshoot.
        let items = playlist.tracks.items.into_iter().take(PLAYLIST_LIMIT);
        let tracks = items.map(to_track).collect();
        Ok((playlist.name, tracks))
    }
}

/// The playlist id in a link such as `.../playlist?list=ID`, or a bare id.
pub fn playlist_id(link: &str) -> Option<String> {
    let link = link.trim();
    let id = match link.split_once("list=") {
        Some((_, rest)) => rest.split(['&', '#']).next().unwrap_or_default(),
        None => link,
    };
    let id = id.strip_prefix("VL").unwrap_or(id);
    let known = ["PL", "OLAK5uy_", "RD"].iter().any(|p| id.starts_with(p));
    let plain = id
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-');
    (known && plain && id.len() >= 13).then(|| id.to_string())
}

fn to_track(item: TrackItem) -> Track {
    Track {
        video_id: item.id,
        title: item.name,
        artists: item
            .artists
            .iter()
            .map(|a| a.name.as_str())
            .collect::<Vec<_>>()
            .join(", "),
        album: item.album.map(|a| a.name),
        duration_s: item.duration,
        views: item.view_count,
    }
}

#[cfg(test)]
mod tests {
    use super::playlist_id;

    #[test]
    fn reads_playlist_links_and_ids() {
        let id = "PL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i";
        for link in [
            id.to_string(),
            format!("https://music.youtube.com/playlist?list={id}&si=abc"),
            format!("https://www.youtube.com/watch?v=m9SMT5ipbxk&list={id}"),
            format!("VL{id}"),
        ] {
            assert_eq!(playlist_id(&link).as_deref(), Some(id), "{link}");
        }
        assert_eq!(
            playlist_id("https://music.youtube.com/watch?v=m9SMT5ipbxk"),
            None
        );
        assert_eq!(playlist_id("hello world"), None);
        assert_eq!(playlist_id("PL"), None);
    }
}
