import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The guard reads only the source folder; the test folder is never scanned.
const EXTENSION_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(EXTENSION_DIR, "src");
const TEST_DIR = path.join(EXTENSION_DIR, "test");

const FORBIDDEN = [
  "innerHTML",
  "insertAdjacentHTML",
  "outerHTML",
  "dangerouslySetInnerHTML",
  "createContextualFragment",
  "eval(",
  "new Function",
];

type Hit = { file: string; line: number; term: string };
type ScanResult = { scanned: string[]; hits: Hit[] };

// Walks the folder recursively and reports every line of every .ts file that contains a forbidden term.
export function scanFolder(folder: string): ScanResult {
  const scanned: string[] = [];
  const hits: Hit[] = [];
  const pending = [folder];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(full);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith(".ts")) {
        continue;
      }
      scanned.push(full);
      const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
      lines.forEach((text, index) => {
        for (const term of FORBIDDEN) {
          if (text.includes(term)) {
            hits.push({ file: full, line: index + 1, term });
          }
        }
      });
    }
  }
  return { scanned: scanned.sort(), hits };
}

describe("no HTML strings in the source", () => {
  test("the real source folder has no forbidden term", () => {
    const result = scanFolder(SOURCE_DIR);
    assert.ok(result.scanned.length > 0, "the scan must read some source files");
    assert.deepEqual(result.hits, []);
  });

  test("a sample file with an innerHTML assignment is reported, and a clean file is not", () => {
    const sample = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-guard-"));
    try {
      const bad = path.join(sample, "bad.ts");
      const clean = path.join(sample, "clean.ts");
      fs.writeFileSync(bad, 'export const a = 1;\nelement.innerHTML = "<b>x</b>";\n');
      fs.writeFileSync(clean, "export const b = 2;\nelement.textContent = 'x';\n");
      const result = scanFolder(sample);
      assert.deepEqual(result.hits, [{ file: bad, line: 2, term: "innerHTML" }]);
    } finally {
      fs.rmSync(sample, { recursive: true, force: true });
    }
  });

  test("the scan never reads the test folder", () => {
    const sample = fs.mkdtempSync(path.join(os.tmpdir(), "fivehearts-guard-"));
    try {
      fs.mkdirSync(path.join(sample, "src"));
      fs.mkdirSync(path.join(sample, "test"));
      fs.writeFileSync(path.join(sample, "src", "ok.ts"), "export const c = 3;\n");
      fs.writeFileSync(path.join(sample, "test", "bad.ts"), 'el.innerHTML = "<i>y</i>";\n');
      const result = scanFolder(path.join(sample, "src"));
      assert.deepEqual(result.hits, []);
      assert.deepEqual(result.scanned, [path.join(sample, "src", "ok.ts")]);
    } finally {
      fs.rmSync(sample, { recursive: true, force: true });
    }
    const real = scanFolder(SOURCE_DIR);
    for (const file of real.scanned) {
      assert.ok(!file.startsWith(TEST_DIR + path.sep), `the scan read a test file: ${file}`);
    }
  });
});
