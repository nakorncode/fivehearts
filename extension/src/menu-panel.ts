// The floating menu's panel, drawn with Preact. The component takes props and holds no state.
// The hidden file input of the import button stays in menu.ts; the import button only reports its click.
import { h, type VNode } from "preact";
import { CATEGORY } from "./library.ts";

// The views of the panel: the everyday list, the Settings view and the Danger view.
export type PanelView = "main" | "settings" | "danger";

export type MenuPanelProps = {
  // Pairs of [stored name, display name], in the order the menu lists them.
  categories: Array<[string, string]>;
  // The stored name of the active category.
  active: string;
  // The status line; empty when there is nothing to show.
  status: string;
  // Whether the panel is hidden; the controller sets it from the open state.
  hidden?: boolean;
  // The view to draw: main, Settings or Danger.
  view: PanelView;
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
};

// One category: a pick button, then an edit and a delete button unless the category is the default one.
function categoryLine(props: MenuPanelProps, name: string, displayName: string): VNode<any> {
  const pick = h(
    "button",
    {
      type: "button",
      className: "fivehearts-pick",
      "aria-pressed": String(name === props.active),
      onClick: () => props.onChoose(name),
    },
    displayName,
  );
  const children =
    name === CATEGORY
      ? [pick]
      : [
          pick,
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
  return h("div", { key: name, className: "fivehearts-line" }, ...children);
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

// The Settings view: the ratings export and import, and the entry to Danger.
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
      { type: "button", className: "fivehearts-item fivehearts-to-danger", onClick: () => props.onView("danger") },
      "Danger ›",
    ),
    h("span", { className: "fivehearts-status" }, props.status),
  ];
}

// The Danger view: explains what each reset deletes, and holds the two reset buttons.
// Its Back button returns to Settings.
function dangerView(props: MenuPanelProps): VNode<any>[] {
  return [
    h(
      "button",
      { type: "button", className: "fivehearts-item fivehearts-back", onClick: () => props.onView("settings") },
      "‹ Back",
    ),
    h("div", { className: "fivehearts-title" }, "Danger zone"),
    h(
      "div",
      { className: "fivehearts-note" },
      "Reset total views deletes only the play counts. Reset everything deletes every rating, category, song detail and loved date on this device.",
    ),
    h(
      "button",
      {
        type: "button",
        className: "fivehearts-item fivehearts-reset-plays",
        onClick: () => props.onResetPlays(),
      },
      "Reset total views",
    ),
    h(
      "button",
      {
        type: "button",
        className: "fivehearts-item fivehearts-danger fivehearts-reset",
        onClick: () => props.onReset(),
      },
      "Reset everything",
    ),
    h("span", { className: "fivehearts-status" }, props.status),
  ];
}

// Returns the panel element (the one with class fivehearts-menu). The caller decides whether it is shown.
export function menuPanel(props: MenuPanelProps): VNode<any> {
  const body =
    props.view === "settings" ? settingsView(props) : props.view === "danger" ? dangerView(props) : mainView(props);
  return h("div", { className: "fivehearts-menu", hidden: props.hidden }, ...body);
}
