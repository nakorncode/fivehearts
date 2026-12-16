// The playlist page that the extension tests and the sync tests load: a stand-in for YouTube Music with three songs.
import { queueData } from "../test/fixtures.ts";

// A playlist page, where song rows and queue items get their rating groups. The home page gets none.
export const PLAYLIST_URL = "https://music.youtube.com/playlist?list=PLfivehearts";
export const SONGS = [
  queueData("aaaaaaaaaaa", "Sparkle", "RADWIMPS", "Your Name", "8:54"),
  queueData("bbbbbbbbbbb", "前前前世", "RADWIMPS", "Your Name", "4:46"),
  queueData("ccccccccccc", "เพลงทดสอบ", "A & B", "X", "3:00"),
];
export const FIXTURE = `<!doctype html><meta charset="utf-8"><style>ytmusic-player-bar{position:fixed;left:0;right:0;bottom:0;display:block;height:72px;background:#121212}ytmusic-player-bar svg,ytmusic-responsive-list-item-renderer svg{width:8px;height:8px}ytmusic-responsive-list-item-renderer{display:flex;align-items:center;width:600px}.fixed-columns{display:flex;align-items:center;margin-left:auto;position:relative}.fixed-column{width:80px}.fixed-column.selection{width:24px}yt-checkbox-renderer{position:absolute;right:0;height:24px;background:#888;visibility:hidden}ytmusic-responsive-list-item-renderer:hover yt-checkbox-renderer{visibility:visible}ytmusic-responsive-list-item-renderer:hover div.fixed-column{opacity:0}</style><body style="background:#030303;color:#fff">
<ytmusic-app></ytmusic-app><ytmusic-player-bar><ytmusic-like-button-renderer></ytmusic-like-button-renderer><ytmusic-dislike-button-renderer></ytmusic-dislike-button-renderer></ytmusic-player-bar><ytmusic-player-queue id="queue"></ytmusic-player-queue>
${SONGS.map(() => "<ytmusic-player-queue-item></ytmusic-player-queue-item>").join("")}
<div id="movie_player"></div>
<script>const songs=${JSON.stringify(SONGS).replaceAll("<", "\\u003c")};
document.querySelectorAll("ytmusic-player-queue-item").forEach((node, index) => (node.data = songs[index]));
// A song row, as a playlist page lists them: a watch link inside its title column. The page gives it a rating group off the home page.
const row = document.createElement("ytmusic-responsive-list-item-renderer");
const titleColumn = document.createElement("div");
titleColumn.className = "title-column";
const titleLink = document.createElement("a");
titleLink.setAttribute("href", "/watch?v=" + songs[2].videoId);
const titleText = document.createElement("yt-formatted-string");
titleText.textContent = "Playlist song";
titleLink.append(titleText);
titleColumn.append(titleLink);
row.append(titleColumn);
// YouTube Music's fixed columns: the duration, and a selection checkbox at the right edge that shows only on hover.
const fixedColumns = document.createElement("div");
fixedColumns.className = "fixed-columns";
const duration = document.createElement("div");
duration.className = "fixed-column";
duration.textContent = "3:20";
const selection = document.createElement("yt-checkbox-renderer");
selection.className = "fixed-column selection";
fixedColumns.append(duration, selection);
row.append(fixedColumns);
document.body.append(row);
// Stand-ins for the app's own queue.
const entry = (data) => ({ playlistPanelVideoRenderer: data });
const state = { items: [], selectedItemIndex: -1, automixItems: [], nextQueueItemId: 1 };
const app = document.querySelector("ytmusic-app");
app.networkManager = { fetch: async (_path, { videoIds }) => ({ queueDatas: videoIds.map((id) => ({ content: entry(songs.find((song) => song.videoId === id)) })) }) };
app.addEventListener("yt-navigate", (event) => {
  const id = event.detail.endpoint.watchEndpoint.videoId;
  document.getElementById("movie_player").getVideoData = () => ({ video_id: id });
  Object.assign(state, { items: [entry(songs.find((song) => song.videoId === id))], selectedItemIndex: 0, automixItems: [{}] });
});
const queue = document.getElementById("queue");
queue.queue = { store: { store: { getState: () => ({ queue: state }) } } };
queue.dispatch = ({ type, payload }) => {
  if (type === "REMOVE_ITEM") state.items.splice(payload, 1);
  if (type === "ADD_ITEMS") state.items.splice(payload.index, 0, ...payload.items);
  if (type === "SET_INDEX") state.selectedItemIndex = payload;
};
window.queuedIds = () => state.items.map((item) => item.playlistPanelVideoRenderer.videoId);</script>`;
