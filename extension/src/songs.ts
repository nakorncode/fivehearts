// Reads songs from the data of YouTube Music's own elements. Pure: no page access.

export type Song = { videoId: string; title: string; artist: string; album: string };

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

function runsOf(value: unknown): unknown[] {
  const runs = at(value, "runs");
  return Array.isArray(runs) ? runs : [];
}

function joined(value: unknown): string {
  return runsOf(value).map((run) => text(at(run, "text"))).join("");
}

function pageType(run: unknown): string {
  return text(at(run, "navigationEndpoint", "browseEndpoint", "browseEndpointContextSupportedConfigs", "browseEndpointContextMusicConfig", "pageType"));
}

// A queue entry: its byline reads "Artists • Album • Year", and a video has no album.
export function songFromQueueData(data: unknown): Song | null {
  const videoId = text(at(data, "videoId"));
  if (videoId === "") {
    return null;
  }
  const byline = at(data, "longBylineText");
  const album = runsOf(byline).find((run) => pageType(run) === "MUSIC_PAGE_TYPE_ALBUM");
  return {
    videoId,
    title: joined(at(data, "title")),
    artist: joined(byline).split(" • ")[0]!.trim(),
    album: text(at(album, "text")),
  };
}

// The title of a list row, or "" when its data does not hold one.
export function titleFromListData(data: unknown): string {
  const columns = at(data, "flexColumns");
  return Array.isArray(columns) ? joined(at(columns[0], "musicResponsiveListItemFlexColumnRenderer", "text")) : "";
}
