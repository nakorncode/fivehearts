//! Queue state machine: events go in, actions for mpv and the resolver come out.
//! It does no input or output, so every rule here is tested without mpv.

use crate::model::Track;

/// Consecutive unplayable tracks after which playback stops instead of skipping on.
const MAX_FAILURES: u32 = 3;
/// "Previous" restarts the current track when it is further in than this.
const RESTART_AFTER_S: f64 = 3.0;

#[derive(Debug, Clone)]
pub enum Command {
    /// Replace the queue and start at `start`.
    Play {
        tracks: Vec<Track>,
        start: usize,
    },
    TogglePause,
    Next,
    Previous,
    Seek(f64),
    Volume(f64),
}

pub enum Event {
    Command(Command),
    /// Answer to `Action::Resolve`. The url is already usable.
    Resolved {
        ticket: u64,
        url: Result<String, String>,
    },
    Position(f64),
    Duration(f64),
    Paused(bool),
    PlaylistPos(i64),
    /// A track ended by itself; `error` when mpv could not play it.
    EndFile {
        error: bool,
    },
    PlayerGone,
}

#[derive(PartialEq)]
pub enum Action {
    Resolve {
        ticket: u64,
        video_id: String,
    },
    /// Play `url`, beginning `start_s` seconds in.
    Load {
        url: String,
        start_s: f64,
    },
    Append(String),
    DropPlayed,
    PlayNext,
    Stop,
    SetPause(bool),
    Seek(f64),
    SetVolume(f64),
}

#[derive(Debug, Clone, PartialEq, Default)]
pub struct State {
    pub current: Option<Track>,
    pub playing: bool,
    pub loading: bool,
    /// Whole seconds, so that the interface is not redrawn many times a second.
    pub position_s: f64,
    pub duration_s: f64,
    pub volume: f64,
    pub error: Option<String>,
}

#[derive(Clone, Copy, PartialEq)]
enum Prefetch {
    None,
    Resolving(u64),
    Appended,
}

pub struct Core {
    tracks: Vec<Track>,
    index: usize,
    /// Set while the current track waits for its address.
    waiting: Option<u64>,
    prefetch: Prefetch,
    /// True while mpv has a track of ours to play.
    active: bool,
    /// The current track ended and mpv has not yet reported the appended one.
    current_done: bool,
    /// Where to continue when the current track is loaded again after an error.
    resume_s: f64,
    retried: bool,
    failures: u32,
    tickets: u64,
    paused: bool,
    position: f64,
    duration: f64,
    volume: f64,
    error: Option<String>,
}

impl Default for Core {
    fn default() -> Self {
        Self {
            tracks: Vec::new(),
            index: 0,
            waiting: None,
            prefetch: Prefetch::None,
            active: false,
            current_done: false,
            resume_s: 0.0,
            retried: false,
            failures: 0,
            tickets: 0,
            paused: false,
            position: 0.0,
            duration: 0.0,
            volume: 100.0,
            error: None,
        }
    }
}

impl Core {
    pub fn state(&self) -> State {
        State {
            current: self.tracks.get(self.index).cloned(),
            playing: self.active && self.waiting.is_none() && !self.paused,
            loading: self.waiting.is_some(),
            position_s: self.position.floor(),
            duration_s: self.duration.floor(),
            volume: self.volume,
            error: self.error.clone(),
        }
    }

    pub fn handle(&mut self, event: Event) -> Vec<Action> {
        let mut out = Vec::new();
        match event {
            Event::Command(command) => self.command(command, &mut out),
            Event::Resolved { ticket, url } => self.resolved(ticket, url, &mut out),
            Event::Position(s) => {
                if self.waiting.is_none() {
                    self.position = s;
                    // Sound is coming out, so earlier failures are over.
                    if self.active && s >= 1.0 {
                        self.failures = 0;
                        self.error = None;
                    }
                }
            }
            Event::Duration(s) => {
                if self.waiting.is_none() {
                    self.duration = s;
                }
            }
            Event::Paused(paused) => {
                // While loading, `paused` holds what the user wants.
                if self.waiting.is_none() {
                    self.paused = paused;
                }
            }
            Event::PlaylistPos(pos) => {
                if pos == 1 && self.prefetch == Prefetch::Appended {
                    self.advanced(&mut out);
                }
            }
            Event::EndFile { error } => self.ended(error, &mut out),
            Event::PlayerGone => {
                self.active = false;
                self.waiting = None;
                self.prefetch = Prefetch::None;
                self.error = Some("the audio player stopped".into());
            }
        }
        out
    }

