// Plays chosen songs as YouTube Music's own queue. It rests on undocumented internals of the page.
import { songFromQueueData, type Song } from "./songs.ts";

export type Choice = { videoId: string; loved: number | undefined };
// "given" keeps the order the songs were asked for; "shuffle" puts them in random order.
export type Order = "given" | "shuffle";

export type QueueState = { ids: string[]; selected: number; suggestions: number; nextItemId: unknown };

// What this module needs from the page, so that a test can stand in for it.
export type AppQueue = {
  fetch: (videoIds: string[]) => Promise<unknown[]>;
  start: (videoId: string) => void;
  state: () => QueueState;
  // The video id the player holds.
  playing: () => string;
  dispatch: (action: { type: string; payload: unknown }) => void;
};

// "asked" is the video id that was asked for this entry; the app may answer with another version (a different videoId).
type Entry = Song & { content: unknown; loved: number | undefined; asked: string };

const BATCH = 100;
// Finding one gone song takes about 8 failures; this many with no success between means something else is wrong.
const FAILURES_ALLOWED = 60;

function at(value: unknown, ...keys: string[]): unknown {
  let current = value;
  for (const key of keys) {
    current = current !== null && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined;
  }
  return current;
}

// A queue entry is a song, or a wrapper that holds the song and its video version.
function renderer(content: unknown): unknown {
  return at(content, "playlistPanelVideoRenderer") ?? at(content, "playlistPanelVideoWrapperRenderer", "primaryRenderer", "playlistPanelVideoRenderer");
}

// Fetches queue entries; a failing batch is halved until the ids that cannot load are found.
export async function fetchEntries(app: AppQueue, choices: Choice[]): Promise<{ entries: Entry[]; missing: number }> {
  const entries: Entry[] = [];
  let missing = 0;
  let failures = 0;
  const loved = new Map(choices.map((choice) => [choice.videoId, choice.loved]));

  async function take(ids: string[]): Promise<void> {
    let contents: unknown[];
    try {
      contents = await app.fetch(ids);
      failures = 0;
    } catch {
      failures += 1;
      if (failures > FAILURES_ALLOWED) {
        throw new Error("YouTube Music did not answer. Try again.");
      }
      if (ids.length === 1) {
        missing += 1;
        return;
      }
      const half = Math.ceil(ids.length / 2);
      await take(ids.slice(0, half));
      await take(ids.slice(half));
      return;
    }
    let found = 0;
    const songs = contents.map((content) => songFromQueueData(renderer(content)));
    const answered = new Set(songs.map((song) => song?.videoId));
    for (const [index, content] of contents.entries()) {
      const song = songs[index];
      if (song) {
        found += 1;
        // The app may answer with another version of the song; with one entry per id, the place tells which was asked.
        const dated = loved.has(song.videoId) || contents.length !== ids.length ? song.videoId : ids[index]!;
        // An asked id that no answer carries was answered by the version in its place, even one that was asked for too.
        const asked = contents.length === ids.length && !answered.has(ids[index]!) ? ids[index]! : song.videoId;
        entries.push({ ...song, content, loved: loved.get(dated), asked });
      }
    }
    missing += Math.max(0, ids.length - found);
  }

  for (let start = 0; start < choices.length; start += BATCH) {
    await take(choices.slice(start, start + BATCH).map((choice) => choice.videoId));
  }
  return { entries, missing };
}

