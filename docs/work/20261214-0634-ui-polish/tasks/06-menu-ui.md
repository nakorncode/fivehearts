---
id: 06
status: done
blocked_by: [01, 03]
owns: [extension/src/menu.ts, extension/src/menu-panel.ts, extension/src/page.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts, extension/test/categories.test.ts, extension/test/page.test.ts]
---

# Make the floating group a round icon button with no hearts, and add the icon picker

## Goal

The floating group shows only the category name and a round button with the active category's icon,
sits at the offset the page gives it, and each category row can take one of the six icons.

## Acceptance

- [x] The group has no `data-hearts` buttons.
- [x] `groupBottom(0)` is `16` and `groupBottom(72)` is `88`.
- [x] The round button has `aria-label="Open the fivehearts menu"` and holds the active category's solid icon;
  the chip shows the category name.
- [x] Each category row shows its icon (solid for the active category, outline for the others). Its `Icon` button
  opens a strip of six buttons, `aria-label="Use the <preset> icon"`; the current preset has `aria-pressed="true"`.
- [x] Choosing a preset calls `host.setIcon(name, preset)` and closes the strip. The `overall` row has no `Icon` button.
- [x] The group root has `UI_CLASS`; the menu panel has `POPOVER_CLASS`. Buttons keep only `BASE_CSS` and the menu's own rules.
- [x] `categories.test.ts` passes, with the flush behaviour unchanged.

## Notes

- `menu.ts`: export `GROUP_GAP = 16` and `groupBottom(barHeight: number): number`, which returns
  `barHeight > 0 ? barHeight + GROUP_GAP : GROUP_GAP`.
- The group's CSS uses `bottom: var(--fh-bottom, 16px)`, and the panel sits above it. Page code sets `--fh-bottom`
  (task 08); this task does not measure the player bar.
- Remove the five current-hearts buttons and the `current` element from the `Menu` type. Expose the group root as
  `root: HTMLElement`. Rename `current` to `root` in the type and every use of it.
- `MenuHost` gains `icons: () => Record<string, IconPreset>` and `setIcon(name: string, preset: IconPreset): void`.
  Read `MenuHost` and `createMenu` first.
- `menu-panel.ts`: the category list is Preact. Use `iconNode` from `icons.ts`; the `Icon` strip is a plain list of buttons in the row.
- Keep the menu's existing behaviour: choose, rename, delete, export, import, reset and the settings view.
- Tests first, one file at a time: `node --test test/menu.test.ts`, `test/menu-panel.test.ts`, `test/categories.test.ts`.
- `page.ts` is changed here only for the group, so that the check stays green between tasks: remove the
  `appendButtons(menu.current, …)` call and the `draw(menu.current, …)` call in `refreshAll`, use `menu.root` instead of
  `current`, and set `--fh-bottom` on `menu.root` from `groupBottom(offsetHeight of document.querySelector("ytmusic-player-bar"))`
  (0 when absent). Leave `rate`, the rows, the player-bar hearts, the confirm and the icon store to task 08.
  Update `page.test.ts` only where it checked the five hearts of the group.
- Do not write HTML strings. Do not change other files.

## Result

Tests written first, and failing before the change. After the change, one file at a time: menu.test.ts 14 of 14 pass, menu-panel.test.ts 21 of 21, categories.test.ts 9 of 9, page.test.ts 3 of 3. `npm --prefix extension run check` passes: typecheck, build, and 343 of 343 tests.

Not done in this task, as the spec leaves it to task 08: the icon store (`icons` returns `{}` and `setIcon` does nothing in page.ts, so every category shows the heart until task 08), and `e2e/extension.test.ts` still reads `.fivehearts-current`, which no longer exists, so `npm run e2e` is expected to fail until task 08 updates it. e2e was not run here.
- Lead: the page's icon stubs (`icons: () => ({})`, `setIcon: () => {}`) stay until task 08 wires the store. The check at this commit: 343 tests pass, 0 fail.
