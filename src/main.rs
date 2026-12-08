//! The window: search box, result table, now-playing bar. The playback engine runs on a small
//! tokio runtime; the Slint event loop stays on the main thread.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use anyhow::{Context, Result, bail, ensure};
use fivehearts::catalog::Catalog;
use fivehearts::model::Track;
use fivehearts::playback::{self, Command, Handle, Repeat, State};
use fivehearts::store::{self, Library, OVERALL};
use fivehearts::table::{self, Column, Level, Sort};
use fivehearts::tools::find_tools;
use slint::{Model as _, ModelRc, VecModel};

slint::include_modules!();

/// Command-line options.
#[derive(Debug, PartialEq)]
struct Options {
    /// Fills the search box and searches at start.
    search: Option<String>,
    /// Plays the first result of the start-up search when it arrives.
    play_first: bool,
    /// Volume from 0 to 100.
    volume: f64,
    /// Opens on the library instead of the search results.
    library: bool,
}

fn parse_args(mut args: impl Iterator<Item = String>) -> Result<Options> {
    let mut options = Options {
        search: None,
        play_first: false,
        volume: 100.0,
        library: false,
    };
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--search" => {
                options.search = Some(args.next().context("--search needs a query")?);
            }
            "--play-first" => options.play_first = true,
            "--library" => options.library = true,
            "--volume" => {
                let value: f64 = args
                    .next()
                    .context("--volume needs a value")?
                    .parse()
                    .context("--volume must be a number from 0 to 100")?;
                ensure!(
                    (0.0..=100.0).contains(&value),
                    "--volume must be from 0 to 100"
                );
                options.volume = value;
            }
            other => bail!("unknown argument {other}"),
        }
    }
    Ok(options)
}

fn main() -> Result<()> {
    let options = parse_args(std::env::args().skip(1))?;
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(2)
        .enable_all()
        .build()?;
    let ui = App::new()?;
    ui.set_volume(options.volume as f32);

    let model: Shared = Arc::new(Mutex::new(Model::open(data_dir()?)));
    let catalog = open_catalog().map_err(|error| first_line(&error));
    let engine = start_engine(&ui, &runtime, catalog.as_ref().ok().cloned(), &model);
    send(&engine, Command::Volume(options.volume));

    let search = Search {
        catalog,
        runtime: runtime.handle().clone(),
        latest: Arc::default(),
        model: Arc::clone(&model),
        engine: engine.clone(),
    };
    if let Err(error) = &search.catalog {
        ui.set_search_status(error.as_str().into());
    }
    if options.library {
        lock(&model).view = View::Library;
    }
    refresh(&ui, &model);
    wire_library(&ui, &model, &search);

    let weak = ui.as_weak();
    let on_search = search.clone();
    ui.on_search(move |query| {
        if let Some(ui) = weak.upgrade() {
            on_search.start(&ui, query.as_str(), false);
        }
    });
    let m = Arc::clone(&model);
    let e = engine.clone();
    ui.on_play_row(move |row| {
        let tracks = lock(&m).shown.clone();
        send(
            &e,
            Command::Play {
                tracks,
                start: usize::try_from(row).unwrap_or(0),
            },
        );
    });
    let e = engine.clone();
    ui.on_toggle_pause(move || send(&e, Command::TogglePause));
    let e = engine.clone();
    ui.on_previous(move || send(&e, Command::Previous));
    let e = engine.clone();
    ui.on_next(move || send(&e, Command::Next));
    // The buttons show the engine's setting, so the next one is read from the window.
    let (weak, e) = (ui.as_weak(), engine.clone());
    ui.on_toggle_shuffle(move || {
        if let Some(ui) = weak.upgrade() {
            send(&e, Command::Shuffle(!ui.get_shuffle()));
        }
    });
    let (weak, e) = (ui.as_weak(), engine.clone());
    ui.on_cycle_repeat(move || {
        if let Some(ui) = weak.upgrade() {
            send(&e, Command::Repeat(next_repeat(ui.get_repeat())));
        }
    });
    let e = engine.clone();
    ui.on_seek(move |position| send(&e, Command::Seek(f64::from(position))));
    let e = engine.clone();
    ui.on_volume_changed(move |volume| send(&e, Command::Volume(f64::from(volume))));

    if let Some(query) = &options.search {
        ui.set_query(query.as_str().into());
        search.start(&ui, query, options.play_first);
    }

    ui.run()?;
    Ok(())
}

