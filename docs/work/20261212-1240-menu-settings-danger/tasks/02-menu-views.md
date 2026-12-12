---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/menu-panel.ts, extension/src/menu.ts, extension/src/page.ts, extension/test/menu-panel.test.ts, extension/test/menu.test.ts]
---

# Draw the Settings and Danger views and wire the reset

## Goal

The menu has three views: main, Settings and Danger. Export ratings and Import ratings sit in Settings. Danger holds
Reset everything, which the page runs after a confirm dialog, unless sync is on.

## Acceptance

- [x] The main view lists Show songs, Categories, + Create category, Settings ›, Danger › and the sync checkbox and status. It lists no Export ratings and no Import ratings.
- [x] Settings › opens the Settings view: a Back button, Export ratings and Import ratings. Export calls the export callback, Import calls the import callback, and Back returns to main.
- [x] Danger › opens the Danger view: a Back button, the title Danger zone, a note that says what is deleted and that the synced copy stays, a Reset everything button, and the status line.
- [x] Reset everything is disabled when `resetAllowed` is false, and then the note Turn off Sync with browser account first. is shown.
- [x] Clicking Reset everything calls the reset callback of the panel, and the controller passes it to the host's `resetEverything`.
- [x] `resetEverything` in the page refuses while sync is on, sets the status to Turn off Sync with browser account first., and does nothing else.
- [x] With sync off, `resetEverything` asks with `window.confirm`; on Cancel it changes nothing; on OK it calls `clearDevice` on the storage, sets the library to an empty one, the details to an empty map, the category to overall, sets the status to Everything on this device was deleted., and redraws.
- [x] The controller sets the view to main every time it opens or closes the panel.
- [x] `npm --prefix extension run check` exits 0 with every test passing. Read its totals from its output file.

## Notes

- Read `extension/src/menu-panel.ts`, `extension/src/menu.ts` and `extension/src/page.ts` in full before you change them. The panel is a function component `menuPanel(props)` built with `h()` calls, and the controller is `createMenu(host)`.
- In `menu-panel.ts`, add `export type PanelView = "main" | "settings" | "danger";` and three props to `MenuPanelProps`: `view: PanelView`, `resetAllowed: boolean`, `onView: (view: PanelView) => void`, and `onReset: () => void`. Keep every existing prop.
- Main view: keep Show songs ›, the hr, the Categories title, the category lines, + Create category and the hr. Then add two buttons, `className: "fivehearts-item fivehearts-to-settings"` with text `Settings ›`, and `className: "fivehearts-item fivehearts-to-danger"` with text `Danger ›`. Each calls `props.onView`. Then keep the hr, the sync label and the status span with class `fivehearts-sync-status`. Remove the Export and Import buttons from this view.
- Settings view: a Back button with `className: "fivehearts-item fivehearts-back"` and text `‹ Back` that calls `props.onView("main")`. Then a title `Settings`, the Export button (keep its class `fivehearts-item fivehearts-export` and text `Export ratings`), the Import button (keep `fivehearts-item fivehearts-import` and text `Import ratings`), and the status span.
- Danger view: a Back button, a title `Danger zone`, a note div with class `fivehearts-note` and this text: `Deletes every rating, category, song detail and loved date on this device. The browser's synced copy stays, so turning sync on later brings the ratings back.` Then a button with `className: "fivehearts-item fivehearts-danger fivehearts-reset"`, text `Reset everything`, `disabled: !props.resetAllowed`, and `onClick: () => props.onReset()`. When `resetAllowed` is false, add a note div with class `fivehearts-note` and text `Turn off Sync with browser account first.`. Then the status span.
- `menuPanel` keeps its root `div` with class `fivehearts-menu` and `hidden: props.hidden`. The views are chosen by `props.view`.
- In `menu.ts`: add `export` nothing new. Import `type PanelView` from `./menu-panel.ts`. Add `resetEverything: () => void;` to `MenuHost`. Add `const view = signal<PanelView>("main");`. In `show(open)`, set `view.value = "main";` before the rest of the body, for both open and close. In `View()`, pass `view: view.value`, `resetAllowed: syncOn.value !== true`, `onView: (next) => { view.value = next; }`, and `onReset: () => host.resetEverything()`. Add to `STYLE`: `${ROOT} .fivehearts-danger { color: #ff6b6b; }` and `${ROOT} .fivehearts-note { padding: 4px 8px; color: #aaa; white-space: normal; }`.
- In `page.ts`: import `clearDevice` from `./reset.ts`. Inside `startPage`, after `choose`, add a function `resetEverything()` that follows the description in the acceptance list. Use `window.confirm` with this text, in English: `Delete every rating, category, song detail and loved date on this device? This cannot be undone.` Wrap the `clearDevice(store)` call in try and catch; on a catch set the status to `Could not delete: browser storage is blocked.` and return. After a successful clear, when `store` is not null, set `state.library, state.ok` from `load(store)`; otherwise set `state.library` to `emptyLibrary()`. Then set `state.details = {}` and `state.category = CATEGORY`. Add `resetEverything` to the object passed to `createMenu`.
- Tests in `menu-panel.test.ts`: update the existing calls to pass the new props (`view: "main"`, `resetAllowed: true`, `onView` and `onReset` as no-op functions). Move the Export and Import assertions to the Settings view. Add cases: the main view has no Export or Import button; Settings › calls `onView("settings")`; Danger › calls `onView("danger")`; the Danger view with `resetAllowed: false` disables the reset button and shows the hint; with `resetAllowed: true` the button is enabled and its click calls `onReset`.
- Tests in `menu.test.ts`: add `resetEverything` to the host stub, which counts its calls. Add cases: after Danger › the reset button exists; after closing and reopening the logo, the main view is shown again; with sync reported on, the reset button is disabled.
- Do not change any other file. Do not run git add or git commit; the lead commits.
- Write the menu panel and menu tests alone first. Send each output to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad`, named `panel-views.txt` and `menu-views.txt`, and read the totals from them.
- Then run `npm --prefix extension run check` once in the foreground with a timeout of 600000 ms, with its output sent to `check-views.txt` in the same folder. Read the totals from it. `error TS` in the output means a type error.
- Do not run the end-to-end suite here; the next task does.
- Run: `test/menu-panel.test.ts` alone: 15 tests, 15 pass, 0 fail (panel-views.txt). `test/menu.test.ts` alone: 7 tests, 7 pass, 0 fail (menu-views.txt).
- Run: `npm --prefix extension run check` exit 0, 199 tests, 199 pass, 0 fail (check-views.txt). The first run had one `error TS2741` (`StorageLike` has no `removeItem`); fixed by passing the cast `detailsStore` to `clearDevice`.
- The page-level acceptance lines (refuse while sync is on, confirm, clear, redraw) were checked by reading page.ts, not by a unit test; the end-to-end task covers them.