    /// Resolve requests whose answer would still be used.
    pub fn wanted(&self) -> [Option<u64>; 2] {
        let next = match self.prefetch {
            Prefetch::Resolving(ticket) => Some(ticket),
            _ => None,
        };
        [self.waiting, next]
    }

    fn next_index(&self) -> Option<usize> {
        Some(self.index + 1).filter(|&i| i < self.tracks.len())
    }

    fn previous_index(&self) -> Option<usize> {
        self.index.checked_sub(1)
    }

    fn ticket(&mut self) -> u64 {
        self.tickets += 1;
        self.tickets
    }

    fn command(&mut self, command: Command, out: &mut Vec<Action>) {
        match command {
            Command::Play { tracks, start } => {
                if start < tracks.len() {
                    self.tracks = tracks;
                    self.failures = 0;
                    self.error = None;
                    self.load(start, out);
                }
            }
            Command::TogglePause => {
                if self.waiting.is_some() {
                    self.paused = !self.paused;
                } else if self.active {
                    out.push(Action::SetPause(!self.paused));
                } else if self.waiting.is_none() && !self.tracks.is_empty() {
                    self.failures = 0;
                    self.load(self.index, out);
                }
            }
            Command::Next => self.skip(out),
            Command::Previous => {
                if self.tracks.is_empty() {
                    return;
                }
                match self.previous_index() {
                    Some(i) if self.position <= RESTART_AFTER_S => self.load(i, out),
                    _ if self.active => out.push(Action::Seek(0.0)),
                    _ => self.load(self.index, out),
                }
            }
            Command::Seek(s) => {
                if self.active {
                    out.push(Action::Seek(s.max(0.0)));
                }
            }
            Command::Volume(v) => {
                self.volume = v.clamp(0.0, 100.0);
                out.push(Action::SetVolume(self.volume));
            }
        }
    }

    /// Starts a track that mpv does not have yet.
    fn load(&mut self, index: usize, out: &mut Vec<Action>) {
        self.index = index;
        self.prefetch = Prefetch::None;
        let ticket = self.ticket();
        self.wait_for(ticket, out);
        out.push(Action::Resolve {
            ticket,
            video_id: self.tracks[index].video_id.clone(),
        });
    }

    /// Silences the old track and shows the new one as loading under `ticket`.
    fn wait_for(&mut self, ticket: u64, out: &mut Vec<Action>) {
        self.waiting = Some(ticket);
        self.active = false;
        self.current_done = false;
        self.retried = false;
        self.paused = false;
        self.resume_s = 0.0;
        self.position = 0.0;
        self.duration = f64::from(self.tracks[self.index].duration_s.unwrap_or(0));
        out.push(Action::Stop);
    }

    fn skip(&mut self, out: &mut Vec<Action>) {
        let Some(next) = self.next_index() else {
            return;
        };
        match self.prefetch {
            Prefetch::Appended => {
                out.push(Action::PlayNext);
                out.push(Action::SetPause(false));
            }
            Prefetch::Resolving(ticket) => {
                // The address is already on its way; use it for the current track.
                self.index = next;
                self.prefetch = Prefetch::None;
                self.wait_for(ticket, out);
            }
            Prefetch::None => self.load(next, out),
        }
    }

    fn prefetch_next(&mut self, out: &mut Vec<Action>) {
        self.prefetch = Prefetch::None;
        if let Some(next) = self.next_index() {
            let ticket = self.ticket();
            self.prefetch = Prefetch::Resolving(ticket);
            out.push(Action::Resolve {
                ticket,
                video_id: self.tracks[next].video_id.clone(),
            });
        }
    }

    fn resolved(&mut self, ticket: u64, url: Result<String, String>, out: &mut Vec<Action>) {
        if self.waiting == Some(ticket) {
            self.waiting = None;
            match url {
                Ok(url) => {
                    self.active = true;
                    out.push(Action::Load {
                        url,
                        start_s: self.resume_s,
                    });
                    out.push(Action::SetPause(self.paused));
                    self.prefetch_next(out);
                }
                Err(message) => {
                    self.failures += 1;
                    self.error = Some(message);
                    match self.next_index() {
                        Some(next) if self.failures < MAX_FAILURES => self.load(next, out),
                        _ => {}
                    }
                }
            }
        } else if self.prefetch == Prefetch::Resolving(ticket) {
            match url {
                Ok(url) => {
                    self.prefetch = Prefetch::Appended;
                    out.push(Action::Append(url));
                }
                // The track is resolved again when its turn comes.
                Err(_) => self.prefetch = Prefetch::None,
            }
        }
    }

