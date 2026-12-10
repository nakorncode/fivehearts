---
id: 20261210-0945-extension-typescript
status: active
created: 2026-12-10T09:45+07:00
kind: chore
---

# The extension is built from TypeScript, checked in CI and ready for the Chrome Web Store

## Problem

The product is one plain JavaScript userscript that is copied by hand into the extension folder. It has
no type check, no real build, no CI and nothing that produces a store package or publishes it.

The stack decision requires TypeScript, and the vision requires publishing to the Chrome Web Store.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | All product code, tests and build scripts are TypeScript, with no UI framework. | Owner's stack. | docs/decisions/20261210-0935-stack.md |
| D2 | The userscript is removed. The extension is the only product. | The vision says browser extension only; two copies would drift. | assistant |
| D3 | The extension is one self-contained Node project in its own folder, and its loadable output is a `dist` folder inside it. | The root source folder belongs to the old Rust player. | assistant |
| D4 | The compiler checks types, esbuild bundles one content script, and Node's own test runner runs the TypeScript tests. | Smallest tool set; Node 22.18 or later runs TypeScript directly. | assistant |
| D5 | Behaviour and stored data do not change: same storage keys, same controls, same page world. | A move of language must not lose ratings. | assistant |
| D6 | A test loads the built script into a simulated page and rates a song. | The old tests cover only pure functions, and the page code is rewritten in types. | assistant |
| D7 | The package version in the project manifest is the only version, and the build writes it into the extension manifest. | One place to change. | assistant |
| D8 | CI and publishing use GitHub Actions. Publishing runs only on a version tag or by hand, and does nothing without the owner's credentials. | The owner pushes to nowhere yet; GitHub is the assumed host. | proposed by assistant |
| D9 | The icons are simple placeholder hearts. | The store requires an icon; the owner may replace it. | noted by assistant |

Withdrawn: keeping the userscript beside the extension; a UI framework; a bundler plugin for extensions.

## Acceptance

- [ ] `npm --prefix extension run check` passes: type check, build and tests.
- [ ] The tracked product code holds no JavaScript source file.
- [ ] Every case of the old userscript tests exists as a TypeScript test and passes.
- [ ] The built script, loaded into a simulated page, shows heart controls and stores a rating under the old storage key.
- [ ] `npm --prefix extension run pack` writes one zip with the manifest at its root, the content script and the icons.
- [ ] A workflow runs the check on every push and pull request.
- [ ] A publish workflow uploads the zip and submits it, and stops with a clear message when a credential is missing. A test covers its requests with a fake network.
- [ ] A guide tells the owner every step that only they can do to publish.

## Out of scope

- The table view, heart presets, sync and every other feature of the vision.
- The plays label work item, which waits and is re-planned after this.
- Pushing, creating a remote, creating a store account or publishing.
- The Rust code and its checks.

## Technical shape

The pure library functions and the page code become two modules with a small entry module that starts the
page. The build, pack and publish scripts export their steps so that tests can call them without a network.

## Registration points

- The checks section of the instruction file, and its README pointers: task 03.
- The managed block of the instruction file: not touched.
- Ignore list: task 01.

## Risks and unverified facts

- Behaviour on the live site is not checked by this work. The owner loads the built folder and tries it.
- An unpacked copy loaded from the old folder stops working; it must be loaded again from the output folder.
- CI has never run, because the repository has no remote.

## Provenance

- docs/decisions/20261210-0935-stack.md, docs/VISION.md
- docs/research/20261210-0945-chrome-web-store-publishing.md
