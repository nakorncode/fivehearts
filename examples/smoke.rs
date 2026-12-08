//! Searches, plays a track muted, skips to the next one and exits 0.
//! Needs the network and the helper programs in `.tools`.

use std::path::Path;
use std::time::{Duration, Instant};

use anyhow::{Result, bail, ensure};
use fivehearts::catalog::Catalog;
use fivehearts::playback::{self, Command, State};
use fivehearts::tools::find_tools;
use tokio::sync::watch;

#[tokio::main]
async fn main() -> Result<()> {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("target/smoke-data");
    let tracks = Catalog::new(&data)?.search("yoasobi idol").await?;
    ensure!(tracks.len() >= 2, "search found {} tracks", tracks.len());
    println!("search: {} tracks", tracks.len());

    let (sender, mut state) = watch::channel(State::default());
    let engine = playback::start(find_tools()?, move |s| {
        let _ = sender.send(s);
    })
    .await?;
    engine.send(Command::Volume(0.0));
    let first = tracks[0].video_id.clone();
    let second = tracks[1].video_id.clone();
    engine.send(Command::Play { tracks, start: 0 });

    wait_until(&mut state, &first).await?;
    // Give the prefetch time to arrive, so that the skip uses it.
    tokio::time::sleep(Duration::from_secs(12)).await;
    let skipped = Instant::now();
    engine.send(Command::Next);
    wait_until(&mut state, &second).await?;
    println!(
        "next track played 3 s, {:.1} s after the skip",
        skipped.elapsed().as_secs_f64()
    );
    Ok(())
}

/// Waits until `video_id` is playing and has reached 3 seconds.
async fn wait_until(state: &mut watch::Receiver<State>, video_id: &str) -> Result<()> {
    let reached = tokio::time::timeout(
        Duration::from_secs(90),
        state.wait_for(|s| {
            s.playing
                && s.position_s >= 3.0
                && s.current.as_ref().is_some_and(|t| t.video_id == video_id)
        }),
    )
    .await
    .ok()
    .and_then(|changed| changed.ok().map(|s| (s.position_s, s.duration_s)));
    let Some((position, duration)) = reached else {
        bail!("{video_id} did not start: {:?}", state.borrow().error);
    };
    println!("playing {video_id}: {position} s of {duration} s");
    Ok(())
}
