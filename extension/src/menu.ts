// The floating group: the playing song's hearts, the logo button and its menu.
import { CATEGORY, CONTROL_ID } from "./library.ts";
import { ORDERS, type Order } from "./play.ts";
import type { TableFilter } from "./table-dialog.ts";

export type MenuHost = {
  categories: () => string[];
  active: () => string;
  choose: (name: string) => void;
  create: () => void;
  rename: (name: string) => void;
  remove: (name: string) => void;
  exportRatings: () => void;
  importText: (text: unknown) => void;
  count: (category: string, lowest: number, highest: number) => number;
  // Resolves with the message to show.
  play: (category: string, lowest: number, highest: number, order: Order) => Promise<string>;
  // Opens the song table with the form's filter.
  showSongs: (filter: TableFilter) => void;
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
${ROOT} .fivehearts-field { justify-content: space-between; }
${ROOT} label[hidden] { display: none; }
${ROOT} .fivehearts-modes { display: flex; gap: 4px; padding: 0 8px; }
${ROOT} .fivehearts-mode[aria-pressed="true"] { font-weight: bold; color: #ff6b81; }
${ROOT} .fivehearts-chip { background: rgba(0, 0, 0, 0.85); border-radius: 12px; padding: 2px 8px; color: #ddd; white-space: nowrap; }
${ROOT} select { font: inherit; color: #eee; background: #303030; border: 1px solid #505050; border-radius: 6px; max-width: 140px; }
${ROOT} button.fivehearts-play { width: 100%; background: #e0245e; }
${ROOT} button.fivehearts-play:hover:not(:disabled) { background: #c81e52; }
${ROOT} .fivehearts-sync-status, ${ROOT} .fivehearts-count, ${ROOT} .fivehearts-result { display: block; padding: 0 8px; color: #aaa; }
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
  const chip = element("span", "fivehearts-chip");
  const panel = element("div", "fivehearts-menu");
  panel.hidden = true;
  const logo = button("fivehearts-logo", "♥5", () => show(Boolean(panel.hidden)), "fivehearts menu");
  logo.setAttribute("aria-expanded", "false");

  const list = element("div");
  const create = button("fivehearts-item fivehearts-create", "+ Create category", () => host.create());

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

  const label = element("label");
  const check = element("input", "fivehearts-sync");
  check.type = "checkbox";
  check.disabled = host.sync === null;
  check.addEventListener("change", () => host.sync?.enable(check.checked));
  label.append(check, "Sync with browser account");
  const syncStatus = element("span", "fivehearts-sync-status");

  const home = element("div");
  const browse = element("div", "fivehearts-browse");
  browse.hidden = true;

  function field(name: string, className: string, options: ReadonlyArray<readonly [string, string]>): HTMLSelectElement {
    const row = element("label", "fivehearts-field", name);
    const select = element("select", className);
    for (const [value, text] of options) {
      const option = element("option", "", text);
      option.value = value;
      select.append(option);
    }
    select.addEventListener("change", () => refresh());
    row.append(select);
    browse.append(row);
    return select;
  }

  browse.append(button("fivehearts-item fivehearts-back", "‹ Back", () => page(false)));
  const levels = ["1", "2", "3", "4", "5"].map((level) => [level, `${level} ♥`] as const);
  const category = field("Category", "fivehearts-from", []);
  // Between shows lowest and highest; Exactly shows one value and uses it as both bounds.
  let exactMode = false;
  const modes = element("div", "fivehearts-modes");
  const between = button("fivehearts-mode", "Between", () => setMode(false));
  const exactly = button("fivehearts-mode", "Exactly", () => setMode(true));
  modes.append(between, exactly);
  browse.append(modes);
  const lowest = field("Lowest", "fivehearts-lowest", levels);
  const highest = field("Highest", "fivehearts-highest", levels);
  highest.value = "5";
  const single = field("Hearts", "fivehearts-exact", levels);
  single.value = "5";
  const rangeRows = [lowest, highest].map((select) => select.parentElement as HTMLElement);
  const singleRow = single.parentElement as HTMLElement;
  const order = field("Sort by", "fivehearts-order", ORDERS);
  order.value = "shuffle";
  const found = element("span", "fivehearts-count");
  let busy = false;
  const play = button("fivehearts-play", "Fetch and play", () => {
    busy = true;
    result.textContent = "Fetching…";
    refresh();
    const [low, high] = bounds();
    void host
      .play(category.value, low, high, order.value as Order)
      .then((message) => (result.textContent = message))
      .finally(() => {
        busy = false;
        refresh();
      });
  });
  const result = element("span", "fivehearts-result");
  const songs = button("fivehearts-show-songs", "Show songs ›", () => {
    const [low, high] = bounds();
    host.showSongs({ category: category.value, lowest: low, highest: high, order: order.value as Order });
  });
  browse.append(found, play, result, songs);

  function page(browsing: boolean): void {
    home.hidden = browsing;
    browse.hidden = !browsing;
    if (browsing) {
      category.textContent = "";
      result.textContent = busy ? "Fetching…" : "";
      category.dataset.names = "";
      refresh();
      category.value = host.active();
    }
    refresh();
  }

  // The hearts the count and the play use: one value as both bounds in Exactly mode.
  function bounds(): [number, number] {
    if (exactMode) {
      const one = Number(single.value);
      return [one, one];
    }
    return [Number(lowest.value), Number(highest.value)];
  }

  function setMode(exact: boolean): void {
    exactMode = exact;
    refresh();
  }

  home.append(
    button("fivehearts-item fivehearts-open-browse", "Play by hearts ›", () => page(true)),
    element("hr"),
    element("div", "fivehearts-title", "Categories"),
    list,
    create,
    element("hr"),
    button("fivehearts-item fivehearts-export", "Export ratings", () => host.exportRatings()),
    button("fivehearts-item fivehearts-import", "Import ratings", () => file.click()),
    file,
    label,
    syncStatus,
  );
  panel.append(home, browse);
  root.append(current, chip, logo, panel);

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
    panel.hidden = !open;
    logo.setAttribute("aria-expanded", String(open));
    if (open) {
      // The menu always opens on its first page.
      page(false);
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
    const chipText = displayName(active);
    if (chip.textContent !== chipText) {
      chip.textContent = chipText;
    }
    const signature = JSON.stringify([names, active]);
    if (signature !== drawn) {
      drawn = signature;
      list.textContent = "";
      for (const name of names) {
        const line = element("div", "fivehearts-line");
        const pick = button("fivehearts-pick", displayName(name), () => host.choose(name));
        pick.setAttribute("aria-pressed", String(name === active));
        line.append(pick);
        if (name !== CATEGORY) {
          line.append(
            button("fivehearts-rename", "✎", () => host.rename(name), `Rename ${name}`),
            button("fivehearts-delete", "✕", () => host.remove(name), `Delete ${name}`),
          );
        }
        list.append(line);
      }
    }
    if (!browse.hidden) {
      refreshBrowse(names);
    }
    const synced = host.sync?.enabled() ?? false;
    if (check.checked !== synced) {
      check.checked = synced;
    }
  }

  function refreshBrowse(names: string[]): void {
    const wanted = JSON.stringify(names);
    if (category.dataset.names !== wanted) {
      const chosen = category.value;
      category.dataset.names = wanted;
      category.textContent = "";
      for (const name of names) {
        const option = element("option", "", displayName(name));
        option.value = name;
        category.append(option);
      }
      category.value = names.includes(chosen) ? chosen : host.active();
    }
    for (const row of rangeRows) {
      row.hidden = exactMode;
    }
    singleRow.hidden = !exactMode;
    between.setAttribute("aria-pressed", String(!exactMode));
    exactly.setAttribute("aria-pressed", String(exactMode));
    const [low, high] = bounds();
    const count = host.count(category.value, low, high);
    const text = `${count} songs`;
    if (found.textContent !== text) {
      found.textContent = text;
    }
    const disabled = busy || count === 0;
    if (play.disabled !== disabled) {
      play.disabled = disabled;
    }
  }

  return {
    current,
    refresh,
    status: (text) => {
      if (syncStatus.textContent !== text) {
        syncStatus.textContent = text;
      }
    },
  };
}