/// Starts the engine. A failure is shown in the status line and the window still opens.
fn start_engine(
    ui: &App,
    runtime: &tokio::runtime::Runtime,
    catalog: Option<Catalog>,
    model: &Shared,
) -> Option<Handle> {
    let weak = ui.as_weak();
    let model = Arc::clone(model);
    let on_state = move |state: State| {
        let weak = weak.clone();
        let model = Arc::clone(&model);
        let _ = weak.upgrade_in_event_loop(move |ui| {
            apply_state(&ui, &state);
            lock(&model).playing = state.current.clone();
            show_playing_hearts(&ui, &model);
        });
    };
    match find_tools().and_then(|tools| runtime.block_on(playback::start(tools, catalog, on_state)))
    {
        Ok(handle) => Some(handle),
        Err(error) => {
            ui.set_player_status(first_line(&error).into());
            None
        }
    }
}

/// Shows the engine state. Runs on the main thread.
fn apply_state(ui: &App, state: &State) {
    let (title, artist, id) = match &state.current {
        Some(track) => (
            track.title.as_str(),
            track.artists.as_str(),
            track.video_id.as_str(),
        ),
        None => ("", "", ""),
    };
    ui.set_now_title(title.into());
    ui.set_now_artist(artist.into());
    ui.set_playing_id(id.into());
    ui.set_is_playing(state.playing);
    ui.set_shuffle(state.shuffle);
    ui.set_repeat(match state.repeat {
        Repeat::Off => 0,
        Repeat::All => 1,
        Repeat::One => 2,
    });
    ui.set_elapsed(format_time(state.position_s).into());
    ui.set_total(format_time(state.duration_s).into());
    ui.set_duration_s(state.duration_s as f32);
    if !ui.get_seeking() {
        ui.set_seek_value(state.position_s as f32);
    }
    let status = match &state.error {
        Some(error) => error.clone(),
        None if state.loading => "Loading...".to_string(),
        None => String::new(),
    };
    ui.set_player_status(status.into());
}

/// Search state shared by the callbacks. Searches run on the runtime.
#[derive(Clone)]
struct Search {
    catalog: Result<Catalog, String>,
    runtime: tokio::runtime::Handle,
    /// Number of the newest search. Answers to older searches are dropped.
    latest: Arc<AtomicU64>,
    model: Shared,
    engine: Option<Handle>,
}

impl Search {
    /// Adds every track of a playlist to the library.
    fn import(&self, ui: &App, link: &str) {
        let catalog = match &self.catalog {
            Ok(catalog) => catalog.clone(),
            Err(error) => return ui.set_notice(error.as_str().into()),
        };
        let link = link.to_string();
        {
            let mut model = lock(&self.model);
            // Without the lock the tracks could not be saved; the notice already says why.
            if model.lock.is_some() {
                model.notice = "Importing...".into();
            }
        }
        show_notice(ui, &self.model);
        if lock(&self.model).lock.is_none() {
            return;
        }
        let weak = ui.as_weak();
        let model = Arc::clone(&self.model);
        self.runtime.spawn(async move {
            let found = catalog
                .playlist(&link)
                .await
                .map_err(|error| first_line(&error));
            let _ = weak.upgrade_in_event_loop(move |ui| match found {
                Ok((name, tracks)) => {
                    lock(&model)
                        .change(|library| format!("{name}: {}", added_text(library.add(&tracks))));
                    refresh_if_shown(&ui, &model, View::Library);
                }
                Err(error) => {
                    lock(&model).notice = error;
                    show_notice(&ui, &model);
                }
            });
        });
    }

