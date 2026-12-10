// Builds the extension and zips extension/dist into extension/dist-zip/fivehearts-<version>.zip for the store.
import { zipSync, type Zippable } from "fflate";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.ts";

const EXTENSION_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(EXTENSION_DIR, "dist");
const ZIP_DIR = path.join(EXTENSION_DIR, "dist-zip");
const PACKAGE_PATH = path.join(EXTENSION_DIR, "package.json");

export function zipPathFor(version: string): string {
  return path.join(ZIP_DIR, `fivehearts-${version}.zip`);
}

// Returns the file paths under dir, relative to dir, with "/" separators, sorted.
function listFiles(dir: string, prefix = ""): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = prefix + entry.name;
      if (entry.isDirectory()) {
        return listFiles(path.join(dir, entry.name), relative + "/");
      }
      return [relative];
    })
    .sort();
}

export async function pack(): Promise<string> {
  await build();

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_PATH, "utf8")) as { version: string };
  const files: Zippable = {};
  for (const relative of listFiles(DIST_DIR)) {
    files[relative] = fs.readFileSync(path.join(DIST_DIR, relative));
  }

  fs.mkdirSync(ZIP_DIR, { recursive: true });
  const zipPath = zipPathFor(pkg.version);
  fs.writeFileSync(zipPath, zipSync(files, { level: 9 }));
  return zipPath;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await pack());
}
