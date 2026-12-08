//! Searches, plays a track muted, skips on, repeats, shuffles and runs into radio, then exits 0.
//! Needs the network and the helper programs in `.tools`.

use std::path::Path;
use std::time::{Duration, Instant};

use anyhow::{Result, bail, ensure};
use fivehearts::catalog::Catalog;
use fivehearts::playback::{self, Command, Repeat, State};
use fivehearts::tools::find_tools;
use tokio::sync::watch;

#[tokio::main]
async fn main() -> Result<()> {
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("target/smoke-data");
    let catalog = Catalog::new(&data)?;
    let tracks = catalog.search("yoasobi idol").await?;
    ensure!(tracks.len() >= 2, "search found {} tracks", tracks.len());
    println!("search: {} tracks", tracks.len());

    let (sender, mut state) = watch::channel(State::default());
    let engine = playback::start(find_tools()?, Some(catalog), move |s| {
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

    engine.send(Command::Repeat(Repeat::One));
    let end = state.borrow().duration_s;
    engine.send(Command::Seek(end - 3.0));
    wait_for(&mut state, "the end", |s| s.position_s >= end - 3.0).await?;
    wait_for(&mut state, "the loop", |s| s.position_s < 10.0).await?;
    ensure!(is(&state.borrow(), &second), "repeat one left the track");
    println!("repeat one started the track again");

    engine.send(Command::Repeat(Repeat::Off));
    engine.send(Command::Shuffle(true));
    tokio::time::sleep(Duration::from_secs(12)).await;
    ensure!(is(&state.borrow(), &second), "shuffle changed the track");
    engine.send(Command::Next);
    wait_for(&mut state, "a shuffled track", |s| {
        !is(s, &second) && s.playing && s.position_s >= 3.0
    })
    .await?;
    let shuffled = state.borrow().current.clone().map(|t| t.title);
    println!("after shuffle: {shuffled:?}");

    engine.send(Command::Shuffle(false));
    let only = state.borrow().current.clone().expect("a track is playing");
    let id = only.video_id.clone();
    engine.send(Command::Play {
        tracks: vec![only],
        start: 0,
    });
    wait_for(&mut state, "the single track", |s| {
        s.playing && s.position_s >= 3.0 && is(s, &id)
    })
    .await?;
    tokio::time::sleep(Duration::from_secs(12)).await;
    let end = state.borrow().duration_s;
    engine.send(Command::Seek(end - 3.0));
    wait_for(&mut state, "radio", |s| {
        !is(s, &id) && s.playing && s.position_s >= 3.0
    })
    .await?;
    let next = state.borrow().current.clone().map(|t| t.title);
    println!("radio after the last track: {next:?}");
    Ok(())
}

fn is(state: &State, video_id: &str) -> bool {
    state
        .current
        .as_ref()
        .is_some_and(|t| t.video_id == video_id)
}

async fn wait_for(
    state: &mut watch::Receiver<State>,
    what: &str,
    reached: impl Fn(&State) -> bool,
) -> Result<()> {
    let wait = state.wait_for(|s| reached(s));
    if tokio::time::timeout(Duration::from_secs(90), wait)
        .await
        .is_err()
    {
        bail!("{what} did not happen: {:?}", *state.borrow());
    }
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
