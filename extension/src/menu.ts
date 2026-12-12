// The floating group: the playing song's hearts, the logo button and its menu.
// The chip and the panel are drawn with Preact, each into its own container; the current-hearts element,
// the logo and the import input stay plain elements, because page.ts fills the current element from outside.
import { signal } from "@preact/signals";
import { h, render, type VNode } from "preact";
import { CATEGORY, CONTROL_ID } from "./library.ts";
import { menuPanel, type PanelView } from "./menu-panel.ts";

export type MenuHost = {
  categories: () => string[];
  active: () => string;
  choose: (name: string) => void;
  create: () => void;
  rename: (name: string) => void;
  remove: (name: string) => void;
  exportRatings: () => void;
  importText: (text: unknown) => void;
  // Opens the song table with no filter: Overall, 1 to 5, and the table's own sort.
  showSongs: () => void;
  // Deletes everything this device stores about the ratings, after the page asks.
  resetEverything: () => void;
  // Deletes the play counts this device stores, after the page asks.
  resetPlays: () => void;
  // null when the browser blocks storage.
  sync: { enabled: () => boolean; enable: (on: boolean) => void } | null;
};

export type Menu = {
  // The element that holds the five hearts of the playing song.
  current: HTMLElement;
  refresh: () => void;
  status: (text: string) => void;
};

const ROOT = `#${CONTROL_ID}`;
const STYLE = `
${ROOT} { position: fixed; right: 16px; bottom: 84px; z-index: 2000; display: flex; align-items: center; gap: 8px;
  font: 13px/1.4 Roboto, sans-serif; color: #eee; }
${ROOT} .fivehearts-chip-host, ${ROOT} .fivehearts-menu-host { display: contents; }
${ROOT} button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 4px 8px; border-radius: 6px; }
${ROOT} button:hover:not(:disabled) { background: #3a3a3a; }
${ROOT} button:disabled { opacity: 0.4; cursor: default; }
${ROOT} .fivehearts-current { display: flex; background: rgba(0, 0, 0, 0.85); border-radius: 20px; padding: 2px 6px; font-size: 18px; }
${ROOT} .fivehearts-current button { padding: 4px; color: #ff6b81; }
${ROOT} .fivehearts-logo { width: 44px; height: 44px; border-radius: 50%; padding: 0; background: #e0245e; color: #fff;
  font-size: 15px; font-weight: bold; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5); }
${ROOT} button.fivehearts-logo:hover:not(:disabled) { background: #c81e52; }
${ROOT} .fivehearts-menu { position: absolute; right: 0; bottom: 52px; width: 240px; max-height: 60vh; overflow: auto;
  background: #212121; border: 1px solid #383838; border-radius: 10px; padding: 6px; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.6); }
${ROOT} .fivehearts-menu[hidden] { display: none; }
${ROOT} .fivehearts-title { padding: 4px 8px; color: #aaa; }
${ROOT} .fivehearts-line { display: flex; align-items: center; }
${ROOT} .fivehearts-pick, ${ROOT} .fivehearts-item { flex: 1; width: 100%; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${ROOT} .fivehearts-pick[aria-pressed="true"] { font-weight: bold; color: #ff6b81; }
${ROOT} hr { border: 0; border-top: 1px solid #383838; margin: 6px 0; }
${ROOT} label { display: flex; gap: 6px; align-items: center; padding: 4px 8px; }
${ROOT} .fivehearts-chip { background: rgba(0, 0, 0, 0.85); border-radius: 12px; padding: 2px 8px; color: #ddd; white-space: nowrap; }
${ROOT} .fivehearts-sync-status { display: block; padding: 0 8px; color: #aaa; }
${ROOT} .fivehearts-danger { color: #ff6b6b; }
${ROOT} .fivehearts-note { padding: 4px 8px; color: #aaa; white-space: normal; }
`;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(className: string, text: string, onClick: () => void, label?: string): HTMLButtonElement {
  const node = element("button", className, text);
  node.type = "button";
  if (label) {
    node.setAttribute("aria-label", label);
    node.title = label;
  }
  node.addEventListener("click", onClick);
  return node;
}

// The stored key of the default category stays "overall"; the menu shows its plain name.
function displayName(name: string): string {
  return name === CATEGORY ? "Overall" : name;
}

