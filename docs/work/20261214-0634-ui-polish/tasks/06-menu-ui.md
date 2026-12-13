---
id: 06
status: open
blocked_by: [01, 03]
owns: [extension/src/menu.ts, extension/src/menu-panel.ts, extension/src/page.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts, extension/test/categories.test.ts, extension/test/page.test.ts]
---

# Make the floating group a round icon button with no hearts, and add the icon picker

## Goal

The floating group shows only the category name and a round button with the active category's icon,
sits at the offset the page gives it, and each category row can take one of the six icons.

## Acceptance

- [ ] The group has no `data-hearts` buttons.
- [ ] `groupBottom(0)` is `16` and `groupBottom(72)` is `88`.
- [ ] The round button has `aria-label="Open the fivehearts menu"` and holds the active category's solid icon;
  the chip shows the category name.
- [ ] Each category row shows its icon (solid for the active category, outline for the others). Its `Icon` button
  opens a strip of six buttons, `aria-label="Use the <preset> icon"`; the current preset has `aria-pressed="true"`.
- [ ] Choosing a preset calls `host.setIcon(name, preset)` and closes the strip. The `overall` row has no `Icon` button.
- [ ] The group root has `UI_CLASS`; the menu panel has `POPOVER_CLASS`. Buttons keep only `BASE_CSS` and the menu's own rules.
- [ ] `categories.test.ts` passes, with the flush behaviour unchanged.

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

Not run yet.