    /// mpv moved on to the prefetched track by itself or after `PlayNext`.
    fn advanced(&mut self, out: &mut Vec<Action>) {
        if let Some(next) = self.next_index() {
            self.index = next;
        }
        self.active = true;
        self.current_done = false;
        self.retried = false;
        self.position = 0.0;
        self.duration = f64::from(self.tracks[self.index].duration_s.unwrap_or(0));
        out.push(Action::DropPlayed);
        self.prefetch_next(out);
    }

    fn ended(&mut self, error: bool, out: &mut Vec<Action>) {
        if !self.active {
            return;
        }
        if self.prefetch == Prefetch::Appended {
            if self.current_done {
                // The appended track ended before mpv reported moving to it.
                if let Some(next) = self.next_index() {
                    self.index = next;
                }
                self.current_done = false;
                self.prefetch = Prefetch::None;
                self.retried = false;
                self.position = 0.0;
            } else if !error {
                // mpv moves on by itself and reports the new position.
                self.current_done = true;
                return;
            }
        }
        if error && !self.retried {
            // An address can expire, for example after a long pause. Ask for a new one
            // and continue where the track broke off.
            let ticket = self.ticket();
            self.retried = true;
            self.active = false;
            self.current_done = false;
            self.waiting = Some(ticket);
            self.prefetch = Prefetch::None;
            self.resume_s = self.position;
            out.push(Action::Stop);
            out.push(Action::Resolve {
                ticket,
                video_id: self.tracks[self.index].video_id.clone(),
            });
            return;
        }
        if error {
            self.failures += 1;
            self.error = Some("this track could not be played".into());
        }
        self.active = false;
        if self.failures < MAX_FAILURES {
            // A track appended after a broken one is already playing or about to.
            self.skip(out);
        } else {
            self.prefetch = Prefetch::None;
            out.push(Action::Stop);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn track(id: &str) -> Track {
        Track {
            video_id: id.into(),
            title: id.into(),
            artists: String::new(),
            album: None,
            duration_s: Some(200),
            views: None,
        }
    }

    fn resolves(actions: &[Action]) -> Vec<(u64, &str)> {
        actions
            .iter()
            .filter_map(|a| match a {
                Action::Resolve { ticket, video_id } => Some((*ticket, video_id.as_str())),
                _ => None,
            })
            .collect()
    }

    fn ok(core: &mut Core, ticket: u64) -> Vec<Action> {
        core.handle(Event::Resolved {
            ticket,
            url: Ok(format!("url{ticket}")),
        })
    }

    fn load(url: &str, start_s: f64) -> Action {
        Action::Load {
            url: url.into(),
            start_s,
        }
    }

    fn current(core: &Core) -> String {
        core.state().current.unwrap().video_id
    }

    /// A queue of `n` tracks with the first one playing and the second prefetched.
    fn playing(n: usize) -> Core {
        let mut core = Core::default();
        let tracks = (0..n).map(|i| track(&format!("t{i}"))).collect();
        let first = core.handle(Event::Command(Command::Play { tracks, start: 0 }));
        let after = ok(&mut core, resolves(&first)[0].0);
        if let Some(&(ticket, _)) = resolves(&after).first() {
            ok(&mut core, ticket);
        }
        core
    }

    #[test]
    fn play_loads_then_prefetches_the_next_track() {
        let mut core = Core::default();
        let first = core.handle(Event::Command(Command::Play {
            tracks: vec![track("a"), track("b")],
            start: 0,
        }));
        assert!(core.state().loading);
        assert_eq!(resolves(&first), [(1, "a")]);

        let after = ok(&mut core, 1);
        assert!(after.contains(&load("url1", 0.0)));
        assert_eq!(resolves(&after), [(2, "b")]);
        assert!(core.state().playing);

        let appended = ok(&mut core, 2);
        assert!(appended == [Action::Append("url2".into())]);
    }

    #[test]
    fn mpv_moving_on_advances_and_prefetches_again() {
        let mut core = playing(3);
        assert!(core.handle(Event::EndFile { error: false }).is_empty());
        let actions = core.handle(Event::PlaylistPos(1));
        assert_eq!(current(&core), "t1");
        assert!(actions.contains(&Action::DropPlayed));
        assert_eq!(resolves(&actions)[0].1, "t2");
        assert!(core.handle(Event::PlaylistPos(0)).is_empty());
    }

    #[test]
    fn next_uses_the_prefetched_track() {
        let mut core = playing(2);
        let actions = core.handle(Event::Command(Command::Next));
        assert!(actions == [Action::PlayNext, Action::SetPause(false)]);
    }

    #[test]
    fn next_before_the_prefetch_arrives_reuses_that_request() {
        let mut core = Core::default();
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("a"), track("b")],
            start: 0,
        }));
        ok(&mut core, 1);
        let actions = core.handle(Event::Command(Command::Next));
        assert!(actions == [Action::Stop]);
        assert_eq!(current(&core), "b");
        assert!(ok(&mut core, 2).contains(&load("url2", 0.0)));
    }

    #[test]
    fn next_on_the_last_track_does_nothing() {
        let mut core = playing(1);
        assert!(core.handle(Event::Command(Command::Next)).is_empty());
    }

    #[test]
    fn previous_restarts_after_a_few_seconds_and_goes_back_before() {
        let mut core = playing(3);
        core.handle(Event::PlaylistPos(1));
        core.handle(Event::Position(10.0));
        assert!(core.handle(Event::Command(Command::Previous)) == [Action::Seek(0.0)]);
        core.handle(Event::Position(1.0));
        let actions = core.handle(Event::Command(Command::Previous));
        assert_eq!(current(&core), "t0");
        assert_eq!(resolves(&actions)[0].1, "t0");
    }

    #[test]
    fn the_end_of_the_list_stops_and_play_starts_the_last_track_again() {
        let mut core = playing(1);
        assert!(core.handle(Event::EndFile { error: false }).is_empty());
        assert!(!core.state().playing);
        let actions = core.handle(Event::Command(Command::TogglePause));
        assert_eq!(resolves(&actions)[0].1, "t0");
    }

    #[test]
    fn a_track_that_cannot_be_resolved_is_skipped_three_times_at_most() {
        let mut core = Core::default();
        let tracks = (0..5).map(|i| track(&format!("t{i}"))).collect();
        let mut actions = core.handle(Event::Command(Command::Play { tracks, start: 0 }));
        for _ in 0..3 {
            let ticket = resolves(&actions)[0].0;
            actions = core.handle(Event::Resolved {
                ticket,
                url: Err("refused".into()),
            });
        }
        assert!(actions.is_empty());
        assert_eq!(current(&core), "t2");
        assert_eq!(core.state().error.as_deref(), Some("refused"));
        assert!(!core.state().loading);
    }

    #[test]
    fn a_playback_error_asks_for_a_new_address_once() {
        let mut core = playing(1);
        let actions = core.handle(Event::EndFile { error: true });
        assert_eq!(resolves(&actions)[0].1, "t0");
        ok(&mut core, resolves(&actions)[0].0);
        core.handle(Event::EndFile { error: true });
        assert!(core.state().error.is_some());
        assert!(!core.state().playing);
    }

    #[test]
    fn an_expired_track_with_the_next_one_appended_resumes_where_it_broke() {
        let mut core = playing(3);
        core.handle(Event::Position(80.0));
        let actions = core.handle(Event::EndFile { error: true });
        assert_eq!(current(&core), "t0");
        assert!(actions.contains(&Action::Stop));
        assert!(core.handle(Event::PlaylistPos(1)).is_empty());
        let loaded = ok(&mut core, resolves(&actions)[0].0);
        assert!(
            loaded
                .iter()
                .any(|a| matches!(a, Action::Load { start_s, .. } if *start_s == 80.0))
        );
    }

    #[test]
    fn an_appended_track_that_fails_before_its_position_arrives_is_the_one_retried() {
        let mut core = playing(3);
        core.handle(Event::EndFile { error: false });
        let actions = core.handle(Event::EndFile { error: true });
        assert_eq!(current(&core), "t1");
        assert_eq!(resolves(&actions)[0].1, "t1");
    }

    #[test]
    fn pause_pressed_while_loading_is_kept() {
        let mut core = Core::default();
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("a")],
            start: 0,
        }));
        core.handle(Event::Command(Command::TogglePause));
        assert!(ok(&mut core, 1).contains(&Action::SetPause(true)));
        assert!(!core.state().playing);
    }

    #[test]
    fn playing_sound_clears_an_earlier_error() {
        let mut core = Core::default();
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("a"), track("b")],
            start: 0,
        }));
        let next = core.handle(Event::Resolved {
            ticket: 1,
            url: Err("refused".into()),
        });
        ok(&mut core, resolves(&next)[0].0);
        core.handle(Event::Position(2.0));
        assert_eq!(core.state().error, None);
    }

    #[test]
    fn answers_for_an_old_queue_are_ignored() {
        let mut core = Core::default();
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("a")],
            start: 0,
        }));
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("b")],
            start: 0,
        }));
        assert!(ok(&mut core, 1).is_empty());
        assert!(core.state().loading);
    }
}
