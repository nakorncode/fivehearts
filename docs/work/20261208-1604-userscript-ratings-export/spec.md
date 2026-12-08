---
id: 20261208-1604-userscript-ratings-export
status: done
created: 2026-12-08T16:04:00+07:00
kind: feature
---

# Export and import the ratings as one JSON file

## Problem

The hearts are kept only in the localStorage of one browser profile for music.youtube.com. Clearing the site's data, or using another browser, loses every rating. The owner needs a backup file, and a way to load it back.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The bottom panel gets two buttons, "Export ratings" and "Import ratings" | They sit with the other controls | assistant |
| D2 | Export writes one file named `fivehearts-ratings.json` with `version` 1, the `categories` list and the `ratings` map, as stored. The browser saves it | The stored shape already fits an export (R18 D2), so nothing is converted | assistant |
| D3 | Import reads one chosen `.json` file. A file that is not valid JSON, or does not have the stored shape, is refused with an alert and changes nothing | A wrong file must not change the library | assistant |
| D4 | Import merges. A new category name is added with the rules of a new category. A rating already set here is kept; a song or category not rated here takes the imported value | Replacing would delete ratings that the file does not hold; merging deletes nothing here | proposed: the owner has not chosen between merge and replace; merge is the choice that deletes nothing |
| D5 | The export, the import check and the merge are pure functions tested in node. The page code only reads and writes the file | Tests run without a browser | assistant |

Withdrawn: replacing the library on import (it deletes ratings the file does not hold); sync between devices (R17).

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, including new tests for the export text, the import check and the merge (a rating already set is kept; a new category is added; a bad file is refused)
- [x] Browser, on the playlist page: "Export ratings" builds a file whose ratings equal the library (checked by capturing the download in the page, not by saving a file); "Import ratings" with a file holding one new rating shows that rating on its row
- [x] `node extension/build.js` runs, and `node --test extension/test/extension.test.js` passes
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Sync between devices (R17)
- Replacing the library on import
- Exporting anything other than the library

## Technical shape

Three pure functions in `userscript/fivehearts.user.js`, exported through `module.exports`: `exportText(library)` returns the JSON text, `parseImport(text)` returns `{ library, error }`, and `mergeLibrary(local, imported)` returns `{ library }`. The page code adds two buttons and a hidden file input, saves the export through a Blob link, and reads the import through FileReader. `extension/fivehearts.js` is rebuilt.

## Risks and unverified facts

- The export is a real browser download. The browser check captures the link in the page, so no file is saved on the owner's machine.
- Merge keeps this browser's rating when both sides rated a song in the same category, so a rating in the file does not replace a different one here. The owner may prefer the file to win; that is a one-line change.
- The file picker was not tried by hand; the browser check sets the file on the input in the page.

## Provenance

- docs/work/20261208-1512-userscript-current-hearts (R18 D2: the stored shape)
- docs/work/20261208-1532-userscript-categories (R20: the category rules)
- docs/ROADMAP.md (R15)
