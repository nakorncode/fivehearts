---
id: 04
status: done
blocked_by: [2]
owns: [extension/README.md, extension/STORE.md, GLOSSARY.md]
---

# Update the README, the store text and the glossary

## Goal

When this task is done, the README, the store text and the glossary describe the extension without browser sync and
without the storage permission. The owner is the only one who moves ratings, with the export and import files.

## Acceptance

- [x] The README drops the two list items that name the sync modules and the bridge. No sentence in it says the extension syncs.
- [x] The store text replaces the paragraph about turning sync on and the storage permission with a paragraph that says: the ratings stay in the browser, in this site's storage; nothing is sent to the developer or to any other service; the user can save the ratings to a file and load them again.
- [x] The glossary drops the term for the browser's synced storage. The entry for song details no longer says "never synced"; it says "Kept on each device." and keeps its other words.
- [x] `grep -in "sync" extension/README.md extension/STORE.md GLOSSARY.md` prints no line that still describes a sync feature.

## Notes

- Owner: the lead. The lead edits these files directly; no subagent.
- No check covers these Markdown files. The lead reads each edited line and says so in the report.
- Keep the store text in English and in its present structure. Change only the paragraph about sync and the storage permission.
- Closed: the lead read each edited line. The grep for "sync" in the three files prints nothing. No check covers these files.
