---
id: 01
status: open
blocked_by: []
owns: [extension/package.json, extension/package-lock.json]
---

# Add Preact and Preact Signals as runtime dependencies

## Goal

The two framework packages are installed at the exact versions in the spec's D2 and listed as runtime dependencies. No
source code uses them yet.

## Acceptance

- [ ] The extension's package file lists `preact` at `11.3.0` and `@preact/signals` at `2.12.0` under `dependencies`, with exact versions (no caret).
- [ ] The lock file is updated by the install, and nothing else in the package file changes.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.
- [ ] The gzipped size of the built content script is recorded in the task notes, as the baseline before any framework code is used.

## Notes

- Install with `npm --prefix extension install --save-exact preact@11.3.0 @preact/signals@2.12.0`. The packages must end
  up under `dependencies`, not `devDependencies`.
- Baseline size: run `npm --prefix extension run build`, then in the extension folder run
  `node -e "const z=require('zlib'),f=require('fs');console.log(z.gzipSync(f.readFileSync('dist/content.js')).length)"`
  and record the number.
- Do not import the packages anywhere in this task.
- Run the check once at the end, in the foreground, with a 600000 ms timeout. Send its output to a file in
  C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad and read the totals from that file.
