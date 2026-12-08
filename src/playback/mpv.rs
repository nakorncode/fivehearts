//! mpv as a child process, driven over its JSON IPC pipe.

use std::process::Stdio;
use std::time::Duration;

use anyhow::{Context, Result, bail};
use serde_json::{Value, json};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader, WriteHalf};
use tokio::net::windows::named_pipe::{ClientOptions, NamedPipeClient};
use tokio::process::{Child, Command};
use tokio::sync::mpsc::UnboundedSender;

use super::core::{Action, Event};
use super::job::Job;
use crate::tools::{CREATE_NO_WINDOW, Tools};

pub struct Mpv {
    /// Kills mpv when the app closes normally.
    _child: Child,
    /// Makes Windows kill mpv when the app is killed or crashes.
    _job: Job,
    writer: WriteHalf<NamedPipeClient>,
}

impl Mpv {
    /// Starts mpv and forwards what it reports to `events`.
    pub async fn spawn(tools: &Tools, events: UnboundedSender<Event>) -> Result<Self> {
        static COUNT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
        let n = COUNT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let pipe = format!(r"\\.\pipe\fivehearts-{}-{n}", std::process::id());

        let mut command = Command::new(&tools.mpv);
        command
            .args([
                "--idle=yes",
                "--no-config",
                "--no-video",
                "--no-terminal",
                "--ytdl=no",
                "--gapless-audio=yes",
                "--prefetch-playlist=yes",
            ])
            .arg(format!("--input-ipc-server={pipe}"))
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .kill_on_drop(true);
        command.creation_flags(CREATE_NO_WINDOW);
        let child = command.spawn().context("cannot start mpv")?;
        let job = Job::holding(&child)?;

        // A named pipe opened as a plain file would block writes while a read waits.
        let client = connect(&pipe).await?;
        let (reader, mut writer) = tokio::io::split(client);
        for (id, name) in ["time-pos", "duration", "pause", "playlist-pos"]
            .iter()
            .enumerate()
        {
            send(&mut writer, &json!(["observe_property", id + 1, name])).await?;
        }

        tokio::spawn(async move {
            let mut lines = BufReader::new(reader).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                if let Some(event) = parse_line(&line)
                    && events.send(event).is_err()
                {
                    return;
                }
            }
            let _ = events.send(Event::PlayerGone);
        });

        Ok(Self {
            _child: child,
            _job: job,
            writer,
        })
    }

    pub async fn apply(&mut self, action: &Action) -> Result<()> {
        match command_for(action) {
            Some(command) => send(&mut self.writer, &command).await,
            None => Ok(()),
        }
    }
}

async fn connect(pipe: &str) -> Result<NamedPipeClient> {
    for _ in 0..100 {
        if let Ok(client) = ClientOptions::new().open(pipe) {
            return Ok(client);
        }
        tokio::time::sleep(Duration::from_millis(100)).await;
    }
    bail!("mpv did not open its control pipe")
}

async fn send(writer: &mut WriteHalf<NamedPipeClient>, command: &Value) -> Result<()> {
    let line = format!("{}\n", json!({ "command": command }));
    writer.write_all(line.as_bytes()).await?;
    Ok(())
}

fn command_for(action: &Action) -> Option<Value> {
    Some(match action {
        Action::Resolve { .. } | Action::Radio { .. } => return None,
        Action::Load { url, start_s } if *start_s >= 1.0 => {
            json!([
                "loadfile",
                url,
                "replace",
                -1,
                format!("start={start_s:.0}")
            ])
        }
        Action::Load { url, .. } => json!(["loadfile", url, "replace"]),
        // `append-play` also starts the track if mpv went idle in the meantime.
        Action::Append(url) => json!(["loadfile", url, "append-play"]),
        Action::DropPlayed => json!(["playlist-remove", 0]),
        Action::PlayNext => json!(["playlist-next"]),
        Action::DropNext => json!(["playlist-remove", 1]),
        Action::SetLoop(on) => {
            json!(["set_property", "loop-file", if *on { "inf" } else { "no" }])
        }
        Action::Stop => json!(["stop"]),
        Action::SetPause(paused) => json!(["set_property", "pause", paused]),
        Action::Seek(seconds) => json!(["seek", seconds, "absolute"]),
        Action::SetVolume(volume) => json!(["set_property", "volume", volume]),
    })
}

/// Turns one line from mpv into an event; replies and unused events give `None`.
fn parse_line(line: &str) -> Option<Event> {
    let message: Value = serde_json::from_str(line).ok()?;
    match message.get("event")?.as_str()? {
        "property-change" => {
            let data = message.get("data")?;
            match message.get("name")?.as_str()? {
                "time-pos" => data.as_f64().map(Event::Position),
                "duration" => data.as_f64().map(Event::Duration),
                "pause" => data.as_bool().map(Event::Paused),
                "playlist-pos" => data.as_i64().map(Event::PlaylistPos),
                _ => None,
            }
        }
        // `stop` and `redirect` come from our own commands.
        "end-file" => match message.get("reason")?.as_str()? {
            "eof" => Some(Event::EndFile { error: false }),
            "error" => Some(Event::EndFile { error: true }),
            _ => None,
        },
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_events_the_queue_needs() {
        assert!(matches!(
            parse_line(r#"{"event":"property-change","name":"time-pos","data":4.5}"#),
            Some(Event::Position(s)) if s == 4.5
        ));
        assert!(matches!(
            parse_line(r#"{"event":"property-change","name":"playlist-pos","data":1}"#),
            Some(Event::PlaylistPos(1))
        ));
        assert!(matches!(
            parse_line(r#"{"event":"end-file","reason":"error"}"#),
            Some(Event::EndFile { error: true })
        ));
        assert!(parse_line(r#"{"event":"end-file","reason":"stop"}"#).is_none());
        assert!(parse_line(r#"{"error":"success","request_id":0}"#).is_none());
        assert!(parse_line("not json").is_none());
    }

    #[test]
    fn writes_mpv_commands() {
        assert_eq!(
            command_for(&Action::Append("u".into())),
            Some(json!(["loadfile", "u", "append-play"]))
        );
        assert_eq!(
            command_for(&Action::Resolve {
                ticket: 1,
                video_id: "x".into()
            }),
            None
        );
    }
}
