import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { h, render } from "preact";
import { menuPanel, type MenuPanelProps } from "../src/menu-panel.ts";
import { POPOVER_CLASS } from "../src/style.ts";

const CATEGORIES: Array<[string, string]> = [
  ["overall", "Overall"],
  ["fun", "fun"],
  ["work", "work"],
];

// Preact renders in the same tick, but the helper waits one turn anyway, as the table tests do.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Renders the panel into a fresh jsdom page. Every callback appends a line to the log, so a test can read the order.
// Runs the check, then always unmounts the panel and closes the page.
async function withPanel(
  props: Partial<MenuPanelProps>,
  run: (page: { doc: Document; container: Element; log: string[] }) => void | Promise<void>,
): Promise<void> {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const doc = dom.window.document;
  const log: string[] = [];
  const full: MenuPanelProps = {
    categories: CATEGORIES,
    active: "overall",
    status: "",
    view: "main",
    onShowSongs: () => log.push("show"),
    onChoose: (name) => log.push(`choose ${name}`),
    onCreate: () => log.push("create"),
    onRename: (name) => log.push(`rename ${name}`),
    onRemove: (name) => log.push(`remove ${name}`),
    onExport: () => log.push("export"),
    onImport: () => log.push("import"),
    onView: (view) => log.push(`view ${view}`),
    onReset: () => log.push("reset"),
    onResetPlays: () => log.push("reset plays"),
    askBeforeClear: true,
    onAskBeforeClear: (value) => log.push(`ask ${value}`),
    icons: {},
    picking: null,
    onPicking: (name) => log.push(`picking ${name}`),
    onSetIcon: (name, preset) => log.push(`set ${name} ${preset}`),
    syncStatus: "Sync is off",
    onSyncNow: () => log.push("sync now"),
    canReplaceCloud: false,
    onReplaceCloud: () => log.push("replace cloud"),
    ...props,
  };
  const container = doc.createElement("div");
  doc.body.append(container);
  render(menuPanel(full), container);
  await flush();
  try {
    await run({ doc, container, log });
  } finally {
    render(null, container);
    dom.window.close();
  }
}

// The panel element is the only child of the container, as the page expects.
function panelOf(container: Element): Element {
  assert.equal(container.children.length, 1);
  const panel = container.firstElementChild;
  assert.ok(panel);
  assert.equal(panel.className, `fivehearts-menu ${POPOVER_CLASS}`);
  return panel;
}

// The tag and classes of each direct child of the panel, in order.
function shapeOf(panel: Element): string[] {
  return [...panel.children].map((node) => {
    const cls = node.className ? `.${node.className.split(" ").join(".")}` : "";
    return `${node.tagName.toLowerCase()}${cls}`;
  });
}

test("lists every category as a pick button and marks only the active one as pressed", async () => {
  await withPanel({ active: "fun" }, ({ container }) => {
    const picks = [...panelOf(container).querySelectorAll("button.fivehearts-pick")];
    assert.deepEqual(
      picks.map((pick) => pick.textContent),
      ["Overall", "fun", "work"],
    );
    assert.deepEqual(
      picks.map((pick) => pick.getAttribute("aria-pressed")),
      ["false", "true", "false"],
    );
  });
});

test("gives an edit and a delete button to each category except overall", async () => {
  await withPanel({}, ({ container }) => {
    const panel = panelOf(container);
    const renames = [...panel.querySelectorAll("button.fivehearts-rename")];
    const deletes = [...panel.querySelectorAll("button.fivehearts-delete")];
    assert.deepEqual(
      renames.map((button) => button.getAttribute("aria-label")),
      ["Rename fun", "Rename work"],
    );
    assert.deepEqual(
      deletes.map((button) => button.getAttribute("aria-label")),
      ["Delete fun", "Delete work"],
    );
    assert.ok(renames.every((button) => button.textContent === "✎"));
    assert.ok(deletes.every((button) => button.textContent === "✕"));
  });
});

test("Show songs is an item button with its label and calls its callback", async () => {
  await withPanel({}, ({ container, log }) => {
    const songs = panelOf(container).querySelector<HTMLButtonElement>("button.fivehearts-show-songs")!;
    assert.equal(songs.className, "fivehearts-item fivehearts-show-songs");
    assert.equal(songs.textContent, "Show songs ›");
    songs.click();
    assert.deepEqual(log, ["show"]);
  });
});

