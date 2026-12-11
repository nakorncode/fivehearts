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
    onShowSongs: () => log.push("show"),
    onChoose: (name) => log.push(`choose ${name}`),
    onCreate: () => log.push("create"),
    onRename: (name) => log.push(`rename ${name}`),
    onRemove: (name) => log.push(`remove ${name}`),
    onExport: () => log.push("export"),
    onImport: () => log.push("import"),
    onSync: (on) => log.push(`sync ${on}`),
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

test("the other buttons carry their classes and call their callbacks", async () => {
  await withPanel({}, ({ container, log }) => {
    const panel = panelOf(container);
    const button = (selector: string) => panel.querySelector<HTMLButtonElement>(selector)!;
    assert.equal(button("button.fivehearts-create").className, "fivehearts-item fivehearts-create");
    assert.equal(button("button.fivehearts-create").textContent, "+ Create category");
    assert.equal(button("button.fivehearts-export").className, "fivehearts-item fivehearts-export");
    assert.equal(button("button.fivehearts-export").textContent, "Export ratings");
    assert.equal(button("button.fivehearts-import").className, "fivehearts-item fivehearts-import");
    assert.equal(button("button.fivehearts-import").textContent, "Import ratings");

    button("button.fivehearts-create").click();
    button("button.fivehearts-export").click();
    button("button.fivehearts-import").click();
    button('button.fivehearts-pick[aria-pressed="false"]').click();
    button("button.fivehearts-rename").click();
    button("button.fivehearts-delete").click();
    assert.deepEqual(log, ["create", "export", "import", "choose fun", "rename fun", "remove fun"]);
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

test("the panel keeps the order of the menu: Show songs, categories, create, export, import, sync, status", async () => {
  await withPanel({}, ({ container }) => {
    const shape = [...panelOf(container).children].map((node) => {
      const cls = node.className ? `.${node.className.split(" ").join(".")}` : "";
      return `${node.tagName.toLowerCase()}${cls}`;
    });
    assert.deepEqual(shape, [
      "button.fivehearts-item.fivehearts-show-songs",
      "hr",
      "div.fivehearts-title",
      "div",
      "button.fivehearts-item.fivehearts-create",
      "hr",
      "button.fivehearts-item.fivehearts-export",
      "button.fivehearts-item.fivehearts-import",
      "label",
      "span.fivehearts-sync-status",
    ]);
  });
});
