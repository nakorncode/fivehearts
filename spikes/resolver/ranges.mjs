// Compares range requests on a rustypipe address and on a yt-dlp address.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const repo = "G:/NakornCode/git/fivehearts";
const env = { ...process.env, PATH: `${repo}/.tools;${process.env.PATH}` };
async function probe(label, url, headers = {}) {
  const out = [];
  for (const range of ["0-1000", "0-1048575", "1048576-2097151", "2097152-", "0-"]) {
    const response = await fetch(url, { headers: { ...headers, Range: `bytes=${range}` } });
    const size = response.ok ? (await response.arrayBuffer()).byteLength : 0;
    out.push(`${range}=${response.status}/${size}`);
  }
  console.log(label, new URL(url).searchParams.get("c"), out.join("  "));
}
await probe("rustypipe", readFileSync(`${repo}/spikes/resolver/target/rustypipe-storage/first-url.txt`, "utf8"));
const info = JSON.parse(execFileSync(`${repo}/.tools/yt-dlp.exe`,
  ["--ignore-config", "--no-warnings", "-f", "bestaudio", "-J", "https://music.youtube.com/watch?v=xhgYtfanNLA"],
  { env, maxBuffer: 1 << 26 }));
await new Promise((resolve) => setTimeout(resolve, Math.max(0, info.available_at * 1000 - Date.now()) + 1000));
await probe("yt-dlp   ", info.url, info.http_headers);
