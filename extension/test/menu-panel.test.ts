import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { h, render } from "preact";
import { menuPanel, type MenuPanelProps } from "../src/menu-panel.ts";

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
  assert.equal(panel.className, "fivehearts-menu");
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
    assert.equal(panelOf(container).querySelector("[class*='fivehearts-sync']"), null);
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