    /// Starts a search and fills the list with its answer when it is still the newest one.
    /// Must be called on the main thread.
    fn start(&self, ui: &App, query: &str, play_first: bool) {
        let query = query.trim().to_string();
        if query.is_empty() {
            return;
        }
        let catalog = match &self.catalog {
            Ok(catalog) => catalog.clone(),
            Err(error) => {
                ui.set_search_status(error.as_str().into());
                return;
            }
        };
        let id = self.latest.fetch_add(1, Ordering::SeqCst) + 1;
        ui.set_search_status("Searching...".into());
        lock(&self.model).view = View::Results;
        refresh(ui, &self.model);

        let weak = ui.as_weak();
        let latest = Arc::clone(&self.latest);
        let model = Arc::clone(&self.model);
        let engine = self.engine.clone();
        self.runtime.spawn(async move {
            let found = catalog
                .search(&query)
                .await
                .map_err(|error| first_line(&error));
            let _ = weak.upgrade_in_event_loop(move |ui| {
                if latest.load(Ordering::SeqCst) != id {
                    return;
                }
                match found {
                    Ok(tracks) => {
                        ui.set_search_status(if tracks.is_empty() {
                            "No results".into()
                        } else {
                            "".into()
                        });
                        if play_first && !tracks.is_empty() {
                            send(
                                &engine,
                                Command::Play {
                                    tracks: tracks.clone(),
                                    start: 0,
                                },
                            );
                        }
                        lock(&model).results = tracks;
                        refresh_if_shown(&ui, &model, View::Results);
                    }
                    Err(error) => ui.set_search_status(error.into()),
                }
            });
        });
    }
}

#[derive(Clone, Copy, Default, PartialEq)]
enum View {
    #[default]
    Results,
    Library,
}

/// What the window shows and what is saved.
#[derive(Default)]
struct Model {
    view: View,
    results: Vec<Track>,
    /// The rows on screen, in their order.
    shown: Vec<Track>,
    /// The song the engine is on.
    playing: Option<Track>,
    /// The category whose hearts are shown and changed.
    category: String,
    /// Which songs of that category the library shows.
    level: Level,
    sort: Sort,
    library: Library,
    path: PathBuf,
    /// Why the library is not being saved, or the outcome of the last action.
    notice: String,
    /// Held while this instance may write the file. `None` when the file could not be read or
    /// another instance has it; it must not be overwritten then.
    lock: Option<std::fs::File>,
}

type Shared = Arc<Mutex<Model>>;

impl Model {
    fn open(dir: PathBuf) -> Self {
        let path = dir.join("library.json");
        // Locked before reading, so that the copy in memory cannot be stale.
        let lock = store::lock(&path);
        let mut model = Self {
            path,
            category: OVERALL.to_string(),
            ..Self::default()
        };
        match Library::load(&model.path) {
            Ok(library) => {
                model.library = library;
                match lock {
                    Ok(lock) => model.lock = Some(lock),
                    Err(error) => model.notice = format!("Changes are not saved: {error:#}"),
                }
            }
            Err(error) => {
                model.notice = format!("Library not loaded, changes are not saved: {error:#}");
            }
        }
        model
    }

    /// The tracks the table should list.
    fn listed(&self) -> Vec<Track> {
        let (tracks, level) = match self.view {
            View::Results => (&self.results, Level::All),
            View::Library => (&self.library.tracks, self.level),
        };
        table::arrange(&self.library, tracks, &self.category, level, self.sort)
    }

    /// Moves the shown track at `row` one place up (-1) or down (1) in the saved order.
    /// Returns the track, to be selected again once the table is redrawn.
    fn move_row(&mut self, row: usize, step: i32) -> Option<String> {
        if self.view != View::Library || self.sort.column.is_some() {
            return None;
        }
        let other = row.checked_add_signed(step as isize)?;
        let track = self.shown.get(row)?.video_id.clone();
        let neighbour = self.shown.get(other)?.video_id.clone();
        let saved = |id: &str| self.library.tracks.iter().position(|t| t.video_id == id);
        // A rating may have added a row out of its place. Then only the redraw happens, since a
        // move would not be the step the user sees.
        if (saved(&track) < saved(&neighbour)) == (step > 0) {
            self.change(|library| {
                library.move_next_to(&track, &neighbour, step > 0);
                String::new()
            });
        }
        Some(track)
    }

