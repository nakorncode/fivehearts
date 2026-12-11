---
id: 06
status: open
blocked_by: [01]
owns: [extension/src/menu-panel.ts, extension/test/menu-panel.test.ts]
---

# Render the menu's panel with the framework

## Goal

The panel of the floating menu (Show songs, the category list with its edit and delete buttons, Create category, Export
ratings, Import ratings, the sync checkbox and the sync status line) is rendered by a framework component. The component
takes props and calls no state directly.

## Acceptance

- [ ] Tests are written first and fail before the module exists: the panel lists every category as a pick button, marks the active one with `aria-pressed="true"`, and has one edit and one delete button per category except `overall`; Show songs calls its callback; the sync checkbox reflects its prop and calls its callback when changed.
- [ ] Every class name and label the end-to-end tests select is kept: `fivehearts-show-songs`, `fivehearts-pick`, `fivehearts-item`, `fivehearts-sync-status`, and the label `Sync with browser account`.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/menu-panel.ts`. Import `h` from `preact`; no JSX.
- Read the current panel code in the menu module first, and copy its labels and order exactly. The current panel is built inside the menu's creation function; it is not moved out yet (task 07 does that).
- `export type MenuPanelProps` holds: the category names with their display names, the active category, the status text, the sync state (`null` when storage is blocked), and the callbacks for show songs, pick, create, rename, delete, export, import and sync.
- `export function menuPanel(props: MenuPanelProps)` returns the panel element. The old `element()` helper of the menu module may be reused.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
