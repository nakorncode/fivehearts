//! Playback: the queue state machine, the mpv connection and the task that joins them.

mod core;
mod job;
mod mpv;

use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

use anyhow::Result;
use tokio::sync::mpsc::{UnboundedSender, unbounded_channel};
use tokio::task::AbortHandle;

use self::core::{Action, Core, Event};
pub use self::core::{Command, Repeat, State};
use self::mpv::Mpv;
use crate::catalog::Catalog;
use crate::resolver;
use crate::tools::Tools;

/// Sends commands to the running engine.
#[derive(Clone)]
pub struct Handle(UnboundedSender<Event>);

impl Handle {
    pub fn send(&self, command: Command) {
        // Fails only while the app is shutting down.
        let _ = self.0.send(Event::Command(command));
    }
}

/// Starts mpv and the engine task. Must be called inside a tokio runtime.
/// `on_state` is called whenever what the interface shows has changed.
/// `catalog` supplies the songs that follow the queue; without it playback ends there.
pub async fn start(
    tools: Tools,
    catalog: Option<Catalog>,
    on_state: impl Fn(State) + Send + 'static,
) -> Result<Handle> {
    let (sender, mut events) = unbounded_channel();
    let mut mpv = Mpv::spawn(&tools, sender.clone()).await?;
    let handle = Handle(sender.clone());

    tokio::spawn(async move {
        let seed = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_or(0, |d| d.as_nanos() as u64);
        let mut core = Core::seeded(seed);
        let mut shown = State::default();
        let mut resolving: HashMap<u64, AbortHandle> = HashMap::new();
        while let Some(event) = events.recv().await {
            for action in core.handle(event) {
                if let Action::Resolve { ticket, video_id } = action {
                    let task = resolve(tools.clone(), video_id, ticket, sender.clone());
                    resolving.insert(ticket, task);
                } else if let Action::Radio { ticket, video_id } = action {
                    radio(catalog.clone(), video_id, ticket, sender.clone());
                } else if mpv.apply(&action).await.is_err() {
                    let _ = sender.send(Event::PlayerGone);
                    break;
                }
            }
            // A request nobody waits for is stopped, which also ends its yt-dlp process.
            let wanted = core.wanted();
            resolving.retain(|ticket, task| {
                let keep = wanted.contains(&Some(*ticket));
                if !keep {
                    task.abort();
                }
                keep
            });
            let state = core.state();
            if state != shown {
                shown = state.clone();
                on_state(state);
            }
        }
    });

    Ok(handle)
}

/// Asks for the radio of a song in the background. A stale answer is ignored by the core.
fn radio(catalog: Option<Catalog>, video_id: String, ticket: u64, answer: UnboundedSender<Event>) {
    tokio::spawn(async move {
        let tracks = match catalog {
            Some(catalog) => catalog.radio(&video_id).await.map_err(|e| e.to_string()),
            None => Err("search is not available".to_string()),
        };
        let _ = answer.send(Event::Radio { ticket, tracks });
    });
}

/// Resolves in the background and answers once the address can be used.
fn resolve(
    tools: Tools,
    video_id: String,
    ticket: u64,
    answer: UnboundedSender<Event>,
) -> AbortHandle {
    tokio::spawn(async move {
        let url = match resolver::resolve(&tools, &video_id).await {
            Ok(stream) => {
                let now = SystemTime::now()
                    .duration_since(UNIX_EPOCH)
                    .map_or(0, |d| d.as_millis() as u64);
                tokio::time::sleep(stream.wait_from(now)).await;
                Ok(stream.url)
            }
            Err(error) => Err(error.to_string()),
        };
        let _ = answer.send(Event::Resolved { ticket, url });
    })
    .abort_handle()
}