// The table decides the order; play only keeps it ("given") or shuffles it.
export function sortEntries<T extends Song>(entries: T[], order: Order, random = Math.random): T[] {
  const result = entries.slice();
  // The caller's order is kept as it is: the entries come in the order they were asked for.
  if (order === "given") {
    return result;
  }
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Starts the first song, waits for the app to build its queue, then puts the rest in place of it.
export async function playEntries(app: AppQueue, entries: Entry[], pause = sleep): Promise<void> {
  const [first, ...rest] = entries;
  if (!first) {
    return;
  }
  app.start(first.videoId);
  let waited = 0;
  // The app's own queue and suggestions may arrive late and would undo an early change. Its selected
  // index can stay stale, so the song is found by its id.
  for (;;) {
    const state = app.state();
    const arrived = app.playing() === first.videoId && state.ids.includes(first.videoId);
    if (arrived && waited >= 2000 && (state.suggestions > 0 || waited >= 5000)) {
      break;
    }
    if (waited >= 10000) {
      throw new Error("The first song did not start.");
    }
    await pause(250);
    waited += 250;
  }
  const { ids, selected } = app.state();
  const current = ids[selected] === first.videoId ? selected : ids.indexOf(first.videoId);
  for (let index = ids.length - 1; index >= 0; index -= 1) {
    if (index !== current) {
      app.dispatch({ type: "REMOVE_ITEM", payload: index });
    }
  }
  if (rest.length > 0) {
    app.dispatch({
      type: "ADD_ITEMS",
      payload: { nextQueueItemId: app.state().nextItemId, index: 1, items: rest.map((entry) => entry.content), shouldAssignIds: true },
    });
  }
  app.dispatch({ type: "SET_INDEX", payload: 0 });
}

// Returns the message to show. onFetched gets the fetched entries once, before they are sorted and played.
export async function playChoices(
  app: AppQueue | null,
  choices: Choice[],
  order: Order,
  onFetched?: (entries: Array<Song & { asked: string }>) => void,
): Promise<string> {
  if (!app) {
    return "YouTube Music has changed; the queue cannot be built.";
  }
  try {
    const { entries, missing } = await fetchEntries(app, choices);
    onFetched?.(entries);
    if (entries.length === 0) {
      return "None of these songs could be loaded.";
    }
    await playEntries(app, sortEntries(entries, order));
    return `Playing ${entries.length} songs` + (missing > 0 ? `, ${missing} could not be loaded` : "");
  } catch (error) {
    return error instanceof Error ? error.message : "The songs could not be played.";
  }
}

type App = Element & { networkManager?: { fetch?: (path: string, body: object) => Promise<unknown> } };
type QueueElement = Element & {
  dispatch?: (action: object) => void;
  queue?: { store?: { store?: { getState?: () => unknown } } };
};

// The page's own objects, or null when they are not there.
export function appQueue(document: Document): AppQueue | null {
  const app = document.querySelector("ytmusic-app") as App | null;
  const queue = document.querySelector("#queue") as QueueElement | null;
  const store = queue?.queue?.store?.store;
  if (typeof app?.networkManager?.fetch !== "function" || typeof queue?.dispatch !== "function" || typeof store?.getState !== "function") {
    return null;
  }
  return {
    fetch: async (videoIds) => {
      const reply = await app.networkManager!.fetch!("music/get_queue", { videoIds });
      const datas = at(reply, "queueDatas");
      return Array.isArray(datas) ? datas.map((data) => at(data, "content")) : [];
    },
    start: (videoId) => {
      const detail = { endpoint: { watchEndpoint: { videoId } } };
      app.dispatchEvent(new CustomEvent("yt-navigate", { bubbles: true, composed: true, detail }));
    },
    state: () => {
      const state = at(store.getState!(), "queue");
      const items = at(state, "items");
      const suggestions = at(state, "automixItems");
      return {
        ids: Array.isArray(items) ? items.map((item) => songFromQueueData(renderer(item))?.videoId ?? "") : [],
        selected: Number(at(state, "selectedItemIndex") ?? -1),
        suggestions: Array.isArray(suggestions) ? suggestions.length : 0,
        nextItemId: at(state, "nextQueueItemId"),
      };
    },
    playing: () => {
      const player = document.getElementById("movie_player") as (HTMLElement & { getVideoData?: () => unknown }) | null;
      return String(at(player?.getVideoData?.(), "video_id") ?? "");
    },
    dispatch: (action) => queue.dispatch!(action),
  };
}
