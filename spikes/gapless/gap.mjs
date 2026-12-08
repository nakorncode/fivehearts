// Prints the wait at each radio track change in mpv, with prefetch or without.
// Usage: node spikes/gapless/gap.mjs prefetch|baseline
import { execFile, spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { promisify } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";

const execFileAsync = promisify(execFile);
const mode = process.argv[2];
if (mode !== "prefetch" && mode !== "baseline") {
  console.error("usage: node spikes/gapless/gap.mjs prefetch|baseline");
  process.exit(2);
}

const tools = path.resolve(import.meta.dirname, "../../.tools");
const ytdlp = path.join(tools, "yt-dlp.exe");
const pipe = "\\\\.\\pipe\\fivehearts-gap";
const CHANGES = 5;
const STALL_MS = 60_000;
process.env.PATH = `${tools}${path.delimiter}${process.env.PATH}`;

const pending = new Map();
const events = [];
const props = {};
let nextRequest = 1;
let fatal = null;
let mpvExit = null;
let sock = null;

const mpvArgs = [
  "--idle=yes", "--no-config", "--no-video", "--mute=yes",
  `--input-ipc-server=${pipe}`, `--log-file=${path.join(tools, "gap.log")}`,
];
if (mode === "prefetch") {
  mpvArgs.push("--gapless-audio=yes", "--prefetch-playlist=yes");
} else {
  mpvArgs.push("--ytdl-format=bestaudio", `--script-opts=ytdl_hook-ytdl_path=${ytdlp}`, "--prefetch-playlist=no");
}
const mpv = spawn(path.join(tools, "mpv", "mpv.exe"), mpvArgs, { stdio: "ignore", windowsHide: true });
mpv.on("error", (err) => { fatal ??= `mpv failed to start: ${err.message}`; });
mpv.on("exit", (code) => { mpvExit = code ?? "signal"; });

function onLine(line) {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.request_id !== undefined && pending.has(msg.request_id)) {
    pending.get(msg.request_id)(msg);
    pending.delete(msg.request_id);
  } else if (msg.event === "property-change") {
    props[msg.name] = msg.data;
  } else if (msg.event === "end-file" || msg.event === "playback-restart") {
    events.push({ name: msg.event, reason: msg.reason, at: performance.now() });
  }
}

function command(args) {
  const request_id = nextRequest++;
  return new Promise((resolve) => {
    pending.set(request_id, resolve);
    sock.write(JSON.stringify({ command: args, request_id }) + "\n");
  });
}

async function getProp(name) {
  const reply = await command(["get_property", name]);
  return reply.error === "success" ? reply.data : undefined;
}

async function connect() {
  const deadline = Date.now() + 15_000;
  for (;;) {
    const attempt = await new Promise((resolve) => {
      const s = net.connect(pipe);
      s.once("connect", () => resolve(s));
      s.once("error", () => resolve(null));
    });
    if (attempt) return attempt;
    if (Date.now() > deadline) throw new Error("mpv IPC pipe did not open within 15 s");
    await sleep(200);
  }
}

async function waitFor(label, check) {
  const deadline = performance.now() + STALL_MS;
  for (;;) {
    if (fatal) throw new Error(fatal);
    if (mpvExit !== null) throw new Error(`mpv exited (code ${mpvExit}) while waiting for ${label}`);
    const value = check();
    if (value) return value;
    if (performance.now() > deadline) throw new Error(`stall: no ${label} within 60 s`);
    await sleep(50);
  }
}

