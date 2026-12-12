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
    sync: false,
    view: "main",
    resetAllowed: true,
    onShowSongs: () => log.push("show"),
    onChoose: (name) => log.push(`choose ${name}`),
    onCreate: () => log.push("create"),
    onRename: (name) => log.push(`rename ${name}`),
    onRemove: (name) => log.push(`remove ${name}`),
    onExport: () => log.push("export"),
    onImport: () => log.push("import"),
    onSync: (on) => log.push(`sync ${on}`),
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

test("the main view has no Export ratings and no Import ratings button", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    const panel = panelOf(container);
    assert.equal(panel.querySelector("button.fivehearts-export"), null);
    assert.equal(panel.querySelector("button.fivehearts-import"), null);
    assert.equal(panel.textContent?.includes("Export ratings"), false);
    assert.equal(panel.textContent?.includes("Import ratings"), false);
  });
});

test("Settings › calls onView with settings, and Danger › calls onView with danger", async () => {
  await withPanel({}, ({ container, log }) => {
    const panel = panelOf(container);
    const settings = panel.querySelector<HTMLButtonElement>("button.fivehearts-to-settings")!;
    const danger = panel.querySelector<HTMLButtonElement>("button.fivehearts-to-danger")!;
    assert.equal(settings.className, "fivehearts-item fivehearts-to-settings");
    assert.equal(settings.textContent, "Settings ›");
    assert.equal(danger.className, "fivehearts-item fivehearts-to-danger");
    assert.equal(danger.textContent, "Danger ›");
    settings.click();
    danger.click();
    assert.deepEqual(log, ["view settings", "view danger"]);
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
    assert.equal(panel.querySelector("span.fivehearts-sync-status")?.textContent, "Exported");
    assert.equal(panel.querySelector("input.fivehearts-sync"), null);
  });
});

test("the Settings view has a Reset total views button after Import, and its click calls onResetPlays once", async () => {
  await withPanel({ view: "settings" }, ({ container, log }) => {
    const panel = panelOf(container);
    assert.deepEqual(shapeOf(panel), [
      "button.fivehearts-item.fivehearts-back",
      "div.fivehearts-title",
      "button.fivehearts-item.fivehearts-export",
      "button.fivehearts-item.fivehearts-import",
      "button.fivehearts-item.fivehearts-reset-plays",
      "span.fivehearts-sync-status",
    ]);
    const resetPlays = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset-plays")!;
    assert.equal(resetPlays.className, "fivehearts-item fivehearts-reset-plays");
    assert.equal(resetPlays.textContent, "Reset total views");
    resetPlays.click();
    assert.deepEqual(log, ["reset plays"]);
  });
});

test("the main view and the Danger view have no Reset total views button", async () => {
  await withPanel({ view: "main" }, ({ container }) => {
    assert.equal(panelOf(container).querySelector("button.fivehearts-reset-plays"), null);
  });
  await withPanel({ view: "danger" }, ({ container }) => {
    assert.equal(panelOf(container).querySelector("button.fivehearts-reset-plays"), null);
  });
});

test("the Danger view has a Back button, the title, the note, the reset button and the status line", async () => {
  await withPanel({ view: "danger", status: "Done" }, ({ container, log }) => {
    const panel = panelOf(container);
    assert.deepEqual(shapeOf(panel), [
      "button.fivehearts-item.fivehearts-back",
      "div.fivehearts-title",
      "div.fivehearts-note",
      "button.fivehearts-item.fivehearts-danger.fivehearts-reset",
      "span.fivehearts-sync-status",
    ]);
    assert.equal(panel.querySelector(".fivehearts-title")?.textContent, "Danger zone");
    assert.equal(
      panel.querySelector(".fivehearts-note")?.textContent,
      "Deletes every rating, category, song detail and loved date on this device. The browser's synced copy stays, so turning sync on later brings the ratings back.",
    );
    assert.equal(panel.querySelector("span.fivehearts-sync-status")?.textContent, "Done");
    panel.querySelector<HTMLButtonElement>("button.fivehearts-back")!.click();
    assert.deepEqual(log, ["view main"]);
  });
});

test("the Danger view with resetAllowed false disables the reset button and shows the hint", async () => {
  await withPanel({ view: "danger", resetAllowed: false }, ({ container, log }) => {
    const panel = panelOf(container);
    const reset = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset")!;
    assert.equal(reset.textContent, "Reset everything");
    assert.equal(reset.disabled, true);
    const hints = [...panel.querySelectorAll("div.fivehearts-note")].map((node) => node.textContent);
    assert.ok(hints.includes("Turn off Sync with browser account first."));
    reset.click();
    assert.deepEqual(log, []);
  });
});

test("the Danger view with resetAllowed true enables the reset button, and its click calls onReset", async () => {
  await withPanel({ view: "danger", resetAllowed: true }, ({ container, log }) => {
    const panel = panelOf(container);
    const reset = panel.querySelector<HTMLButtonElement>("button.fivehearts-reset")!;
    assert.equal(reset.disabled, false);
    const hints = [...panel.querySelectorAll("div.fivehearts-note")].map((node) => node.textContent);
    assert.equal(hints.includes("Turn off Sync with browser account first."), false);
    reset.click();
    assert.deepEqual(log, ["reset"]);
  });
});

test("the sync checkbox reflects its prop and calls back when changed", async () => {
  await withPanel({ sync: false }, ({ container, log }) => {
    const box = panelOf(container).querySelector<HTMLInputElement>("input.fivehearts-sync")!;
    assert.equal(box.type, "checkbox");
    assert.equal(box.checked, false);
    assert.equal(box.disabled, false);
    box.click();
    assert.deepEqual(log, ["sync true"]);
  });
  await withPanel({ sync: true }, ({ container, log }) => {
    const box = panelOf(container).querySelector<HTMLInputElement>("input.fivehearts-sync")!;
    assert.equal(box.checked, true);
    box.click();
    assert.deepEqual(log, ["sync false"]);
  });
});

test("the sync checkbox is disabled when the prop is null, because storage is blocked", async () => {
  await withPanel({ sync: null }, ({ container }) => {
    const box = panelOf(container).querySelector<HTMLInputElement>("input.fivehearts-sync")!;
    assert.equal(box.disabled, true);
    assert.equal(box.checked, false);
  });
});

test("the sync label and the status line keep their text and class", async () => {
  await withPanel({ status: "Synced" }, ({ container }) => {
    const label = panelOf(container).querySelector("label")!;
    assert.equal(label.textContent, "Sync with browser account");
    assert.ok(label.querySelector("input.fivehearts-sync"));
    const status = panelOf(container).querySelector("span.fivehearts-sync-status")!;
    assert.equal(status.textContent, "Synced");
  });
});

test("the main view keeps the order of the menu: Show songs, categories, create, Settings, Danger, sync, status", async () => {
  await withPanel({}, ({ container }) => {
    assert.deepEqual(shapeOf(panelOf(container)), [
      "button.fivehearts-item.fivehearts-show-songs",
      "hr",
      "div.fivehearts-title",
      "div",
      "button.fivehearts-item.fivehearts-create",
      "hr",
      "button.fivehearts-item.fivehearts-to-settings",
      "button.fivehearts-item.fivehearts-to-danger",
      "hr",
      "label",
      "span.fivehearts-sync-status",
    ]);
  });
});