test("the main view's other buttons carry their classes and call their callbacks", async () => {
  await withPanel({}, ({ container, log }) => {
    const panel = panelOf(container);
    const button = (selector: string) => panel.querySelector<HTMLButtonElement>(selector)!;
    assert.equal(button("button.fivehearts-create").className, "fivehearts-item fivehearts-create");
    assert.equal(button("button.fivehearts-create").textContent, "+ Create category");

    button("button.fivehearts-create").click();
    button('button.fivehearts-pick[aria-pressed="false"]').click();
    button("button.fivehearts-rename").click();
    button("button.fivehearts-delete").click();
    assert.deepEqual(log, ["create", "choose fun", "rename fun", "remove fun"]);
  });
});

test("the main view has no Export ratings, no Import ratings and no reset button", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    const panel = panelOf(container);
    assert.equal(panel.querySelector("button.fivehearts-export"), null);
    assert.equal(panel.querySelector("button.fivehearts-import"), null);
    assert.equal(panel.querySelector("button.fivehearts-reset-plays"), null);
    assert.equal(panel.querySelector("button.fivehearts-reset"), null);
    assert.equal(panel.textContent?.includes("Export ratings"), false);
    assert.equal(panel.textContent?.includes("Import ratings"), false);
  });
});

test("the main view has no label and no Danger entry", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    const panel = panelOf(container);
    assert.equal(panel.querySelector("label"), null);
    assert.equal(panel.textContent?.includes("Danger"), false);
  });
});

test("Settings › is the entry of the main view that opens Settings, and calls onView with settings", async () => {
  await withPanel({}, ({ container, log }) => {
    const panel = panelOf(container);
    const settings = panel.querySelector<HTMLButtonElement>("button.fivehearts-to-settings")!;
    assert.equal(settings.className, "fivehearts-item fivehearts-to-settings");
    assert.equal(settings.textContent, "Settings ›");
    settings.click();
    assert.deepEqual(log, ["view settings"]);
  });
});

test("the Settings view has a Back button, Export ratings and Import ratings, and they call their callbacks", async () => {
  await withPanel({ view: "settings" }, ({ container, log }) => {
    const panel = panelOf(container);
    const button = (selector: string) => panel.querySelector<HTMLButtonElement>(selector)!;
    assert.equal(button("button.fivehearts-back").className, "fivehearts-item fivehearts-back");
    assert.equal(button("button.fivehearts-back").textContent, "‹ Back");
    assert.equal(button("button.fivehearts-export").className, "fivehearts-item fivehearts-export");
    assert.equal(button("button.fivehearts-export").textContent, "Export ratings");
    assert.equal(button("button.fivehearts-import").className, "fivehearts-item fivehearts-import");
    assert.equal(button("button.fivehearts-import").textContent, "Import ratings");
    assert.equal(panel.textContent?.includes("Danger"), false);
    assert.equal(panel.querySelector("button.fivehearts-show-songs"), null);

    button("button.fivehearts-export").click();
    button("button.fivehearts-import").click();
    button("button.fivehearts-back").click();
    assert.deepEqual(log, ["export", "import", "view main"]);
  });
});

test("the Settings view shows its title and the status line", async () => {
  await withPanel({ view: "settings", status: "Exported" }, ({ container }) => {
    const panel = panelOf(container);
    assert.equal(panel.querySelector(".fivehearts-title")?.textContent, "Settings");
    assert.equal(panel.querySelector("span.fivehearts-status")?.textContent, "Exported");
  });
});

test("the Settings view has Reset total views and Reset everything, both with the reset class and no filled style", async () => {
  await withPanel({ view: "settings" }, ({ container }) => {
    const panel = panelOf(container);
    const resetPlays = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset-plays")!;
    const reset = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset:not(.fivehearts-reset-plays)")!;
    assert.equal(resetPlays.className, "fivehearts-item fivehearts-reset fivehearts-reset-plays");
    assert.equal(resetPlays.textContent, "Reset total views");
    assert.equal(reset.className, "fivehearts-item fivehearts-reset");
    assert.equal(reset.textContent, "Reset everything");
    assert.equal(panel.querySelector(".fivehearts-danger"), null);
    assert.equal(panel.querySelector("div.fivehearts-note"), null);
  });
});