    /// True when another category would list other songs.
    fn listing_follows_hearts(&self) -> bool {
        let filtered = self.view == View::Library && self.level != Level::All;
        filtered || self.sort.column == Some(Column::Hearts)
    }

    /// Rates a song, saving it to the library first when it is not there.
    fn rate(&mut self, track: &Track, hearts: i32) {
        let hearts = u8::try_from(hearts).unwrap_or(0);
        let category = self.category.clone();
        self.change(|library| {
            if hearts > 0 {
                library.add(std::slice::from_ref(track));
            }
            library.set_hearts(&track.video_id, &category, hearts);
            match hearts {
                0 => format!("Cleared the hearts of {}", track.title),
                n => format!("{}: {n} of 5 hearts", track.title),
            }
        });
    }

    fn row(&self, track: &Track) -> Row {
        to_row(track, self.hearts(track))
    }

    fn hearts(&self, track: &Track) -> u8 {
        self.library.hearts(&track.video_id, &self.category)
    }

    fn add_category(&mut self, name: &str) {
        let mut added = None;
        self.change(|library| match library.add_category(name) {
            Ok(name) => {
                let outcome = format!("Added the category {name}");
                added = Some(name);
                outcome
            }
            Err(error) => format!("Not added: {error}"),
        });
        if let Some(name) = added {
            self.category = name;
        }
    }

    fn remove_category(&mut self) {
        let name = self.category.clone();
        if !self.library.can_remove_category(&name) {
            return;
        }
        self.change(|library| {
            library.remove_category(&name);
            format!("Removed the category {name}")
        });
        if !self.library.category_names().contains(&name.as_str()) {
            self.category = OVERALL.to_string();
        }
    }

    /// Changes the library and writes it. Refused while this instance may not write.
    fn change(&mut self, edit: impl FnOnce(&mut Library) -> String) {
        if self.lock.is_none() {
            return;
        }
        let outcome = edit(&mut self.library);
        self.notice = match self.library.save(&self.path) {
            Ok(()) => outcome,
            Err(error) => format!("Not saved: {error:#}"),
        };
    }
}

fn lock(model: &Shared) -> std::sync::MutexGuard<'_, Model> {
    model.lock().expect("model lock")
}

/// Redraws the table from the model.
fn refresh(ui: &App, model: &Shared) {
    let mut model = lock(model);
    model.shown = model.listed();
    let rows: Vec<Row> = model.shown.iter().map(|t| model.row(t)).collect();
    ui.set_view(match model.view {
        View::Results => 0,
        View::Library => 1,
    });
    ui.set_rows(ModelRc::new(VecModel::from(rows)));
    ui.set_selected(-1);
    let sort = model.sort;
    let header = |column: Column, name: &str, plain: &str, reversed: &str| -> slint::SharedString {
        match sort.column {
            Some(c) if c == column && sort.reversed => format!("{name} {reversed}").into(),
            Some(c) if c == column => format!("{name} {plain}").into(),
            _ => name.into(),
        }
    };
    ui.set_title_header(header(Column::Title, "Title", "(A-Z)", "(Z-A)"));
    ui.set_artist_header(header(Column::Artist, "Artist", "(A-Z)", "(Z-A)"));
    ui.set_hearts_header(header(Column::Hearts, "Hearts", "5-1", "1-5"));
    ui.set_custom_order(sort.column.is_none());
    ui.set_notice(model.notice.as_str().into());
}

/// Redraws after `changed` got new tracks. The other view keeps its rows and selection.
fn refresh_if_shown(ui: &App, model: &Shared, changed: View) {
    if lock(model).view == changed {
        refresh(ui, model);
    } else {
        show_notice(ui, model);
    }
}

fn show_playing_hearts(ui: &App, model: &Shared) {
    let model = lock(model);
    let hearts = model.playing.as_ref().map_or(0, |t| model.hearts(t));
    ui.set_now_hearts(hearts.into());
    ui.set_category_removable(model.library.can_remove_category(&model.category));
}

