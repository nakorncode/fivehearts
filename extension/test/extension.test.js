const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const EXTENSION_DIR = path.join(__dirname, "..");
const MANIFEST_PATH = path.join(EXTENSION_DIR, "manifest.json");
const BUILT_PATH = path.join(EXTENSION_DIR, "fivehearts.js");
const USERSCRIPT_PATH = path.join(
  EXTENSION_DIR,
  "..",
  "userscript",
  "fivehearts.user.js",
);

function readManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
}

test("manifest declares a MV3 content script for YouTube Music", () => {
  const manifest = readManifest();
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "fivehearts");
  assert.equal(manifest.content_scripts.length, 1);
  const [script] = manifest.content_scripts;
  assert.deepEqual(script.matches, ["https://music.youtube.com/*"]);
  assert.deepEqual(script.js, ["fivehearts.js"]);
  assert.equal(script.world, "MAIN");
  assert.equal(script.run_at, "document_idle");
});

test("manifest requests no permissions", () => {
  const manifest = readManifest();
  assert.equal(manifest.permissions, undefined);
  assert.equal(manifest.host_permissions, undefined);
});

test("manifest version equals the userscript @version", () => {
  const manifest = readManifest();
  const userscript = fs.readFileSync(USERSCRIPT_PATH, "utf8");
  const match = userscript.match(/@version\s+(\S+)/);
  assert.ok(match, "userscript header has no @version");
  assert.equal(manifest.version, match[1]);
});

test("extension/fivehearts.js is byte-for-byte the userscript", () => {
  const built = fs.readFileSync(BUILT_PATH);
  const userscript = fs.readFileSync(USERSCRIPT_PATH);
  assert.equal(built.equals(userscript), true);
});