try {
  sock = await connect();
  sock.setEncoding("utf8");
  let buffer = "";
  sock.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop();
    lines.forEach(onLine);
  });
  sock.on("error", (err) => { fatal ??= `pipe error: ${err.message}`; });
  sock.on("close", () => {
    fatal ??= "mpv closed the IPC pipe";
    for (const resolve of pending.values()) resolve({ error: "closed" });
    pending.clear();
  });

  const ids = (await execFileAsync(ytdlp, [
    "--ignore-config", "--no-warnings", "--flat-playlist", "-I", "1:6", "--print", "id",
    "https://music.youtube.com/watch?v=m9SMT5ipbxk&list=RDAMVMm9SMT5ipbxk",
  ], { env: process.env })).stdout.split(/\r?\n/).filter(Boolean);
  if (ids.length < CHANGES + 1) throw new Error(`need ${CHANGES + 1} track ids, got ${ids.length}`);
  const watch = ids.map((id) => `https://music.youtube.com/watch?v=${id}`);
  const urlOf = async (i) => {
    if (mode === "baseline") return watch[i];
    const out = await execFileAsync(ytdlp, [
      "--ignore-config", "--no-warnings", "-f", "bestaudio",
      "--print", "%(available_at)s %(url)s", watch[i],
    ], { env: process.env });
    const [availableAt, url] = out.stdout.trim().split(" ");
    if (!url) throw new Error(`yt-dlp returned no URL for track ${i + 1}`);
    // The server answers 403 until this time (a few seconds after resolving).
    const wait = Number(availableAt) * 1000 - Date.now();
    if (wait > 0) await sleep(wait + 500);
    return url;
  };

  for (const [i, name] of ["duration", "pause", "playlist-pos", "time-pos"].entries()) {
    await command(["observe_property", i + 1, name]);
  }
  const first = await command(["loadfile", await urlOf(0), "replace"]);
  if (first.error !== "success") throw new Error(`loadfile track 1 failed: ${first.error}`);

  let appended = 1;
  const waits = [];
  for (let c = 0; c < CHANGES; c++) {
    await waitFor(`track ${c + 1} playing`, () =>
      props["playlist-pos"] === c && props.duration > 0 && props.pause === false && props["time-pos"] > 0);
    while (appended < Math.min(c + 2, ids.length)) {
      const reply = await command(["loadfile", await urlOf(appended), "append"]);
      if (reply.error !== "success") throw new Error(`append track ${appended + 1} failed: ${reply.error}`);
      appended++;
    }
    await sleep(5000);
    const duration = await getProp("duration");
    const seekIdx = events.length;
    const seek = await command(["seek", duration - 6, "absolute"]);
    if (seek.error !== "success") throw new Error(`seek failed: ${seek.error}`);
    const end = await waitFor(`end of track ${c + 1}`, () =>
      events.slice(seekIdx).find((e) => e.name === "end-file" && e.reason !== "redirect"));
    if (end.reason !== "eof") throw new Error(`track ${c + 1} ended with reason "${end.reason}"`);
    const endIdx = events.indexOf(end);
    const restart = await waitFor(`playback-restart of track ${c + 2}`, () =>
      events.slice(endIdx + 1).find((e) => e.name === "playback-restart"));
    waits.push(restart.at - end.at);
    const pos = await getProp("playlist-pos");
    if (pos !== c + 1) throw new Error(`expected playlist-pos ${c + 1}, got ${pos}`);
    const t0 = await getProp("time-pos");
    await sleep(2000);
    const t1 = await getProp("time-pos");
    if (typeof t0 !== "number" || typeof t1 !== "number" || !(t1 > t0)) {
      throw new Error(`time-pos did not advance on track ${c + 2}: ${t0} -> ${t1}`);
    }
    console.log(`change ${c + 1}: ${Math.round(waits[c])} ms`);
  }
  const sorted = [...waits].sort((a, b) => a - b);
  console.log(`median (${mode}): ${Math.round(sorted[Math.floor(sorted.length / 2)])} ms`);
} catch (err) {
  console.error(`FAIL (${mode}): ${err.message}`);
  process.exitCode = 1;
} finally {
  if (sock && !sock.destroyed) {
    sock.write(JSON.stringify({ command: ["quit"] }) + "\n");
    await sleep(500);
    sock.destroy();
  }
  if (mpv.exitCode === null && mpv.signalCode === null) mpv.kill();
}
