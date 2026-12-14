import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import {
  barTarget,
  CONTROL_CSS,
  drawHearts,
  mountBarHearts,
  PLAYER_HEARTS_CLASS,
  RATING_CLASS,
} from "../src/hearts-control.ts";
import { iconElement } from "../src/icons.ts";

function freshDocument(bodyHtml: string): Document {
  return new JSDOM(`<!doctype html><html><body>${bodyHtml}</body></html>`, {
    url: "https://music.youtube.com/",
  }).window.document;
}

// A player bar with a like and a dislike renderer, as the page has them.
const FULL_BAR =
  "<ytmusic-player-bar><div class=\"buttons\">" +
  "<ytmusic-like-button-renderer></ytmusic-like-button-renderer>" +
  "<ytmusic-dislike-button-renderer></ytmusic-dislike-button-renderer>" +
  "</div></ytmusic-player-bar>";

function barOf(document: Document): HTMLElement {
  const bar = document.querySelector<HTMLElement>("ytmusic-player-bar");
  assert.ok(bar);
  return bar;
}

function pathFills(svg: Element): string[] {
  return Array.from(svg.querySelectorAll("path")).map((path) => path.getAttribute("fill") ?? "");
}

// The declarations of the standalone rule for one selector in CSS, each trimmed and on one line.
function declarationsOf(css: string, selector: string): string[] {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  assert.ok(match, `CONTROL_CSS has no standalone rule for ${selector}`);
  return match[1]!
    .split(";")
    .map((declaration) => declaration.replace(/\s+/g, " ").trim())
    .filter((declaration) => declaration.length > 0);
}

function assertDeclarations(selector: string, expected: string[]): void {
  const declared = declarationsOf(CONTROL_CSS, selector);
  for (const declaration of expected) {
    assert.ok(declared.includes(declaration), `${selector} lacks "${declaration}"`);
  }
}

test("barTarget returns the dislike renderer's parent and the dislike renderer", () => {
  const document = freshDocument(FULL_BAR);
  const bar = barOf(document);
  const dislike = bar.querySelector("ytmusic-dislike-button-renderer");
  const target = barTarget(bar);
  assert.ok(target);
  assert.equal(target.anchor, dislike);
  assert.equal(target.parent, dislike?.parentElement);
});

test("barTarget uses the like renderer when there is no dislike renderer", () => {
  const document = freshDocument(
    "<ytmusic-player-bar><div class=\"buttons\"><ytmusic-like-button-renderer></ytmusic-like-button-renderer></div></ytmusic-player-bar>",
  );
  const bar = barOf(document);
  const like = bar.querySelector("ytmusic-like-button-renderer");
  const target = barTarget(bar);
  assert.ok(target);
  assert.equal(target.anchor, like);
  assert.equal(target.parent, like?.parentElement);
});

test("barTarget returns null without a like or dislike renderer", () => {
  const document = freshDocument("<ytmusic-player-bar><span>empty</span></ytmusic-player-bar>");
  assert.equal(barTarget(barOf(document)), null);
});

test("mountBarHearts inserts one player-hearts div with five buttons after the dislike renderer", () => {
  const document = freshDocument(FULL_BAR);
  const bar = barOf(document);
  const element = mountBarHearts(bar, document, () => {});
  assert.ok(element);
  assert.equal(element.tagName, "DIV");
  assert.equal(element.className.split(/\s+/).includes(PLAYER_HEARTS_CLASS), true);
  assert.equal(PLAYER_HEARTS_CLASS, "fh-player-hearts");
  assert.equal(element.querySelectorAll("button").length, 5);

  const dislike = bar.querySelector("ytmusic-dislike-button-renderer");
  assert.equal(dislike?.nextElementSibling, element);
  assert.equal(bar.querySelectorAll(`.${PLAYER_HEARTS_CLASS}`).length, 1);

  const labels = Array.from(element.querySelectorAll("button")).map((button) => button.getAttribute("aria-label"));
  assert.deepEqual(labels, [1, 2, 3, 4, 5].map((n) => `Rate ${n} of 5 hearts`));
});

test("mountBarHearts returns the same element and adds nothing on a second call", () => {
  const document = freshDocument(FULL_BAR);
  const bar = barOf(document);
  const first = mountBarHearts(bar, document, () => {});
  const second = mountBarHearts(bar, document, () => {});
  assert.ok(first);
  assert.equal(second, first);
  assert.equal(bar.querySelectorAll(`.${PLAYER_HEARTS_CLASS}`).length, 1);
  assert.equal(first.querySelectorAll("button").length, 5);
});

test("mountBarHearts returns null when the bar has no like or dislike renderer", () => {
  const document = freshDocument("<ytmusic-player-bar></ytmusic-player-bar>");
  assert.equal(mountBarHearts(barOf(document), document, () => {}), null);
});

test("clicking button n calls onRate(n)", () => {
  const document = freshDocument(FULL_BAR);
  const rated: number[] = [];
  const element = mountBarHearts(barOf(document), document, (n) => {
    rated.push(n);
  });
  assert.ok(element);
  const buttons = element.querySelectorAll<HTMLButtonElement>("button");
  buttons[3]!.click();
  buttons[0]!.click();
  assert.deepEqual(rated, [4, 1]);
});

