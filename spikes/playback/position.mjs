// Prints the playback position of the running target, to prove the memory sample was taken while playing.
import net from "node:net";

const target = process.argv[2];

function fromMpv() {
  return new Promise((resolve, reject) => {
    const pipe = net.connect("\\\\.\\pipe\\fivehearts-spike");
    const wanted = ["time-pos", "media-title", "playlist-count", "playlist-pos"];
    const result = {};
    let buffer = "";
    pipe.on("error", reject);
    pipe.on("connect", () => {
      wanted.forEach((name, id) => {
        pipe.write(JSON.stringify({ command: ["get_property", name], request_id: id + 1 }) + "\n");
      });
    });
    pipe.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const message = JSON.parse(line);
        if (message.request_id) result[wanted[message.request_id - 1]] = message.data;
      }
      if (Object.keys(result).length === wanted.length) {
        pipe.end();
        resolve(result);
      }
    });
  });
}

async function fromEdge() {
  const pages = await (await fetch("http://127.0.0.1:9333/json")).json();
  const page = pages.find((p) => p.type === "page" && p.url.includes("music.youtube.com"));
  if (!page) return { error: "no YouTube Music page", urls: pages.map((p) => p.url) };
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  const expression = `(() => {
    const v = document.querySelector("video");
    return JSON.stringify({ time: v?.currentTime, paused: v?.paused, title: document.title });
  })()`;
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression } }));
  const reply = await new Promise((resolve) => {
    socket.addEventListener("message", (event) => resolve(JSON.parse(event.data)), { once: true });
  });
  socket.close();
  return JSON.parse(reply.result.result.value);
}

console.log("playback:", JSON.stringify(await (target === "mpv" ? fromMpv() : fromEdge())));
