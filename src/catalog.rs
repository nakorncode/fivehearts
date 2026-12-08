use std::path::Path;

use anyhow::{Context, Result};
use rustypipe::client::RustyPipe;
use rustypipe::model::TrackItem;

use crate::model::Track;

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
