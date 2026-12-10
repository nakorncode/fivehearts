// Reads songs from the data of YouTube Music's own elements. Pure: no page access.

export type Album = { name: string; browseId: string };

export type Song = {
  videoId: string;
  title: string;
  artist: string;
  album: Album | null;
  duration: number | null;
  plays: number | null;
  year: number | null;
};

type Run = { text: string; pageType: string; browseId: string };

const ALBUM_PAGE = "MUSIC_PAGE_TYPE_ALBUM";
const ARTIST_PAGE = "MUSIC_PAGE_TYPE_ARTIST";

function at(value: unknown, ...keys: string[]): unknown {
  let current = value;
  for (const key of keys) {
    if (current === null || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function runsOf(value: unknown): Run[] {
  const runs = at(value, "runs");
  if (!Array.isArray(runs)) {
    return [];
  }
  return runs.map((run: unknown) => {
    const endpoint = at(run, "navigationEndpoint", "browseEndpoint");
    return {
      text: text(at(run, "text")),
      pageType: text(at(endpoint, "browseEndpointContextSupportedConfigs", "browseEndpointContextMusicConfig", "pageType")),
      browseId: text(at(endpoint, "browseId")),
    };
  });
}

function joined(runs: Run[]): string {
  return runs.map((run) => run.text).join("");
}

// "4:26" or "1:02:03" as seconds; anything else is null.
export function parseDuration(value: string): number | null {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  return Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

const SCALE: Record<string, number> = { K: 1e3, M: 1e6, B: 1e9 };

// "3.7B plays" or "1,234 plays" as a whole number. "views" is another count and gives null.
export function parsePlays(value: string): number | null {
  const match = /^(\d[\d,]*(?:\.\d+)?)\s*([KMB])?\s+plays$/i.exec(value.trim());
  if (!match) {
    return null;
  }
  return Math.round(Number(match[1]!.replaceAll(",", "")) * (SCALE[(match[2] ?? "").toUpperCase()] ?? 1));
}

export function formatPlays(plays: number | null): string {
  return plays === null ? "" : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(plays);
}

function albumIn(runs: Run[]): Album | null {
  const run = runs.find((candidate) => candidate.pageType === ALBUM_PAGE && candidate.browseId !== "");
  return run ? { name: run.text, browseId: run.browseId } : null;
}

// The part of a byline before the first " • " names the artists.
function firstPart(runs: Run[]): string {
  return joined(runs).split(" • ")[0]?.trim() ?? "";
}

// The last part of a song's byline is its year; a video's byline ends in likes.
function yearOf(byline: string): number | null {
  const last = byline.split(" • ").at(-1)?.trim() ?? "";
  return /^(19|20)\d\d$/.test(last) ? Number(last) : null;
}

export function songFromQueueData(data: unknown): Song | null {
  const videoId = text(at(data, "videoId"));
  if (videoId === "") {
    return null;
  }
  const byline = runsOf(at(data, "longBylineText"));
  return {
    videoId,
    title: joined(runsOf(at(data, "title"))),
    artist: firstPart(byline),
    album: albumIn(byline),
    duration: parseDuration(joined(runsOf(at(data, "lengthText")))),
    plays: null,
    year: yearOf(joined(byline)),
  };
}

function columns(data: unknown, key: string, renderer: string): Run[][] {
  const list = at(data, key);
  return Array.isArray(list) ? list.map((column: unknown) => runsOf(at(column, renderer, "text"))) : [];
}

export function songFromListData(data: unknown): Song | null {
  const videoId = text(at(data, "playlistItemData", "videoId"));
  if (videoId === "") {
    return null;
  }
  const flex = columns(data, "flexColumns", "musicResponsiveListItemFlexColumnRenderer");
  const fixed = columns(data, "fixedColumns", "musicResponsiveListItemFixedColumnRenderer");
  // Search rows start the second column with the kind ("Song • Artist • 5M plays").
  let parts = joined(flex[1] ?? []).split(" • ");
  if (parts.length > 1 && (parts[0] === "Song" || parts[0] === "Video")) {
    parts = parts.slice(1);
  }
  // The kind word follows the app's language, so a part with an artist link wins.
  const linked = joined(flex[1] ?? [])
    .split(" • ")
    .find((part) => flex[1]?.some((run) => run.pageType === ARTIST_PAGE && part.includes(run.text)));
  return {
    videoId,
    title: joined(flex[0] ?? []),
    artist: (linked ?? parts[0])?.trim() ?? "",
    album: albumIn(flex.flat()),
    duration: parseDuration(joined(fixed[0] ?? [])),
    // Only a whole column or byline part counts, never the title.
    year: null,
    plays: flex.slice(1).flatMap((runs) => joined(runs).split(" • ")).map(parsePlays).find((value) => value !== null) ?? null,
  };
}