/// Redraws the category chooser and every heart for the chosen category.
fn show_categories(ui: &App, model: &Shared) {
    if lock(model).listing_follows_hearts() {
        refresh(ui, model);
    }
    {
        let model = lock(model);
        let names = model.library.category_names();
        let chosen = names.iter().position(|n| *n == model.category).unwrap_or(0);
        let names: Vec<slint::SharedString> = names.into_iter().map(Into::into).collect();
        ui.set_categories(ModelRc::new(VecModel::from(names)));
        ui.set_category_index(chosen as i32);
        // The rows keep their order, so that the table does not jump.
        let rows = ui.get_rows();
        for (index, track) in model.shown.iter().enumerate() {
            if index < rows.row_count() {
                rows.set_row_data(index, model.row(track));
            }
        }
    }
    show_playing_hearts(ui, model);
    show_notice(ui, model);
}

/// Rates a song and redraws its hearts in place, so that the table does not jump.
fn rate(ui: &App, model: &Shared, track: &Track, hearts: i32) {
    {
        let mut model = lock(model);
        model.rate(track, hearts);
        let rows = ui.get_rows();
        for (index, shown) in model.shown.iter().enumerate() {
            if shown.video_id == track.video_id && index < rows.row_count() {
                rows.set_row_data(index, model.row(shown));
            }
        }
        // A song that this rating brings into the open library's list joins it at its end.
        if model.view == View::Library
            && !model.shown.iter().any(|t| t.video_id == track.video_id)
            && model.listed().iter().any(|t| t.video_id == track.video_id)
            && let Some(rows) = rows.as_any().downcast_ref::<VecModel<Row>>()
        {
            rows.push(model.row(track));
            model.shown.push(track.clone());
        }
    }
    show_playing_hearts(ui, model);
    show_notice(ui, model);
}

fn show_notice(ui: &App, model: &Shared) {
    ui.set_notice(lock(model).notice.as_str().into());
}

fn added_text(added: usize) -> String {
    format!("Added {added} to the library")
}

