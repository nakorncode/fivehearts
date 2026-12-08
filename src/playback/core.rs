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
    Shuffle(bool),
    Repeat(Repeat),
}

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub enum Repeat {
    #[default]
    Off,
    All,
    One,
}

pub enum Event {
    Command(Command),
    /// Answer to `Action::Radio`.
    Radio {
        ticket: u64,
        tracks: Result<Vec<Track>, String>,
    },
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
    /// Ask for songs like this one, because the queue is at its end.
    Radio {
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
    /// Forget the appended track.
    DropNext,
    /// Play the current file again and again.
    SetLoop(bool),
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
    pub shuffle: bool,
    pub repeat: Repeat,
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
    /// Play order over `tracks`.
    order: Vec<usize>,
    /// The track being fetched ahead or appended.
    upcoming: usize,
    /// Set while mpv is on its way to the appended track after `PlayNext`.
    skipping: bool,
    shuffle: bool,
    repeat: Repeat,
    /// Ticket of the radio request on its way.
    radio: Option<u64>,
    /// Queue length at the last radio request, so that it is not asked twice.
    asked_at: usize,
    /// Playback has nothing to move to until the radio answers.
    starved: bool,
    /// State of the random number generator; never zero.
    seed: u64,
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
            order: Vec::new(),
            upcoming: 0,
            skipping: false,
            shuffle: false,
            repeat: Repeat::Off,
            radio: None,
            asked_at: 0,
            starved: false,
            seed: 0x9E37_79B9_7F4A_7C15,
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
    /// A core whose shuffle order depends on `seed`.
    pub fn seeded(seed: u64) -> Self {
        Self {
            seed: seed | 1,
            ..Self::default()
        }
    }

    pub fn state(&self) -> State {
        State {
            current: self.tracks.get(self.index).cloned(),
            playing: self.active && self.waiting.is_none() && !self.paused,
            loading: self.waiting.is_some() || (self.starved && self.radio.is_some()),
            position_s: self.position.floor(),
            duration_s: self.duration.floor(),
            volume: self.volume,
            shuffle: self.shuffle,
            repeat: self.repeat,
            error: self.error.clone(),
        }
    }

    pub fn handle(&mut self, event: Event) -> Vec<Action> {
        let mut out = Vec::new();
        match event {
            Event::Command(command) => self.command(command, &mut out),
            Event::Resolved { ticket, url } => self.resolved(ticket, url, &mut out),
            Event::Radio { ticket, tracks } => self.extend(ticket, tracks, &mut out),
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
                self.starved = false;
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

    /// Where the current track stands in the play order.
    fn place(&self) -> Option<usize> {
        self.order.iter().position(|&i| i == self.index)
    }

    fn next_index(&self) -> Option<usize> {
        let next = self.order.get(self.place()? + 1).copied();
        next.or_else(|| self.wrap(self.order.first()))
    }

    fn previous_index(&self) -> Option<usize> {
        let previous = self.place()?.checked_sub(1).map(|at| self.order[at]);
        previous.or_else(|| self.wrap(self.order.last()))
    }

    /// The other end of the order, when the whole queue repeats.
    fn wrap(&self, end: Option<&usize>) -> Option<usize> {
        end.copied().filter(|_| self.repeat == Repeat::All)
    }

    /// The track that follows: the one already asked for, or the next in order.
    fn following(&self) -> Option<usize> {
        match self.prefetch {
            Prefetch::None => self.next_index(),
            _ => Some(self.upcoming),
        }
    }

    /// mpv is leaving the current track for the appended one but has not said so yet.
    fn moving_on(&self) -> bool {
        self.current_done || self.skipping
    }

    /// Rebuilds the play order. Shuffled, the track `first` leads it.
    fn reorder(&mut self, first: usize) {
        self.order = (0..self.tracks.len()).collect();
        if self.shuffle && first < self.order.len() {
            self.order.swap(0, first);
            for last in (2..self.order.len()).rev() {
                let pick = 1 + self.random(last);
                self.order.swap(last, pick);
            }
        }
    }

    /// A number below `bound` (xorshift; good enough to shuffle songs).
    fn random(&mut self, bound: usize) -> usize {
        self.seed ^= self.seed << 13;
        self.seed ^= self.seed >> 7;
        self.seed ^= self.seed << 17;
        (self.seed % bound as u64) as usize
    }

    /// Asks for radio when nothing follows the current track.
    fn ask_radio(&mut self, out: &mut Vec<Action>) {
        let length = self.tracks.len();
        if self.radio.is_some() || self.asked_at == length || self.next_index().is_some() {
            return;
        }
        let Some(track) = self.tracks.get(self.index) else {
            return;
        };
        let video_id = track.video_id.clone();
        let ticket = self.ticket();
        self.radio = Some(ticket);
        self.asked_at = length;
        out.push(Action::Radio { ticket, video_id });
    }

    /// Playback wants to go on but the queue is at its end.
    fn starve(&mut self, out: &mut Vec<Action>) {
        // Repeating the queue never gets here with tracks in it.
        self.starved = true;
        // A request that failed in the background is tried again now.
        if self.radio.is_none() {
            self.asked_at = 0;
        }
        self.ask_radio(out);
    }

    /// Adds the radio songs the queue does not hold yet.
    fn extend(&mut self, ticket: u64, tracks: Result<Vec<Track>, String>, out: &mut Vec<Action>) {
        if self.radio != Some(ticket) {
            return;
        }
        self.radio = None;
        // Repeat all may have been chosen while the request was out.
        if self.repeat == Repeat::All {
            self.asked_at = 0;
            if std::mem::take(&mut self.starved) {
                self.go_on(out);
            }
            return;
        }
        let before = self.tracks.len();
        for track in tracks.unwrap_or_default() {
            if !self.tracks.iter().any(|t| t.video_id == track.video_id) {
                self.order.push(self.tracks.len());
                self.tracks.push(track);
            }
        }
        if self.tracks.len() == before {
            if std::mem::take(&mut self.starved) {
                // Forget the request, so that pressing Next asks again.
                self.asked_at = 0;
                self.error = Some("autoplay found no more songs".into());
            }
        } else if std::mem::take(&mut self.starved) {
            self.go_on(out);
        } else {
            self.requeue(out);
        }
    }

    /// Starts the track a starved queue was waiting to play, keeping a pause asked meanwhile.
    fn go_on(&mut self, out: &mut Vec<Action>) {
        if let Some(next) = self.next_index() {
            let paused = self.paused;
            self.load(next, out);
            self.paused = paused;
        }
    }

    /// Fetches another track ahead when the order no longer matches the one held.
    fn requeue(&mut self, out: &mut Vec<Action>) {
        // Without a playing track there is nothing ahead; loading prefetches later.
        // While mpv moves to the appended track, dropping it would cut it off.
        if !self.active || self.moving_on() {
            return;
        }
        if self.prefetch != Prefetch::None && self.next_index() == Some(self.upcoming) {
            return;
        }
        if self.prefetch == Prefetch::Appended {
            out.push(Action::DropNext);
        }
        self.prefetch_next(out);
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
                    self.index = start;
                    self.reorder(start);
                    self.failures = 0;
                    self.error = None;
                    self.radio = None;
                    self.asked_at = 0;
                    self.load(start, out);
                }
            }
            Command::TogglePause => {
                // Pausing a song that still plays takes back the wish to move on.
                if self.active {
                    self.starved = false;
                }
                if self.waiting.is_some() || (self.starved && self.radio.is_some()) {
                    self.paused = !self.paused;
                } else if self.active {
                    out.push(Action::SetPause(!self.paused));
                } else if self.waiting.is_none() && !self.tracks.is_empty() {
                    self.failures = 0;
                    self.load(self.index, out);
                }
            }
            Command::Next => {
                if !self.active && self.waiting.is_none() {
                    self.paused = false;
                }
                self.skip(out);
            }
            Command::Previous => {
                if self.tracks.is_empty() {
                    return;
                }
                self.starved = false;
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
            Command::Shuffle(shuffle) => {
                if shuffle != self.shuffle {
                    self.shuffle = shuffle;
                    let first = if self.moving_on() {
                        self.upcoming
                    } else {
                        self.index
                    };
                    self.reorder(first);
                    self.requeue(out);
                }
            }
            Command::Repeat(repeat) => {
                self.repeat = repeat;
                out.push(Action::SetLoop(repeat == Repeat::One));
                self.requeue(out);
            }
        }
    }

    /// Starts a track that mpv does not have yet.
    fn load(&mut self, index: usize, out: &mut Vec<Action>) {
        self.index = index;
        self.prefetch = Prefetch::None;
        self.starved = false;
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
        self.skipping = false;
        self.retried = false;
        self.paused = false;
        self.resume_s = 0.0;
        self.position = 0.0;
        self.duration = f64::from(self.tracks[self.index].duration_s.unwrap_or(0));
        out.push(Action::Stop);
    }

    fn skip(&mut self, out: &mut Vec<Action>) {
        let Some(next) = self.following() else {
            self.starve(out);
            return;
        };
        match self.prefetch {
            Prefetch::Appended => {
                self.skipping = true;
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
        self.skipping = false;
        self.ask_radio(out);
        if let Some(next) = self.next_index() {
            let ticket = self.ticket();
            self.upcoming = next;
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
                        None if self.failures < MAX_FAILURES => self.starve(out),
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
        self.index = self.upcoming;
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
                self.index = self.upcoming;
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
    fn next_on_the_last_track_waits_for_the_radio_already_asked_for() {
        let mut core = playing(1);
        assert!(core.handle(Event::Command(Command::Next)).is_empty());
        assert!(core.state().loading);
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
        let (mut core, ticket) = at_the_end();
        assert!(core.handle(Event::EndFile { error: false }).is_empty());
        assert!(!core.state().playing);
        radio(&mut core, ticket, &[]);
        let actions = core.handle(Event::Command(Command::TogglePause));
        assert_eq!(resolves(&actions)[0].1, "a");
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

    fn set(core: &mut Core, command: Command) -> Vec<Action> {
        core.handle(Event::Command(command))
    }

    #[test]
    fn shuffle_keeps_the_current_track_first_and_holds_every_track_once() {
        let mut core = playing(20);
        set(&mut core, Command::Shuffle(true));
        assert_eq!(core.order[0], 0);
        let mut sorted = core.order.clone();
        sorted.sort_unstable();
        assert_eq!(sorted, (0..20).collect::<Vec<_>>());
        assert_ne!(core.order, sorted);
        set(&mut core, Command::Shuffle(false));
        assert_eq!(core.order, sorted);
    }

    #[test]
    fn a_new_order_replaces_the_appended_track_and_plays_that_one() {
        let mut core = playing(20);
        let actions = set(&mut core, Command::Shuffle(true));
        assert!(actions.contains(&Action::DropNext));
        let (ticket, id) = resolves(&actions)[0];
        let expected = format!("t{}", core.order[1]);
        assert_eq!(id, expected);
        ok(&mut core, ticket);
        core.handle(Event::PlaylistPos(1));
        assert_eq!(current(&core), expected);
    }

    #[test]
    fn repeat_all_wraps_at_both_ends() {
        let mut core = playing(2);
        core.handle(Event::PlaylistPos(1));
        let actions = set(&mut core, Command::Repeat(Repeat::All));
        assert_eq!(resolves(&actions)[0].1, "t0");
        ok(&mut core, resolves(&actions)[0].0);
        core.handle(Event::PlaylistPos(1));
        assert_eq!(current(&core), "t0");
        set(&mut core, Command::Previous);
        assert_eq!(current(&core), "t1");
    }

    #[test]
    fn repeat_one_loops_the_file_and_next_still_moves_on() {
        let mut core = playing(2);
        let actions = set(&mut core, Command::Repeat(Repeat::One));
        assert!(actions == [Action::SetLoop(true)]);
        assert!(set(&mut core, Command::Next).contains(&Action::PlayNext));
    }

    #[test]
    fn turning_repeat_off_on_the_last_track_drops_the_wrapped_one() {
        let mut core = playing(2);
        set(&mut core, Command::Repeat(Repeat::All));
        let actions = core.handle(Event::PlaylistPos(1));
        ok(&mut core, resolves(&actions)[0].0);
        let off = set(&mut core, Command::Repeat(Repeat::Off));
        assert!(off[..2] == [Action::SetLoop(false), Action::DropNext]);
        assert!(matches!(off[2], Action::Radio { .. }));
    }

    /// A one-track queue playing, and the ticket of its radio request.
    fn at_the_end() -> (Core, u64) {
        let mut core = Core::default();
        core.handle(Event::Command(Command::Play {
            tracks: vec![track("a")],
            start: 0,
        }));
        let actions = ok(&mut core, 1);
        let ticket = actions.iter().find_map(|a| match a {
            Action::Radio { ticket, video_id } if video_id == "a" => Some(*ticket),
            _ => None,
        });
        (core, ticket.expect("radio was not asked for"))
    }

    fn radio(core: &mut Core, ticket: u64, ids: &[&str]) -> Vec<Action> {
        core.handle(Event::Radio {
            ticket,
            tracks: Ok(ids.iter().map(|id| track(id)).collect()),
        })
    }

    #[test]
    fn radio_songs_are_added_once_and_the_first_is_fetched_ahead() {
        let (mut core, ticket) = at_the_end();
        let actions = radio(&mut core, ticket, &["a", "b", "b", "c"]);
        assert_eq!(resolves(&actions)[0].1, "b");
        assert_eq!(core.tracks.len(), 3);
        assert_eq!(current(&core), "a");
    }

    #[test]
    fn an_answer_after_the_song_ended_starts_the_radio_song() {
        let (mut core, ticket) = at_the_end();
        core.handle(Event::EndFile { error: false });
        assert!(core.state().loading);
        let actions = radio(&mut core, ticket, &["a", "b"]);
        assert_eq!(current(&core), "b");
        assert_eq!(resolves(&actions)[0].1, "b");
    }

    #[test]
    fn a_failed_radio_says_so_and_next_asks_again() {
        let (mut core, ticket) = at_the_end();
        core.handle(Event::EndFile { error: false });
        core.handle(Event::Radio {
            ticket,
            tracks: Err("offline".into()),
        });
        assert!(core.state().error.is_some());
        assert!(!core.state().loading);
        let again = set(&mut core, Command::Next);
        assert!(matches!(again[..], [Action::Radio { .. }]));
    }

    #[test]
    fn a_radio_answer_for_an_old_queue_is_ignored() {
        let (mut core, ticket) = at_the_end();
        set(
            &mut core,
            Command::Play {
                tracks: vec![track("z")],
                start: 0,
            },
        );
        assert!(radio(&mut core, ticket, &["b"]).is_empty());
        assert_eq!(core.tracks.len(), 1);
    }

    #[test]
    fn next_asks_again_when_the_radio_failed_during_the_song() {
        let (mut core, ticket) = at_the_end();
        assert!(radio(&mut core, ticket, &[]).is_empty());
        let again = set(&mut core, Command::Next);
        assert!(matches!(again[..], [Action::Radio { .. }]));
    }

    #[test]
    fn pause_while_waiting_for_radio_holds_the_next_song() {
        let (mut core, ticket) = at_the_end();
        core.handle(Event::EndFile { error: false });
        assert!(set(&mut core, Command::TogglePause).is_empty());
        let actions = radio(&mut core, ticket, &["b"]);
        assert_eq!(current(&core), "b");
        assert!(ok(&mut core, resolves(&actions)[0].0).contains(&Action::SetPause(true)));
    }

    #[test]
    fn pause_or_previous_takes_back_next_while_the_song_plays() {
        for command in [Command::TogglePause, Command::Previous] {
            let (mut core, ticket) = at_the_end();
            core.handle(Event::Position(10.0));
            set(&mut core, Command::Next);
            set(&mut core, command);
            radio(&mut core, ticket, &["b"]);
            assert_eq!(current(&core), "a");
        }
    }

    #[test]
    fn repeat_all_chosen_while_waiting_keeps_to_the_queue() {
        let (mut core, ticket) = at_the_end();
        core.handle(Event::EndFile { error: false });
        set(&mut core, Command::Repeat(Repeat::All));
        let actions = radio(&mut core, ticket, &["b"]);
        assert_eq!(core.tracks.len(), 1);
        assert_eq!(resolves(&actions)[0].1, "a");
    }

    #[test]
    fn a_radio_answer_after_the_player_stopped_loads_nothing() {
        let (mut core, ticket) = at_the_end();
        core.handle(Event::EndFile { error: false });
        core.handle(Event::PlayerGone);
        assert!(radio(&mut core, ticket, &["b"]).is_empty());
    }

    #[test]
    fn repeating_the_queue_asks_for_no_radio() {
        let mut core = Core::default();
        set(&mut core, Command::Repeat(Repeat::All));
        set(
            &mut core,
            Command::Play {
                tracks: vec![track("a")],
                start: 0,
            },
        );
        let actions = ok(&mut core, 1);
        assert!(!actions.iter().any(|a| matches!(a, Action::Radio { .. })));
    }

    #[test]
    fn a_change_while_next_is_under_way_keeps_the_track_mpv_moves_to() {
        let mut core = playing(20);
        set(&mut core, Command::Next);
        let actions = set(&mut core, Command::Shuffle(true));
        assert!(actions.is_empty());
        assert_eq!(core.order[0], 1);
        let moved = core.handle(Event::PlaylistPos(1));
        assert_eq!(current(&core), "t1");
        assert_eq!(resolves(&moved)[0].1, format!("t{}", core.order[1]));
    }
}
