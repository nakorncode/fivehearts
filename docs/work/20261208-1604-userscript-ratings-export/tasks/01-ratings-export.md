---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js, extension/fivehearts.js]
---

# Export and import the ratings as one JSON file

## Goal

The ratings can be saved to one JSON file and loaded back, merging into the library without deleting a rating.

## Acceptance

- [ ] `exportText(library)` returns the JSON text of `{ version: 1, categories, ratings }` from the library
- [ ] `parseImport(text)` returns `{ library, error }`: error is set for invalid JSON, a non-object, a version above 1, a category list that is not all non-empty strings, or a ratings value that is not an object
- [ ] `mergeLibrary(local, imported)` returns `{ library }`: new categories are added with the rules of `addCategory` (trimmed, 1 to 30 characters, no duplicate ignoring case); a rating already set in `local` is kept; a song or category unrated in `local` takes the imported value; the arguments are not changed
- [ ] The buttons "Export ratings" and "Import ratings", and a hidden file input accepting `.json`, sit in the bottom panel. "Export ratings" builds the file `fivehearts-ratings.json` and clicks a link with a Blob URL. "Import ratings" reads the chosen file with FileReader, shows an alert and changes nothing for a bad file, and refreshes the bar and the rows otherwise
- [ ] New tests in `userscript/test/fivehearts.test.js` cover the three functions, and the existing 28 tests still pass
- [ ] `node extension/build.js` runs, and `node --test extension/test/extension.test.js` passes
- [ ] `node --check userscript/fivehearts.user.js` passes

## Notes

Use Node built-ins only. Write in English, with no emoji in code or files. Export the three functions through `module.exports` like the others. The page code must still run only when `document` exists. Keep every merge rule in `mergeLibrary`, not in the page code. Reuse `isPlainObject` and `isCategoryList` for the shape checks; do not change `load`. Run each check once, with its output sent to `target/r15-*.log`, and record in this file what each showed.
