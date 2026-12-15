import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../build.ts";

const EXTENSION_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGE_PATH = path.join(EXTENSION_DIR, "package.json");
const ICON_SIZES = [16, 48, 128];

type BuiltManifest = {
  manifest_version: number;
  name: string;
  version: string;
  minimum_chrome_version: string;
  icons: Record<string, string>;
  permissions?: unknown;
  host_permissions?: unknown;
  background?: { service_worker: string };
  options_page?: string;
  content_scripts: Array<{ matches: string[]; js: string[]; world?: string; all_frames?: boolean; run_at: string }>;
};

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-build-"));

before(async () => {
  await build(outDir);
});

after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

function readBuiltManifest(): BuiltManifest {
  return JSON.parse(fs.readFileSync(path.join(outDir, "manifest.json"), "utf8")) as BuiltManifest;
}

function pngSize(file: string): { width: number; height: number } {
  const bytes = fs.readFileSync(file);
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(bytes.subarray(12, 16).toString("latin1"), "IHDR");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test("built manifest declares the page script and the relay for YouTube Music only", () => {
  const manifest = readBuiltManifest();
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "fivehearts");
  assert.equal(manifest.content_scripts.length, 2);
  const [page, relay] = manifest.content_scripts;
  assert.deepEqual(page!.matches, ["https://music.youtube.com/*"]);
  assert.deepEqual(page!.js, ["content.js"]);
  assert.equal(page!.world, "MAIN");
  assert.equal(page!.run_at, "document_idle");
  assert.deepEqual(relay!.matches, ["https://music.youtube.com/*"]);
  assert.deepEqual(relay!.js, ["relay.js"]);
  assert.equal(relay!.world, "ISOLATED");
  assert.notEqual(relay!.all_frames, true);
  assert.equal(relay!.run_at, "document_start");
});

test("built manifest asks for the storage permission and the Upstash host only", () => {
  const manifest = readBuiltManifest();
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.deepEqual(manifest.host_permissions, ["https://*.upstash.io/*"]);
});

test("built manifest names the service worker and the options page", () => {
  const manifest = readBuiltManifest();
  assert.deepEqual(manifest.background, { service_worker: "background.js" });
  assert.equal(manifest.options_page, "options.html");
});

test("built manifest version equals the package.json version", () => {
  const manifest = readBuiltManifest();
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8")) as { version: string };
  assert.equal(manifest.version, pkg.version);
});

test("built manifest names Chrome 111 as the minimum and lists the icons", () => {
  const manifest = readBuiltManifest();
  assert.equal(manifest.minimum_chrome_version, "111");
  assert.deepEqual(manifest.icons, {
    "16": "icons/16.png",
    "48": "icons/48.png",
    "128": "icons/128.png",
  });
});

test("build writes the page, relay, worker and options scripts and the options page", () => {
  for (const file of ["content.js", "relay.js", "background.js", "options.js", "options.html"]) {
    assert.ok(fs.statSync(path.join(outDir, file)).isFile(), `${file} is missing`);
  }
});

test("the page bundle holds no Authorization header and no Upstash host", () => {
  const page = fs.readFileSync(path.join(outDir, "content.js"), "utf8");
  assert.ok(!page.includes("Authorization"));
  assert.ok(!page.includes("upstash.io"));
  assert.ok(!page.includes("fivehearts.cloud.v1"));
});

test("build writes content.js and icons of the right PNG sizes", () => {
  assert.ok(fs.statSync(path.join(outDir, "content.js")).isFile());
  for (const size of ICON_SIZES) {
    const file = path.join(outDir, "icons", size + ".png");
    assert.deepEqual(pngSize(file), { width: size, height: size });
  }
});