test("the click, dblclick, pointerdown and mousedown of a heart button do not reach the bar", () => {
  const document = freshDocument(FULL_BAR);
  const bar = barOf(document);
  const element = mountBarHearts(bar, document, () => {});
  assert.ok(element);
  const reached: string[] = [];
  for (const type of ["click", "dblclick", "pointerdown", "mousedown"]) {
    bar.addEventListener(type, () => {
      reached.push(type);
    });
  }
  const button = element.querySelector<HTMLButtonElement>("button")!;
  const window = document.defaultView!;
  for (const type of ["click", "dblclick", "pointerdown", "mousedown"]) {
    button.dispatchEvent(new window.Event(type, { bubbles: true, cancelable: true }));
  }
  button.click();
  assert.deepEqual(reached, []);
});

test("drawHearts shows the solid form up to the level and the outline above it", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  drawHearts(element, 2, "heart", true, document);
  const buttons = Array.from(element.querySelectorAll("button"));
  const forms = buttons.map((button) => {
    const svg = button.querySelector("svg");
    assert.ok(svg);
    return pathFills(svg);
  });
  assert.deepEqual(forms[0], ["currentColor"]);
  assert.deepEqual(forms[1], ["currentColor"]);
  assert.deepEqual(forms[2], ["none"]);
  assert.deepEqual(forms[3], ["none"]);
  assert.deepEqual(forms[4], ["none"]);
  for (const button of buttons) {
    assert.equal(button.disabled, false);
    assert.equal(button.querySelectorAll("svg").length, 1);
  }
});

test("drawHearts uses the chosen preset for every button", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  drawHearts(element, 5, "moon", false, document);
  const expected = iconElement("moon", false, document);
  for (const button of element.querySelectorAll("button")) {
    const svg = button.querySelector("svg");
    assert.ok(svg);
    assert.equal(svg.querySelector("path")?.getAttribute("d"), expected.querySelector("path")?.getAttribute("d"));
  }
});

test("drawHearts with enabled false disables all five buttons", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  drawHearts(element, 3, "heart", false, document);
  const buttons = Array.from(element.querySelectorAll("button"));
  assert.equal(buttons.length, 5);
  for (const button of buttons) {
    assert.equal(button.disabled, true);
  }
});

test("a second drawHearts with the same arguments writes nothing to the DOM", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  drawHearts(element, 4, "bolt", true, document);
  const observer = new (document.defaultView!.MutationObserver)(() => {});
  observer.observe(element, { subtree: true, childList: true, attributes: true, characterData: true });
  drawHearts(element, 4, "bolt", true, document);
  const records = observer.takeRecords();
  observer.disconnect();
  assert.deepEqual(records, []);
});

test("drawHearts replaces only the svg of a button whose form changed", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  drawHearts(element, 2, "heart", true, document);
  const before = Array.from(element.querySelectorAll("svg"));
  drawHearts(element, 3, "heart", true, document);
  const after = Array.from(element.querySelectorAll("svg"));
  assert.equal(after[0], before[0]);
  assert.equal(after[1], before[1]);
  assert.notEqual(after[2], before[2]);
  assert.deepEqual(pathFills(after[2]!), ["currentColor"]);
  assert.deepEqual(pathFills(after[3]!), ["none"]);
});

test("hearts-control.ts never uses innerHTML", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "..", "src", "hearts-control.ts"), "utf8");
  assert.equal(source.includes("innerHTML"), false);
});

test("RATING_CLASS is fh-rating", () => {
  assert.equal(RATING_CLASS, "fh-rating");
});

test("the rating group is an inline row with no gap", () => {
  assertDeclarations(".fh-rating", ["display: inline-flex", "align-items: center", "gap: 0"]);
});

test("rating buttons are 20px wide and 24px tall, borderless, transparent and muted", () => {
  assertDeclarations(".fh-rating button", [
    "display: inline-flex",
    "align-items: center",
    "justify-content: center",
    "margin: 0",
    "width: 20px",
    "height: 24px",
    "padding: 0",
    "border: 0",
    "background: none",
    "color: var(--fh-muted)",
    "font-size: 16px",
  ]);
});

test("rating icons are 18px, set by class so a page rule on svg cannot shrink them", () => {
  assertDeclarations(".fh-rating button svg", ["display: block", "flex: none", "width: 18px", "height: 18px"]);
});

test("player bar rating buttons are 24px with 22px icons set by class", () => {
  assertDeclarations(".fh-player-hearts button", ["width: 24px", "height: 24px", "font-size: 22px"]);
  assertDeclarations(".fh-player-hearts button svg", ["width: 22px", "height: 22px"]);
});

test("the title play button resets to text, and underlines on hover", () => {
  assertDeclarations(".fh-title-play", [
    "border: 0",
    "background: none",
    "padding: 0",
    "color: inherit",
    "font: inherit",
    "text-align: left",
    "cursor: pointer",
  ]);
  assertDeclarations(".fh-title-play:hover", ["text-decoration: underline"]);
});

test("CONTROL_CSS does not depend on the fivehearts-row class", () => {
  assert.equal(CONTROL_CSS.includes("fivehearts-row"), false);
});

test("the player bar group carries both fh-player-hearts and fh-rating", () => {
  const document = freshDocument(FULL_BAR);
  const element = mountBarHearts(barOf(document), document, () => {});
  assert.ok(element);
  const classes = element.className.split(/\s+/);
  assert.equal(classes.includes(PLAYER_HEARTS_CLASS), true);
  assert.equal(classes.includes(RATING_CLASS), true);
});
