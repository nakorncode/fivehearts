/// A song found by search.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Track {
    pub video_id: String,
    pub title: String,
    /// Artist names joined with ", ".
    pub artists: String,
    pub album: Option<String>,
    pub duration_s: Option<u32>,
    pub views: Option<u64>,
}
