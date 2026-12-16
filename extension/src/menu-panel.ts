// The floating menu's panel, drawn with Preact. The component takes props and holds no state.
// The hidden file input of the import button stays in menu.ts; the import button only reports its click.
// The icon strip's open row is a prop too: menu.ts holds it, so the panel stays stateless.
import { h, type VNode } from "preact";
import { CATEGORY } from "./library.ts";
import { ICON_PRESETS, iconFor, iconNode, type IconPreset } from "./icons.ts";
import { POPOVER_CLASS } from "./style.ts";

// The views of the panel: the everyday list and the Settings view.
export type PanelView = "main" | "settings";

export type MenuPanelProps = {
  // Pairs of [stored name, display name], in the order the menu lists them.
  categories: Array<[string, string]>;
  // The stored name of the active category.
  active: string;
  // The status line; empty when there is nothing to show.
  status: string;
  // Whether the panel is hidden; the controller sets it from the open state.
  hidden?: boolean;
  // The view to draw: main or Settings.
  view: PanelView;
  // The icon of each category, by stored name; a missing name shows the default icon.
  icons: Record<string, IconPreset>;
  // The stored name whose icon strip is open, or null when no strip is open.
  picking: string | null;
  onPicking: (name: string | null) => void;
  onSetIcon: (name: string, preset: IconPreset) => void;
  onShowSongs: () => void;
  onChoose: (name: string) => void;
  onCreate: () => void;
  onRename: (name: string) => void;
  onRemove: (name: string) => void;
  onExport: () => void;
  onImport: () => void;
  onView: (view: PanelView) => void;
  onReset: () => void;
  onResetPlays: () => void;
  // Whether clearing a song's hearts asks first; the Settings checkbox shows it.
  askBeforeClear: boolean;
  onAskBeforeClear: (value: boolean) => void;
  // The cloud sync line of the Settings view, for example "Sync is off" or "Synced 14:30".
  syncStatus: string;
  // Runs a sync now, from the Sync now button.
  onSyncNow: () => void;
  // Whether the cloud copy is unreadable and can be replaced; the Settings view shows the Replace cloud copy button.
  canReplaceCloud: boolean;
  // Replaces the unreadable cloud copy, from the Replace cloud copy button.
  onReplaceCloud: () => void;
};

// The strip of six preset buttons under a row; the current preset is pressed.
function iconStrip(props: MenuPanelProps, name: string): VNode<any> {
  const current = iconFor(props.icons, name);
  return h(
    "div",
    { className: "fivehearts-icons" },
    ...ICON_PRESETS.map((preset) =>
      h(
        "button",
        {
          type: "button",
          className: "fivehearts-icon-choice",
          "aria-label": `Use the ${preset} icon`,
          "aria-pressed": String(preset === current),
          title: preset,
          onClick: () => props.onSetIcon(name, preset),
        },
        iconNode(preset, false),
      ),
    ),
  );
}

// One category: its icon, a pick button, then an Icon button unless the category is the default one,
// an edit and a delete button. The open icon strip sits under the line.
function categoryLine(props: MenuPanelProps, name: string, displayName: string): VNode<any> {
  const solid = name === props.active;
  const pick = h(
    "button",
    {
      type: "button",
      className: "fivehearts-pick",
      "aria-pressed": String(solid),
      onClick: () => props.onChoose(name),
    },
    displayName,
  );
  const icon = h("span", { className: "fivehearts-row-icon", "aria-hidden": "true" }, iconNode(iconFor(props.icons, name), solid));
  const children =
    name === CATEGORY
      ? [icon, pick]
      : [
          icon,
          pick,
          h(
            "button",
            {
              type: "button",
              className: "fivehearts-icon-toggle",
              "aria-expanded": String(props.picking === name),
              onClick: () => props.onPicking(props.picking === name ? null : name),
            },
            "Icon",
          ),
          h(
            "button",
            {
              type: "button",
              className: "fivehearts-rename",
              "aria-label": `Rename ${name}`,
              title: `Rename ${name}`,
              onClick: () => props.onRename(name),
            },
            "✎",
          ),
          h(
            "button",
            {
              type: "button",
              className: "fivehearts-delete",
              "aria-label": `Delete ${name}`,
              title: `Delete ${name}`,
              onClick: () => props.onRemove(name),
            },
            "✕",
          ),
        ];
  return h(
    "div",
    { key: name, className: "fivehearts-row" },
    h("div", { className: "fivehearts-line" }, ...children),
    name !== CATEGORY && props.picking === name ? iconStrip(props, name) : null,
  );
}

// The everyday list: Show songs, the categories, the entry that opens Settings, and the status line.
function mainView(props: MenuPanelProps): VNode<any>[] {
  return [
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-show-songs", onClick: () => props.onShowSongs() },
      "Show songs ›",
    ),
    h("hr", null),
    h("div", { className: "fivehearts-title" }, "Categories"),
    h(
      "div",
      null,
      ...props.categories.map(([name, displayName]) => categoryLine(props, name, displayName)),
    ),
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-create", onClick: () => props.onCreate() },
      "+ Create category",
    ),
    h("hr", null),
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-to-settings", onClick: () => props.onView("settings") },
      "Settings ›",
    ),
    h("span", { className: "fivehearts-status" }, props.status),
  ];
}

// The Settings view: the device setting, the ratings export and import, the two resets, and the status line.
// Its Back button returns to the main list.
function settingsView(props: MenuPanelProps): VNode<any>[] {
  return [
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-back", onClick: () => props.onView("main") },
      "‹ Back",
    ),
    h("div", { className: "fivehearts-title" }, "Settings"),
    h(
      "label",
      null,
      h("input", {
        type: "checkbox",
        className: "fivehearts-ask-clear",
        checked: props.askBeforeClear,
        onChange: (event: Event) => props.onAskBeforeClear((event.currentTarget as HTMLInputElement).checked),
      }),
      "Ask before clearing a song's hearts",
    ),
    h("div", { className: "fivehearts-title" }, "Cloud sync"),
    h("span", { className: "fivehearts-sync-status" }, props.syncStatus),
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-sync-now", onClick: () => props.onSyncNow() },
      "Sync now",
    ),
    ...(props.canReplaceCloud
      ? [
          h(
            "button",
            { type: "button", className: "fivehearts-item fivehearts-sync-replace", onClick: () => props.onReplaceCloud() },
            "Replace cloud copy",
          ),
        ]
      : []),
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-export", onClick: () => props.onExport() },
      "Export ratings",
    ),
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-import", onClick: () => props.onImport() },
      "Import ratings",
    ),
    h(
      "button",
      {
        type: "button",
        className: "fivehearts-item fivehearts-reset fivehearts-reset-plays",
        onClick: () => props.onResetPlays(),
      },
      "Reset total views",
    ),
    h(
      "button",
      {
        type: "button",
        className: "fivehearts-item fivehearts-reset",
        onClick: () => props.onReset(),
      },
      "Reset everything",
    ),
    h("span", { className: "fivehearts-status" }, props.status),
  ];
}

// Returns the panel element (the one with class fivehearts-menu). The caller decides whether it is shown.
export function menuPanel(props: MenuPanelProps): VNode<any> {
  const body = props.view === "settings" ? settingsView(props) : mainView(props);
  return h("div", { className: `fivehearts-menu ${POPOVER_CLASS}`, hidden: props.hidden }, ...body);
}
