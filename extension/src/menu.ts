// The floating group: the active category's name and icon, and its menu.
// The chip, the logo icon and the panel are drawn with Preact, each into its own container; the logo button
// and the import input stay plain elements.
import { signal } from "@preact/signals";
import { h, render, type VNode } from "preact";
import { CATEGORY, CONTROL_ID } from "./library.ts";
import { iconFor, iconNode, type IconPreset } from "./icons.ts";
import { menuPanel, type PanelView } from "./menu-panel.ts";
import type { Settings } from "./settings.ts";
import { BASE_CSS, UI_CLASS } from "./style.ts";

export type MenuHost = {
  categories: () => string[];
  active: () => string;
  // The icon of each category, by stored name. Overall is always the default icon.
  icons: () => Record<string, IconPreset>;
  // Sets the icon of a category, after the menu's icon strip is used.
  setIcon: (name: string, preset: IconPreset) => void;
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
  // The device settings, read at each refresh so the Settings view shows the current value.
  settings: () => Settings;
  // Saves the ask-before-clearing choice from the Settings checkbox.
  setAskBeforeClear: (value: boolean) => void;
  // The short cloud sync line for the Settings view, for example "Sync is off"; read at each refresh.
  syncStatus: () => string;
  // Runs a sync now, from the Sync now button.
  syncNow: () => void;
  // Whether the cloud copy is unreadable and can be replaced; read at each refresh.
  canReplaceCloud: () => boolean;
  // Replaces the unreadable cloud copy, from the Replace cloud copy button.
  replaceCloud: () => void;
};

export type Menu = {
  // The group's root element. The page sets its --fh-bottom offset on it.
  root: HTMLElement;
  refresh: () => void;
  status: (text: string) => void;
};

// The space between the group and the window's bottom, or the player bar's top when the bar shows.
export const GROUP_GAP = 16;

// The group's bottom offset for a player bar of the given height; 0 means the bar is not on the page.
export function groupBottom(barHeight: number): number {
  return barHeight > 0 ? barHeight + GROUP_GAP : GROUP_GAP;
}

