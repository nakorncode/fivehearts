// Builds the unpacked extension into extension/dist: content.js, bridge.js, manifest.json and icons/.
import { build as bundle } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EXTENSION_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_OUT_DIR = path.join(EXTENSION_DIR, "dist");

export async function build(outDir: string = DEFAULT_OUT_DIR): Promise<void> {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  await bundle({
    entryPoints: [path.join(EXTENSION_DIR, "src", "content.ts"), path.join(EXTENSION_DIR, "src", "bridge.ts")],
    bundle: true,
    format: "iife",
    target: "chrome111",
    charset: "utf8",
    minify: false,
    outdir: outDir,
    logLevel: "silent",
  });

  const source = JSON.parse(fs.readFileSync(path.join(EXTENSION_DIR, "manifest.json"), "utf8")) as Record<string, unknown>;
  const pkg = JSON.parse(fs.readFileSync(path.join(EXTENSION_DIR, "package.json"), "utf8")) as { version: string };
  const manifest = Object.assign({}, source, { version: pkg.version });
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

  fs.cpSync(path.join(EXTENSION_DIR, "icons"), path.join(outDir, "icons"), { recursive: true });
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
}
