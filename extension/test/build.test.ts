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
  content_scripts: Array<{ matches: string[]; js: string[]; world: string; run_at: string }>;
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

test("built manifest declares the relay and the page script for YouTube Music only", () => {
  const manifest = readBuiltManifest();
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "fivehearts");
  assert.equal(manifest.content_scripts.length, 2);
  const [relay, page] = manifest.content_scripts;
  for (const script of manifest.content_scripts) {
    assert.deepEqual(script.matches, ["https://music.youtube.com/*"]);
  }
  assert.deepEqual(relay!.js, ["bridge.js"]);
  assert.equal(relay!.world, undefined);
  assert.equal(relay!.run_at, "document_start");
  assert.deepEqual(page!.js, ["content.js"]);
  assert.equal(page!.world, "MAIN");
  assert.equal(page!.run_at, "document_idle");
});

test("built manifest asks for storage and nothing else", () => {
  const manifest = readBuiltManifest();
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.equal(manifest.host_permissions, undefined);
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

test("build writes content.js and icons of the right PNG sizes", () => {
  assert.ok(fs.statSync(path.join(outDir, "content.js")).isFile());
  assert.ok(fs.statSync(path.join(outDir, "bridge.js")).isFile());
  for (const size of ICON_SIZES) {
    const file = path.join(outDir, "icons", size + ".png");
    assert.deepEqual(pngSize(file), { width: size, height: size });
  }
});