test("the Settings view lists Back, title, Export, Import, both resets and the status line in order", async () => {
  await withPanel({ view: "settings" }, ({ container }) => {
    assert.deepEqual(shapeOf(panelOf(container)), [
      "button.fivehearts-item.fivehearts-back",
      "div.fivehearts-title",
      "label",
      "div.fivehearts-title",
      "span.fivehearts-sync-status",
      "button.fivehearts-item.fivehearts-sync-now",
      "button.fivehearts-item.fivehearts-export",
      "button.fivehearts-item.fivehearts-import",
      "button.fivehearts-item.fivehearts-reset.fivehearts-reset-plays",
      "button.fivehearts-item.fivehearts-reset",
      "span.fivehearts-status",
    ]);
  });
});

test("the main view and the Settings view differ in the reset buttons: only Settings has them", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    assert.equal(panelOf(container).querySelector("button.fivehearts-reset-plays"), null);
    assert.equal(panelOf(container).querySelector("button.fivehearts-reset"), null);
  });
  await withPanel({ view: "settings" }, ({ container }) => {
    assert.ok(panelOf(container).querySelector("button.fivehearts-reset-plays"));
    assert.ok(panelOf(container).querySelector("button.fivehearts-reset"));
  });
});

test("the Settings view's Reset total views calls onResetPlays once and not onReset", async () => {
  await withPanel({ view: "settings" }, ({ container, log }) => {
    const resetPlays = panelOf(container).querySelector<HTMLButtonElement>("button.fivehearts-reset-plays")!;
    assert.equal(resetPlays.textContent, "Reset total views");
    resetPlays.click();
    assert.deepEqual(log, ["reset plays"]);
  });
});

test("the Settings view's Reset everything is always enabled, and its click calls onReset", async () => {
  await withPanel({ view: "settings" }, ({ container, log }) => {
    const panel = panelOf(container);
    const reset = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset:not(.fivehearts-reset-plays)")!;
    assert.equal(reset.textContent, "Reset everything");
    assert.equal(reset.disabled, false);
    assert.equal(panel.querySelector("div.fivehearts-note"), null);
    reset.click();
    assert.deepEqual(log, ["reset"]);
  });
});

test("the status line in Settings keeps its text and uses the fivehearts-status class", async () => {
  await withPanel({ view: "settings", status: "Imported" }, ({ container }) => {
    const status = panelOf(container).querySelector("span.fivehearts-status")!;
    assert.equal(status.textContent, "Imported");
    assert.equal(panelOf(container).querySelectorAll("span.fivehearts-status").length, 1);
  });
});

test("each category row shows its icon: solid for the active category, outline for the others", async () => {
  await withPanel({ active: "fun" }, ({ container }) => {
    const rows = [...panelOf(container).querySelectorAll(".fivehearts-row")];
    assert.equal(rows.length, 3);
    const heartFill = (row: Element) => row.querySelector(".fivehearts-row-icon path")?.getAttribute("fill");
    assert.equal(heartFill(rows[0]!), "none");
    assert.equal(heartFill(rows[1]!), "currentColor");
    assert.equal(heartFill(rows[2]!), "none");
  });
});

test("the overall row has no Icon button, and the other rows have one", async () => {
  await withPanel({}, ({ container }) => {
    const rows = [...panelOf(container).querySelectorAll(".fivehearts-row")];
    assert.equal(rows[0]!.querySelector("button.fivehearts-icon-toggle"), null);
    assert.equal(rows[1]!.querySelector("button.fivehearts-icon-toggle")?.textContent, "Icon");
    assert.equal(rows[2]!.querySelector("button.fivehearts-icon-toggle")?.textContent, "Icon");
  });
});

test("the Icon button asks the menu to open that row's strip", async () => {
  await withPanel({}, ({ container, log }) => {
    const rows = [...panelOf(container).querySelectorAll(".fivehearts-row")];
    rows[1]!.querySelector<HTMLButtonElement>("button.fivehearts-icon-toggle")!.click();
    assert.deepEqual(log, ["picking fun"]);
  });
});

