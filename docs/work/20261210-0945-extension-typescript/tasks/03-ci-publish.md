---
id: 03
status: open
blocked_by: [02]
owns: [.github/workflows, extension/pack.ts, extension/publish.ts, extension/test/pack.test.ts, extension/test/publish.test.ts, extension/README.md, extension/STORE.md, AGENTS.md, README.md]
---

# Store package, CI, publish workflow and guide

## Goal

A zip can be built for the store, CI checks every push, and a tag can publish once the owner adds
credentials.

## Acceptance

- [ ] `npm --prefix extension run check` and `npm --prefix extension run pack` pass.
- [ ] The publish test uses a fake `fetch` and never touches the network.
- [ ] `AGENTS.md` names the new check outside the loom block; the userscript and old extension lines are gone.

## Notes

The request shapes of `publish.ts` come from docs/research/20261210-0945-chrome-web-store-publishing.md.
