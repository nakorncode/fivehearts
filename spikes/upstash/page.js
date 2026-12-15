import { createClient, runAllProbes, KEY_PREFIX } from "./lib.js";

const CHANNEL = `${KEY_PREFIX}stream`;
const el = (id) => document.getElementById(id);
let lastResults = [];
let pings = []; // { n, at }
let pingTimer = null;

async function load() {
  const { url = "", token = "" } = await chrome.storage.local.get(["url", "token"]);
  el("url").value = url;
  el("token").value = token;
}

function client() {
  const url = el("url").value.trim();
  const token = el("token").value.trim();
  if (!url || !token) throw new Error("Fill in the REST URL and token first");
  return createClient({ url, token });
}

function line(result) {
  return `${result.ok ? "PASS" : "FAIL"}  ${result.name}  (${result.ms} ms)\n      ${result.detail}`;
}

async function readLog() {
  const { swLog = [] } = await chrome.storage.local.get("swLog");
  return swLog;
}

function fmt(at) {
  return new Date(at).toISOString().slice(11, 23);
}

async function refreshLog() {
  const entries = await readLog();
  el("log").textContent = entries.length
    ? entries.map((e) => `${fmt(e.at)}  ${e.kind}  ${e.detail}`).join("\n")
    : "The service worker log is empty.";
  const got = entries.filter((e) => e.kind === "message" && e.detail.startsWith("ping-")).length;
  el("status").textContent = `Pings sent: ${pings.length}. Pings the service worker received: ${got}.`;
}

el("save").addEventListener("click", async () => {
  await chrome.storage.local.set({ url: el("url").value.trim(), token: el("token").value.trim() });
  el("saved").textContent = "Saved.";
});

el("run").addEventListener("click", async () => {
  el("results").textContent = "Running...";
  try {
    lastResults = await runAllProbes(client());
    el("results").textContent = lastResults.map(line).join("\n");
  } catch (error) {
    el("results").textContent = `Could not run: ${error.message}`;
  }
});

el("listen").addEventListener("click", async () => {
  try {
    const reply = await chrome.runtime.sendMessage({ type: "listen", channel: CHANNEL });
    el("status").textContent = reply?.ok ? "Listener started." : `Listener failed: ${reply?.error}`;
  } catch (error) {
    el("status").textContent = `Listener failed: ${error.message}`;
  }
  await refreshLog();
});

el("ping").addEventListener("click", () => {
  if (pingTimer) return;
  const send = async () => {
    const n = pings.length + 1;
    try {
      await client().publish(CHANNEL, `ping-${n}`);
      pings.push({ n, at: Date.now() });
    } catch (error) {
      el("status").textContent = `Ping ${n} failed: ${error.message}`;
    }
  };
  send();
  pingTimer = setInterval(send, 45000);
});

el("stop").addEventListener("click", async () => {
  clearInterval(pingTimer);
  pingTimer = null;
  try {
    await chrome.runtime.sendMessage({ type: "stop" });
  } catch (error) {
    el("status").textContent = `Stop failed: ${error.message}`;
  }
  await refreshLog();
});

el("refresh").addEventListener("click", refreshLog);

el("clear").addEventListener("click", async () => {
  await chrome.storage.local.remove("swLog");
  pings = [];
  await refreshLog();
});

el("report").addEventListener("click", async () => {
  const entries = await readLog();
  const got = entries.filter((e) => e.kind === "message" && e.detail.startsWith("ping-")).length;
  const starts = entries.filter((e) => e.kind === "worker started").length;
  const ended = entries.filter((e) => e.kind.startsWith("stream")).map((e) => `${fmt(e.at)} ${e.kind} ${e.detail}`.trim());
  const lost = entries.filter((e) => e.kind === "worker started" && e.detail).length;
  el("reportText").value = [
    `Browser: ${navigator.userAgent}`,
    `Origin: ${location.origin}`,
    "",
    "Probes:",
    lastResults.length ? lastResults.map(line).join("\n") : "(not run)",
    "",
    `Pings sent ${pings.length}, received by the service worker ${got}.`,
    `Service worker starts logged: ${starts}; restarts that lost an active stream: ${lost}.`,
    `Stream endings: ${ended.length ? ended.join("; ") : "none"}.`,
    "Upstash dashboard command count before and after (fill in): ",
  ].join("\n");
});

load();
