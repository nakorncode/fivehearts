---
id: 02
status: open
blocked_by: [1]
owns: [extension/src/bridge.ts, extension/src/relay.ts, extension/src/sync.ts, extension/src/syncer.ts, extension/src/library.ts, extension/test/sync.test.ts, extension/test/loved.test.ts, extension/test/details.test.ts, extension/test/build.test.ts, extension/manifest.json, extension/build.ts]
---

# Delete the sync modules; drop the storage permission and the bridge

## Goal

When this task is done, the sync modules and the bridge are gone. The manifest asks for no permission and runs one
content script, for the page. The build makes only the page script.

## Acceptance

- [ ] The bridge, relay, sync and syncer source files and the sync test file are deleted.
- [ ] In the loved tests, every test that calls the merge, the item conversion, the item reading or the library comparison is removed. The test named "a library without dates is unchanged by export and sync" keeps its export assertion and is renamed without the word sync. The test "export and import carry dates, and an import only fills gaps" is unchanged.
- [ ] In the details tests the test named "sync output does not carry the details" is removed. The other tests are unchanged.
- [ ] The build test that declares the relay and the page script now asserts one content script: the page script, for the YouTube Music address, in the page's own world, run at document idle. The test named "built manifest asks for storage and nothing else" asserts that the built manifest has no permissions, and is renamed to match. The test that checks the bridge script is a file is removed. The other build tests are unchanged.
- [ ] The manifest has no permissions key. Its content scripts list holds one entry: the YouTube Music address, the page script, the page's own world, run at document idle.
- [ ] The build script bundles only the page script, with no bridge entry.
- [ ] The comment in the library module that names a sync is reworded without the word sync, and keeps its meaning.
- [ ] `grep -rn "chrome.storage\|relay\|bridge\|syncer\|sync\.ts\|mergeSync\|toItems\|fromItems" extension/src extension/test extension/build.ts extension/manifest.json` prints nothing.
- [ ] `npm --prefix extension run check` passes after this task, and its totals are read from the output file.

## Notes

- Before deleting, grep the source and the tests for each module's name, to confirm that task one left nothing that imports them. If something still does, stop and report it; do not widen this task's owned paths.
- The end-to-end suite is still red after this task, because its tests still look for the sync checkbox. Task three fixes that. Do not run the end-to-end suite here.
- Keep the export and import functions of the library module unchanged. The sync module used the import parser for its own reading, but the export and import functions stay.
- The build empties the output folder before it builds, so a stale bridge script is removed with it.
- Run the test files one at a time while you work, and send each run's output to a file. Run the check once at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Do not commit. The lead commits.
