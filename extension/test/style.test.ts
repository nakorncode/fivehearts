import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_CSS, POPOVER_CLASS, UI_CLASS } from "../src/style.ts";

type CssRule = { selectors: string[]; body: string };

function cssRules(css: string): CssRule[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selectors: match[1].trim().split(",").map((selector) => selector.trim()),
    body: match[2],
  }));
}

function declarations(body: string): string[] {
  return body
    .split(";")
    .map((declaration) => declaration.trim())
    .filter((declaration) => declaration.length > 0);
}

test("the class names are fh-ui and fh-popover", () => {
  assert.equal(UI_CLASS, "fh-ui");
  assert.equal(POPOVER_CLASS, "fh-popover");
});

test("the .fh-ui token block sets the colour tokens and the font", () => {
  const tokenRule = cssRules(BASE_CSS).find((rule) => rule.selectors.includes(".fh-ui"));
  assert.ok(tokenRule, "BASE_CSS has a .fh-ui rule");
  const declared = declarations(tokenRule.body);
  const expected = [
    "--fh-ink: #171512",
    "--fh-raised: #221F1A",
    "--fh-line: #3B352D",
    "--fh-text: #F2ECE4",
    "--fh-muted: #9D948A",
    "--fh-heart: #E4577A",
    '--fh-font: "Segoe UI Variable Text", "Segoe UI", Roboto, system-ui, sans-serif',
    "font-family: var(--fh-font)",
    "color: var(--fh-text)",
  ];
  for (const declaration of expected) {
    assert.ok(declared.includes(declaration), `.fh-ui declares ${declaration}`);
  }
});

test("button, select and checkbox use appearance none under .fh-ui", () => {
  const rules = cssRules(BASE_CSS);
  for (const selector of [".fh-ui button", ".fh-ui select", '.fh-ui input[type="checkbox"]']) {
    const found = rules.some(
      (rule) => rule.selectors.includes(selector) && declarations(rule.body).includes("appearance: none"),
    );
    assert.ok(found, `${selector} declares appearance: none`);
  }
});

test("a :focus-visible rule draws a 2px outline", () => {
  const found = cssRules(BASE_CSS).some(
    (rule) =>
      rule.selectors.some((selector) => selector.includes(":focus-visible")) &&
      declarations(rule.body).some((declaration) => declaration.startsWith("outline: 2px ")),
  );
  assert.ok(found, "a :focus-visible rule sets outline: 2px");
});

test("box-shadow appears once, inside .fh-popover", () => {
  assert.equal(BASE_CSS.match(/box-shadow/g)?.length, 1);
  const rule = cssRules(BASE_CSS).find((candidate) =>
    declarations(candidate.body).some((declaration) => declaration.startsWith("box-shadow:")),
  );
  assert.ok(rule, "a rule declares box-shadow");
  assert.ok(rule.selectors.includes(".fh-popover"), "the box-shadow rule is .fh-popover");
});

test("BASE_CSS has no text-transform, letter-spacing or monospace font", () => {
  assert.doesNotMatch(BASE_CSS, /text-transform/);
  assert.doesNotMatch(BASE_CSS, /letter-spacing/);
  assert.doesNotMatch(BASE_CSS, /monospace/i);
});

test("style.ts is a pure module with no imports", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = fs.readFileSync(path.join(here, "..", "src", "style.ts"), "utf8");
  assert.doesNotMatch(source, /^\s*import\s/m);
});