export function createMenu(host: MenuHost): Menu {
  const root = element("div");
  root.id = CONTROL_ID;
  const style = element("style", "", STYLE);
  const current = element("div", "fivehearts-current");
  // Each Preact-drawn piece gets its own container; the containers show their children as flex items.
  const chipHost = element("div", "fivehearts-chip-host");
  const panelHost = element("div", "fivehearts-menu-host");

  // The state of this menu. refresh writes the category and sync signals, and only when they change.
  const isOpen = signal(false);
  const statusText = signal("");
  const activeName = signal("");
  const categoryPairs = signal<Array<[string, string]>>([]);
  // null when the browser blocks storage, which disables the checkbox.
  const syncOn = signal<boolean | null>(host.sync === null ? null : false);
  // The view the panel draws. It is reset to main whenever the panel opens or closes.
  const view = signal<PanelView>("main");

  const logo = button("fivehearts-logo", "♥5", () => show(!isOpen.value), "fivehearts menu");
  logo.setAttribute("aria-expanded", "false");

  // The rating chip: the active category's name, shown next to the logo.
  function Chip(): VNode<any> {
    return h("span", { className: "fivehearts-chip" }, displayName(activeName.value));
  }

  const file = element("input", "fivehearts-import-file");
  file.type = "file";
  file.accept = ".json";
  file.hidden = true;
  file.addEventListener("change", () => {
    const chosen = file.files?.[0];
    // Cleared at once so the same file can be chosen again; the File object read below stays valid.
    file.value = "";
    if (chosen) {
      const reader = new FileReader();
      reader.addEventListener("load", () => host.importText(reader.result));
      reader.readAsText(chosen);
    }
  });

  // The whole panel. It reads the signals while it renders, so a change of any of them draws it again.
  function View(): VNode<any> {
    const panel = menuPanel({
      categories: categoryPairs.value,
      active: activeName.value,
      status: statusText.value,
      sync: syncOn.value,
      view: view.value,
      // Reset everything is refused while sync is on, because the synced copy would bring the ratings back.
      resetAllowed: syncOn.value !== true,
      onShowSongs: () => host.showSongs(),
      onChoose: (name) => host.choose(name),
      onCreate: () => host.create(),
      onRename: (name) => host.rename(name),
      onRemove: (name) => host.remove(name),
      onExport: () => host.exportRatings(),
      onImport: () => file.click(),
      onSync: (on) => {
        host.sync?.enable(on);
        // enable writes the sync on or off key at once, so the stored state is read back here.
        syncOn.value = host.sync ? host.sync.enabled() : null;
      },
      onView: (next) => {
        view.value = next;
      },
      onReset: () => host.resetEverything(),
      onResetPlays: () => host.resetPlays(),
      hidden: !isOpen.value,
    });
    return panel;
  }

  root.append(current, chipHost, logo, panelHost, file);

  // Clicks and keys here must not reach the app's own handlers and shortcuts.
  for (const type of ["click", "dblclick", "pointerdown", "mousedown", "keydown", "keyup"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "keydown" && (event as KeyboardEvent).key === "Escape") {
        show(false);
      }
    });
  }
  // Captured, because row hearts and parts of the app stop their clicks.
  document.addEventListener(
    "click",
    (event) => {
      if (!root.contains(event.target as Node)) {
        show(false);
      }
    },
    true,
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      show(false);
    }
  });

  function show(open: boolean): void {
    // A reopened or closed panel always starts on the main view.
    view.value = "main";
    isOpen.value = open;
    logo.setAttribute("aria-expanded", String(open));
    if (open) {
      refresh();
    }
  }

  let drawn = "";
  // Runs after every page change, so it writes only when something differs.
  function refresh(): void {
    if (!root.isConnected) {
      document.head.append(style);
      document.body.append(root);
    }
    const names = host.categories();
    const active = host.active();
    const synced = host.sync === null ? null : host.sync.enabled();
    const signature = JSON.stringify([names, active]);
    if (signature !== drawn) {
      drawn = signature;
      categoryPairs.value = names.map((name): [string, string] => [name, displayName(name)]);
      activeName.value = active;
    }
    if (syncOn.value !== synced) {
      syncOn.value = synced;
    }
  }

  // Each tree is rendered once here; after that the signals redraw it.
  render(h(Chip, null), chipHost);
  render(h(View, null), panelHost);

  return {
    current,
    refresh,
    status: (text) => {
      if (statusText.value !== text) {
        statusText.value = text;
      }
    },
  };
}
