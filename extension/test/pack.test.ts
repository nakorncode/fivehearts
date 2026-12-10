import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "fflate";
import { pack } from "../pack.ts";

const EXTENSION_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGE_PATH = path.join(EXTENSION_DIR, "package.json");

test("pack writes the zip under extension/dist-zip named after the version", async () => {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8")) as { version: string };
  const zipPath = await pack();
  assert.equal(path.dirname(zipPath), path.join(EXTENSION_DIR, "dist-zip"));
  assert.equal(path.basename(zipPath), `fivehearts-${pkg.version}.zip`);
  assert.ok(fs.statSync(zipPath).isFile());
});

test("pack puts the manifest and the built files at the zip root", async () => {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8")) as { version: string };
  const zipPath = await pack();
  const entries = unzipSync(new Uint8Array(fs.readFileSync(zipPath)));
  const names = Object.keys(entries);

  assert.ok(names.includes("manifest.json"));
  assert.ok(names.includes("content.js"));
  assert.ok(names.includes("icons/128.png"));
  assert.deepEqual(
    names.filter((name) => name.startsWith("dist/") || name.includes("\\")),
    [],
  );

  const manifest = JSON.parse(new TextDecoder().decode(entries["manifest.json"])) as { version: string };
  assert.equal(manifest.version, pkg.version);
});