test("an open strip has fifteen preset buttons, and the current preset is pressed", async () => {
  await withPanel({ picking: "fun", icons: { fun: "bolt" } }, ({ container }) => {
    const rows = [...panelOf(container).querySelectorAll(".fivehearts-row")];
    const choices = [...rows[1]!.querySelectorAll<HTMLButtonElement>("button.fivehearts-icon-choice")];
    assert.deepEqual(
      choices.map((choice) => choice.getAttribute("aria-label")),
      [
        "Use the heart icon",
        "Use the star icon",
        "Use the sparkle icon",
        "Use the bolt icon",
        "Use the flame icon",
        "Use the crown icon",
        "Use the diamond icon",
        "Use the bookmark icon",
        "Use the moon icon",
        "Use the note icon",
        "Use the leaf icon",
        "Use the vinyl icon",
        "Use the headphones icon",
        "Use the mic icon",
        "Use the face icon",
      ],
    );
    assert.deepEqual(
      choices.map((choice) => choice.getAttribute("aria-pressed")),
      [
        "false",
        "false",
        "false",
        "true",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
        "false",
      ],
    );
    assert.equal(rows[0]!.querySelectorAll("button.fivehearts-icon-choice").length, 0);
    assert.equal(rows[2]!.querySelectorAll("button.fivehearts-icon-choice").length, 0);
  });
});

test("choosing a preset calls onSetIcon with the category and the preset", async () => {
  await withPanel({ picking: "fun" }, ({ container, log }) => {
    const rows = [...panelOf(container).querySelectorAll(".fivehearts-row")];
    rows[1]!.querySelector<HTMLButtonElement>('button[aria-label="Use the moon icon"]')!.click();
    assert.deepEqual(log, ["set fun moon"]);
  });
});

test("the main view lists Show songs, categories, create, Settings and the status line, in that order", async () => {
  await withPanel({}, ({ container }) => {
    assert.deepEqual(shapeOf(panelOf(container)), [
      "button.fivehearts-item.fivehearts-show-songs",
      "hr",
      "div.fivehearts-title",
      "div",
      "button.fivehearts-item.fivehearts-create",
      "hr",
      "button.fivehearts-item.fivehearts-to-settings",
      "span.fivehearts-status",
    ]);
  });
});

test("the Settings view shows the Cloud sync title and the status text from syncStatus", async () => {
  await withPanel({ view: "settings", syncStatus: "Synced 14:30" }, ({ container }) => {
    const panel = panelOf(container);
    const titles = [...panel.querySelectorAll("div.fivehearts-title")].map((title) => title.textContent);
    assert.deepEqual(titles, ["Settings", "Cloud sync"]);
    assert.equal(panel.querySelector("span.fivehearts-sync-status")?.textContent, "Synced 14:30");
  });
});

test("Sync now calls onSyncNow once and no other callback", async () => {
  await withPanel({ view: "settings" }, ({ container, log }) => {
    const syncNow = panelOf(container).querySelector<HTMLButtonElement>("button.fivehearts-sync-now")!;
    assert.equal(syncNow.textContent, "Sync now");
    syncNow.click();
    assert.deepEqual(log, ["sync now"]);
  });
});

test("the Settings view shows Replace cloud copy under Sync now only when the copy can be replaced", async () => {
  await withPanel({ view: "settings", canReplaceCloud: true }, ({ container }) => {
    const replace = panelOf(container).querySelector<HTMLButtonElement>("button.fivehearts-sync-replace");
    assert.equal(replace?.textContent, "Replace cloud copy");
    assert.equal(replace?.previousElementSibling?.textContent, "Sync now");
  });
  await withPanel({ view: "settings", canReplaceCloud: false }, ({ container }) => {
    assert.equal(panelOf(container).querySelector(".fivehearts-sync-replace"), null);
  });
});

test("Replace cloud copy calls onReplaceCloud once and no other callback", async () => {
  await withPanel({ view: "settings", canReplaceCloud: true }, ({ container, log }) => {
    const replace = panelOf(container).querySelector<HTMLButtonElement>("button.fivehearts-sync-replace")!;
    replace.click();
    assert.deepEqual(log, ["replace cloud"]);
  });
});

test("the main view has no Cloud sync entry", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    const panel = panelOf(container);
    assert.equal(panel.querySelector(".fivehearts-sync-now"), null);
    assert.equal(panel.querySelector(".fivehearts-sync-status"), null);
    assert.equal(panel.textContent?.includes("Cloud sync"), false);
  });
});