const ROOT = `#${CONTROL_ID}`;
const STYLE = `
${ROOT} { position: fixed; right: 16px; bottom: var(--fh-bottom, 16px); z-index: 2000; display: flex; align-items: center; gap: 8px;
  font-size: 14px; line-height: 1.4; }
${ROOT} .fivehearts-chip-host, ${ROOT} .fivehearts-menu-host { display: contents; }
${ROOT} button { padding: 4px 8px; }
${ROOT} button.fivehearts-logo { width: 44px; height: 44px; border-radius: 50%; padding: 0; background: var(--fh-raised);
  color: var(--fh-heart); display: flex; align-items: center; justify-content: center; font-size: 22px; }
${ROOT} .fivehearts-logo-icon { display: flex; }
${ROOT} .fivehearts-chip { background: var(--fh-raised); border-radius: 12px; padding: 2px 8px; color: var(--fh-muted); white-space: nowrap; }
${ROOT} .fivehearts-menu { position: absolute; right: 0; bottom: 52px; width: 240px; max-height: 60vh; overflow: auto; padding: 6px; }
${ROOT} .fivehearts-menu[hidden] { display: none; }
${ROOT} .fivehearts-title { padding: 4px 8px; color: var(--fh-muted); }
${ROOT} label { display: flex; align-items: center; gap: 8px; padding: 4px 8px; }
${ROOT} .fivehearts-line { display: flex; align-items: center; }
${ROOT} .fivehearts-row-icon { display: inline-flex; padding: 0 0 0 8px; color: var(--fh-muted); }
${ROOT} .fivehearts-pick, ${ROOT} .fivehearts-item { flex: 1; width: 100%; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${ROOT} .fivehearts-pick[aria-pressed="true"] { font-weight: 600; color: var(--fh-text); }
${ROOT} .fivehearts-icon-toggle { color: var(--fh-muted); }
${ROOT} .fivehearts-icons { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 8px 8px; }
${ROOT} .fivehearts-icon-choice { font-size: 18px; line-height: 0; padding: 6px; color: var(--fh-muted); }
${ROOT} .fivehearts-icon-choice[aria-pressed="true"] { color: var(--fh-heart); }
${ROOT} hr { border: 0; border-top: 1px solid var(--fh-line); margin: 6px 0; }
${ROOT} .fivehearts-status { display: block; padding: 0 8px; color: var(--fh-muted); }
${ROOT} .fivehearts-sync-status { display: block; padding: 0 8px; color: var(--fh-muted); }
${ROOT} .fivehearts-reset { color: #ff6b6b; }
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
  root.classList.add(UI_CLASS);
  const style = element("style", "", BASE_CSS + STYLE);
  // Each Preact-drawn piece gets its own container; the containers show their children as flex items.
  const chipHost = element("div", "fivehearts-chip-host");
  const panelHost = element("div", "fivehearts-menu-host");

  // The state of this menu. refresh writes the category signals, and only when they change.
  const isOpen = signal(false);
  const statusText = signal("");
  const activeName = signal("");
  const categoryPairs = signal<Array<[string, string]>>([]);
  const iconMap = signal<Record<string, IconPreset>>({});
  // The view the panel draws. It is reset to main whenever the panel opens or closes.
  const view = signal<PanelView>("main");
  // The category whose icon strip is open, or null. It is reset whenever the panel opens or closes.
  const picking = signal<string | null>(null);
  // Whether clearing a song's hearts asks first, shown by the Settings checkbox.
  const askBeforeClear = signal(true);
  // The cloud sync line shown in Settings, read by refresh.
  const syncText = signal("");
  // Whether the cloud copy can be replaced, read by refresh and shown by the Replace cloud copy button.
  const replaceable = signal(false);

  const logo = button("fivehearts-logo", "", () => show(!isOpen.value), "Open the fivehearts menu");
  logo.setAttribute("aria-expanded", "false");
  // The round button's icon: the active category's solid icon.
  const logoIcon = element("span", "fivehearts-logo-icon");
  logo.append(logoIcon);

  // The rating chip: the active category's name, shown next to the logo.
  function Chip(): VNode<any> {
    return h("span", { className: "fivehearts-chip" }, displayName(activeName.value));
  }

  function LogoIcon(): VNode<any> {
    return iconNode(iconFor(iconMap.value, activeName.value), true);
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
      view: view.value,
      icons: iconMap.value,
      picking: picking.value,
      onPicking: (name) => {
        picking.value = name;
      },
      onSetIcon: (name, preset) => {
        host.setIcon(name, preset);
        picking.value = null;
        refresh();
      },
      onShowSongs: () => host.showSongs(),
      onChoose: (name) => host.choose(name),
      onCreate: () => host.create(),
      onRename: (name) => host.rename(name),
      onRemove: (name) => host.remove(name),
      onExport: () => host.exportRatings(),
      onImport: () => file.click(),
      onView: (next) => {
        view.value = next;
      },
      onReset: () => host.resetEverything(),
      onResetPlays: () => host.resetPlays(),
      askBeforeClear: askBeforeClear.value,
      onAskBeforeClear: (value) => host.setAskBeforeClear(value),
      syncStatus: syncText.value,
      onSyncNow: () => host.syncNow(),
      canReplaceCloud: replaceable.value,
      onReplaceCloud: () => host.replaceCloud(),
      hidden: !isOpen.value,
    });
    return panel;
  }

  root.append(chipHost, logo, panelHost, file);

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
    // A reopened or closed panel always starts on the main view, with no icon strip open.
    view.value = "main";
    picking.value = null;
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
    const icons = host.icons();
    // The setting is read on every refresh; a signal changes only when its value does.
    askBeforeClear.value = host.settings().askBeforeClear;
    // The sync line is read on every refresh too; its signal changes only when the text does.
    const sync = host.syncStatus();
    if (syncText.value !== sync) {
      syncText.value = sync;
    }
    // The replace flag is read on every refresh too; its signal changes only when the value does.
    const canReplace = host.canReplaceCloud();
    if (replaceable.value !== canReplace) {
      replaceable.value = canReplace;
    }
    const signature = JSON.stringify([names, active, icons]);
    if (signature !== drawn) {
      drawn = signature;
      categoryPairs.value = names.map((name): [string, string] => [name, displayName(name)]);
      activeName.value = active;
      iconMap.value = icons;
    }
  }

  // Each tree is rendered once here; after that the signals redraw it.
  render(h(Chip, null), chipHost);
  render(h(LogoIcon, null), logoIcon);
  render(h(View, null), panelHost);

  return {
    root,
    refresh,
    status: (text) => {
      if (statusText.value !== text) {
        statusText.value = text;
      }
    },
  };
}