/// Connects the buttons of the library.
fn wire_library(ui: &App, model: &Shared, search: &Search) {
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_show_view(move |view| {
        let Some(ui) = weak.upgrade() else { return };
        {
            let mut model = lock(&m);
            model.view = if view == 1 {
                View::Library
            } else {
                View::Results
            };
        }
        refresh(&ui, &m);
    });
    show_categories(ui, model);
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_sort(move |column| {
        let Some(ui) = weak.upgrade() else { return };
        let column = match column {
            0 => Column::Title,
            1 => Column::Artist,
            _ => Column::Hearts,
        };
        {
            let mut model = lock(&m);
            model.sort = model.sort.click(column);
        }
        refresh(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_move_selected(move |step| {
        let Some(ui) = weak.upgrade() else { return };
        let Ok(row) = usize::try_from(ui.get_selected()) else {
            return;
        };
        let moved = lock(&m).move_row(row, step);
        if let Some(track) = moved {
            refresh(&ui, &m);
            // The redraw drops a song that no longer passes the level filter.
            let row = lock(&m).shown.iter().position(|t| t.video_id == track);
            ui.set_selected(row.map_or(-1, |r| r as i32));
        }
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_choose_level(move |choice| {
        let Some(ui) = weak.upgrade() else { return };
        lock(&m).level = Level::from_choice(choice);
        refresh(&ui, &m);
    });
    let (weak, m, engine) = (ui.as_weak(), Arc::clone(model), search.engine.clone());
    ui.on_play_all(move || {
        let Some(ui) = weak.upgrade() else { return };
        let tracks = lock(&m).shown.clone();
        if tracks.is_empty() {
            return;
        }
        let start = if ui.get_shuffle() {
            any_below(tracks.len())
        } else {
            0
        };
        send(&engine, Command::Play { tracks, start });
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_choose_category(move |name| {
        let Some(ui) = weak.upgrade() else { return };
        lock(&m).category = name.to_string();
        show_categories(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_add_category(move |name| {
        let Some(ui) = weak.upgrade() else { return };
        let before = lock(&m).library.categories.len();
        lock(&m).add_category(&name);
        if lock(&m).library.categories.len() > before {
            ui.set_new_category("".into());
        }
        show_categories(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_remove_category(move || {
        let Some(ui) = weak.upgrade() else { return };
        lock(&m).remove_category();
        show_categories(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_rate_row(move |row, hearts| {
        let Some(ui) = weak.upgrade() else { return };
        let row = usize::try_from(row).ok();
        let track = row.and_then(|r| lock(&m).shown.get(r).cloned());
        if let Some(track) = track {
            rate(&ui, &m, &track, hearts);
        }
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_rate_playing(move |hearts| {
        let Some(ui) = weak.upgrade() else { return };
        let track = lock(&m).playing.clone();
        if let Some(track) = track {
            rate(&ui, &m, &track, hearts);
        }
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_add_selected(move || {
        let Some(ui) = weak.upgrade() else { return };
        let row = usize::try_from(ui.get_selected()).ok();
        {
            let mut model = lock(&m);
            if let Some(track) = row.and_then(|r| model.shown.get(r).cloned()) {
                model.change(|library| added_text(library.add(&[track])));
            }
        }
        show_notice(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_add_all(move || {
        let Some(ui) = weak.upgrade() else { return };
        {
            let mut model = lock(&m);
            let tracks = model.shown.clone();
            model.change(|library| added_text(library.add(&tracks)));
        }
        show_notice(&ui, &m);
    });
    let (weak, m) = (ui.as_weak(), Arc::clone(model));
    ui.on_remove_selected(move || {
        let Some(ui) = weak.upgrade() else { return };
        let row = usize::try_from(ui.get_selected()).ok();
        {
            let mut model = lock(&m);
            if let Some(track) = row.and_then(|r| model.shown.get(r).cloned()) {
                model.change(|library| {
                    library.remove(&track.video_id);
                    format!("Removed {}", track.title)
                });
            }
        }
        refresh(&ui, &m);
    });
    let (weak, search) = (ui.as_weak(), search.clone());
    ui.on_import_playlist(move |link| {
        if let Some(ui) = weak.upgrade() {
            search.import(&ui, link.as_str());
        }
    });
}

fn to_row(track: &Track, hearts: u8) -> Row {
    Row {
        hearts: hearts.into(),
        id: track.video_id.as_str().into(),
        title: track.title.as_str().into(),
        artist: track.artists.as_str().into(),
        album: track.album.as_deref().unwrap_or_default().into(),
        time: track
            .duration_s
            .map(|s| format_time(f64::from(s)))
            .unwrap_or_default()
            .into(),
    }
}

/// A position below `length`, taken from the clock: enough to pick a first song.
fn any_below(length: usize) -> usize {
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH);
    now.map_or(0, |d| d.subsec_nanos() as usize / 100) % length.max(1)
}

fn send(engine: &Option<Handle>, command: Command) {
    if let Some(handle) = engine {
        handle.send(command);
    }
}

/// Data folder: `$FIVEHEARTS_DATA`, otherwise `%APPDATA%\fivehearts`.
fn data_dir() -> Result<PathBuf> {
    if let Some(dir) = std::env::var_os("FIVEHEARTS_DATA").filter(|dir| !dir.is_empty()) {
        return Ok(PathBuf::from(dir));
    }
    let appdata = std::env::var_os("APPDATA").context("APPDATA is not set")?;
    Ok(PathBuf::from(appdata).join("fivehearts"))
}

fn open_catalog() -> Result<Catalog> {
    Catalog::new(&data_dir()?.join("rustypipe"))
}

/// The first line of an error, for the status line.
fn first_line(error: &anyhow::Error) -> String {
    format!("{error:#}")
        .lines()
        .next()
        .unwrap_or_default()
        .to_string()
}

/// The setting after the one numbered `current` in the window.
fn next_repeat(current: i32) -> Repeat {
    match current {
        0 => Repeat::All,
        1 => Repeat::One,
        _ => Repeat::Off,
    }
}

/// Formats seconds as `m:ss`. Minutes are not wrapped at 60.
fn format_time(seconds: f64) -> String {
    let total = seconds.max(0.0) as u64;
    format!("{}:{:02}", total / 60, total % 60)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_row_added_out_of_place_is_not_moved() {
        let dir = std::env::temp_dir().join(format!("fivehearts-main-move-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let track = |id: &str| Track {
            video_id: id.into(),
            title: id.into(),
            artists: String::new(),
            album: None,
            duration_s: None,
            views: None,
        };
        let order =
            |m: &Model| -> String { m.library.tracks.iter().map(|t| &*t.video_id).collect() };
        let mut model = Model::open(dir.clone());
        model.view = View::Library;
        model.library.add(&[track("a"), track("b"), track("c")]);
        // "a" stands at the end of the table but first in the saved order.
        model.shown = vec![track("b"), track("c"), track("a")];
        assert_eq!(model.move_row(1, 1).as_deref(), Some("c"));
        assert_eq!(order(&model), "abc");
        model.shown = model.listed();
        model.move_row(1, 1);
        assert_eq!(order(&model), "acb");
        drop(model);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_second_instance_reads_the_library_but_cannot_change_it() {
        let dir = std::env::temp_dir().join(format!("fivehearts-main-lock-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let add = |library: &mut Library| {
            library.categories.push("a".into());
            String::new()
        };
        let mut first = Model::open(dir.clone());
        first.change(add);
        let mut second = Model::open(dir.clone());
        assert_eq!(second.library, first.library);
        second.change(add);
        assert_eq!(second.library.categories.len(), 1);
        drop((first, second));
        // The library survives a restart.
        assert_eq!(Model::open(dir.clone()).library.categories, ["a"]);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn rating_saves_the_song_and_the_hearts_survive_a_restart() {
        let dir = std::env::temp_dir().join(format!("fivehearts-main-rate-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let track = Track {
            video_id: "a".into(),
            title: "A".into(),
            artists: String::new(),
            album: None,
            duration_s: None,
            views: None,
        };
        let mut model = Model::open(dir.clone());
        model.rate(&track, 4);
        model.rate(&track, 2);
        assert_eq!(model.row(&track).hearts, 2);
        drop(model);
        let mut model = Model::open(dir.clone());
        assert_eq!(model.library.hearts("a", OVERALL), 2);
        assert_eq!(model.library.tracks.len(), 1);
        model.rate(&track, 0);
        assert_eq!(model.row(&track).hearts, 0);
        assert_eq!(model.library.tracks.len(), 1);
        drop(model);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_new_category_is_chosen_and_rated_apart_from_overall() {
        let dir = std::env::temp_dir().join(format!("fivehearts-main-cat-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let track = Track {
            video_id: "a".into(),
            title: "A".into(),
            artists: String::new(),
            album: None,
            duration_s: None,
            views: None,
        };
        let mut model = Model::open(dir.clone());
        model.rate(&track, 5);
        model.add_category("Calm");
        assert_eq!(model.category, "Calm");
        assert_eq!(model.hearts(&track), 0);
        model.rate(&track, 1);
        model.remove_category();
        assert_eq!(model.category, "Calm");
        model.rate(&track, 0);
        model.remove_category();
        assert_eq!(model.category, OVERALL);
        assert_eq!(model.hearts(&track), 5);
        drop(model);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn format_time_pads_seconds() {
        assert_eq!(format_time(0.0), "0:00");
        assert_eq!(format_time(5.0), "0:05");
        assert_eq!(format_time(65.0), "1:05");
        assert_eq!(format_time(3600.0), "60:00");
    }

    #[test]
    fn format_time_drops_fractions_and_negatives() {
        assert_eq!(format_time(65.9), "1:05");
        assert_eq!(format_time(-1.0), "0:00");
    }

    #[test]
    fn parse_args_reads_all_options() {
        let args = ["--search", "yoasobi", "--play-first", "--volume", "0"]
            .map(String::from)
            .into_iter();
        assert_eq!(
            parse_args(args).unwrap(),
            Options {
                search: Some("yoasobi".into()),
                play_first: true,
                volume: 0.0,
                library: false,
            }
        );
    }

    #[test]
    fn parse_args_rejects_unknown_and_out_of_range() {
        assert!(parse_args(["--nope"].map(String::from).into_iter()).is_err());
        assert!(parse_args(["--volume", "101"].map(String::from).into_iter()).is_err());
    }
}
