import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { h, render } from "preact";
import { tableBars, type TableBarsProps } from "../src/table-bars.ts";
import type { TableFilter } from "../src/table-state.ts";

const CATEGORIES: Array<[string, string]> = [
  ["overall", "Label overall"],
  ["fun", "Label fun"],
];

const FILTER: TableFilter = { category: "overall", lowest: 1, highest: 5 };

// Preact renders in the same tick, but the helper waits one turn anyway, as the table tests do.
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

// Renders the bars into a fresh jsdom page, runs the check, and always unmounts and closes the page.
async function withBars(
  props: Partial<TableBarsProps>,
  run: (page: { doc: Document; dom: JSDOM; container: Element; calls: Record<string, unknown[]> }) => void | Promise<void>,
): Promise<void> {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://music.youtube.com/" });
  Object.assign(globalThis, { document: dom.window.document });
  const doc = dom.window.document;
  const calls: Record<string, unknown[]> = { close: [], previous: [], next: [], filter: [], play: [] };
  const full: TableBarsProps = {
    page: 0,
    pages: 3,
    filter: FILTER,
    categories: CATEGORIES,
    selected: [],
    matching: ["a", "b", "c"],
    result: "",
    onClose: () => calls.close.push(true),
    onPrevious: () => calls.previous.push(true),
    onNext: () => calls.next.push(true),
    onFilter: (next) => calls.filter.push(next),
    onPlay: (videoIds, order) => calls.play.push([videoIds, order]),
    ...props,
  };
  const container = doc.createElement("div");
  doc.body.append(container);
  render(tableBars(full), container);
  await flush();
  try {
    await run({ doc, dom, container, calls });
  } finally {
    render(null, container);
    dom.window.close();
    Reflect.deleteProperty(globalThis, "document");
  }
}

function buttonByText(container: Element, text: string): HTMLButtonElement {
  const found = Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
    (button) => button.textContent === text,
  );
  assert.ok(found, `no button reads "${text}"`);
  return found;
}

test("the page text reads Page X of Y, counting pages from 1", async () => {
  await withBars({ page: 0, pages: 3 }, ({ container }) => {
    assert.equal(container.querySelector(".fivehearts-table-page")!.textContent, "Page 1 of 3");
  });
  await withBars({ page: 2, pages: 3 }, ({ container }) => {
    assert.equal(container.querySelector(".fivehearts-table-page")!.textContent, "Page 3 of 3");
  });
});

test("Previous is disabled on the first page and enabled after it", async () => {
  await withBars({ page: 0, pages: 3 }, ({ container }) => {
    assert.equal(buttonByText(container, "Previous").disabled, true);
  });
  await withBars({ page: 1, pages: 3 }, ({ container }) => {
    assert.equal(buttonByText(container, "Previous").disabled, false);
  });
});

test("Next is disabled on the last page and enabled before it", async () => {
  await withBars({ page: 2, pages: 3 }, ({ container }) => {
    assert.equal(buttonByText(container, "Next").disabled, true);
  });
  await withBars({ page: 1, pages: 3 }, ({ container }) => {
    assert.equal(buttonByText(container, "Next").disabled, false);
  });
});

test("the filter bar has three labelled controls: Category, Lowest hearts and Highest hearts", async () => {
  await withBars({}, ({ container, doc }) => {
    const labels = Array.from(container.querySelectorAll(".fivehearts-table-bar > span")).map((span) => span.textContent);
    assert.ok(labels.includes("Category"));
    assert.ok(labels.includes("Lowest hearts"));
    assert.ok(labels.includes("Highest hearts"));
    assert.ok(doc.querySelector('select[aria-label="Category"]'));
    assert.ok(doc.querySelector('select[aria-label="Lowest hearts"]'));
    assert.ok(doc.querySelector('select[aria-label="Highest hearts"]'));
  });
});

test("the hearts selects offer the options 1 to 5 and show the filter values", async () => {
  await withBars({ filter: { category: "fun", lowest: 2, highest: 4 } }, ({ container }) => {
    const lowest = container.querySelector<HTMLSelectElement>('select[aria-label="Lowest hearts"]')!;
    const highest = container.querySelector<HTMLSelectElement>('select[aria-label="Highest hearts"]')!;
    assert.deepEqual(Array.from(lowest.options).map((option) => option.value), ["1", "2", "3", "4", "5"]);
    assert.deepEqual(Array.from(highest.options).map((option) => option.value), ["1", "2", "3", "4", "5"]);
    assert.equal(lowest.value, "2");
    assert.equal(highest.value, "4");
  });
});

test("the category select lists the categories with their labels and shows the filter category", async () => {
  await withBars({ filter: { category: "fun", lowest: 1, highest: 5 } }, ({ container }) => {
    const category = container.querySelector<HTMLSelectElement>('select[aria-label="Category"]')!;
    assert.deepEqual(
      Array.from(category.options).map((option) => [option.value, option.textContent]),
      [
        ["overall", "Label overall"],
        ["fun", "Label fun"],
      ],
    );
    assert.equal(category.value, "fun");
  });
});

test("a change of a filter select reports the whole new filter", async () => {
  await withBars({}, ({ container, dom, calls }) => {
    const lowest = container.querySelector<HTMLSelectElement>('select[aria-label="Lowest hearts"]')!;
    lowest.value = "3";
    lowest.dispatchEvent(new dom.window.Event("change"));
    const category = container.querySelector<HTMLSelectElement>('select[aria-label="Category"]')!;
    category.value = "fun";
    category.dispatchEvent(new dom.window.Event("change"));
    assert.deepEqual(calls.filter, [
      { category: "overall", lowest: 3, highest: 5 },
      { category: "fun", lowest: 1, highest: 5 },
    ]);
  });
});

test("Play selected is disabled when no song is selected, and shows the count when some are", async () => {
  await withBars({ selected: [] }, ({ container }) => {
    const button = buttonByText(container, "Play selected (0)");
    assert.equal(button.disabled, true);
  });
  await withBars({ selected: ["a", "c"] }, ({ container }) => {
    const button = buttonByText(container, "Play selected (2)");
    assert.equal(button.disabled, false);
  });
});

test("Play all matching and Play all matching, shuffled are disabled when no rows match", async () => {
  await withBars({ matching: [] }, ({ container }) => {
    assert.equal(buttonByText(container, "Play all matching (0)").disabled, true);
    assert.equal(buttonByText(container, "Play all matching, shuffled (0)").disabled, true);
  });
  await withBars({ matching: ["a", "b", "c"] }, ({ container }) => {
    assert.equal(buttonByText(container, "Play all matching (3)").disabled, false);
    assert.equal(buttonByText(container, "Play all matching, shuffled (3)").disabled, false);
  });
});

test("the summary reads N songs, M selected, and the result text is shown", async () => {
  await withBars({ matching: ["a", "b", "c"], selected: ["b"], result: "Playing 1 song" }, ({ container }) => {
    assert.equal(container.querySelector(".fivehearts-table-summary")!.textContent, "3 songs, 1 selected");
    assert.equal(container.querySelector(".fivehearts-table-result")!.textContent, "Playing 1 song");
  });
});

test("Play selected reports the selected ids with the given order", async () => {
  await withBars({ selected: ["a", "c"] }, ({ container, calls }) => {
    buttonByText(container, "Play selected (2)").click();
    assert.deepEqual(calls.play, [[["a", "c"], "given"]]);
  });
});

test("Play all matching reports every matching id with the given order", async () => {
  await withBars({ matching: ["a", "b", "c"] }, ({ container, calls }) => {
    buttonByText(container, "Play all matching (3)").click();
    assert.deepEqual(calls.play, [[["a", "b", "c"], "given"]]);
  });
});

test("Play all matching, shuffled reports every matching id with the shuffle order", async () => {
  await withBars({ matching: ["a", "b", "c"] }, ({ container, calls }) => {
    buttonByText(container, "Play all matching, shuffled (3)").click();
    assert.deepEqual(calls.play, [[["a", "b", "c"], "shuffle"]]);
  });
});

test("the body is drawn between the filter bar and the footer", async () => {
  await withBars({ body: h("div", { className: "body-probe" }, "rows") }, ({ container }) => {
    const classes = Array.from(container.children).map((element) => element.className);
    assert.deepEqual(classes, ["fivehearts-table-bar", "fivehearts-table-bar", "body-probe", "fivehearts-table-bar"]);
  });
});

test("Close, Previous and Next report their clicks", async () => {
  await withBars({ page: 1, pages: 3 }, ({ container, calls }) => {
    buttonByText(container, "Close").click();
    buttonByText(container, "Previous").click();
    buttonByText(container, "Next").click();
    assert.deepEqual(calls.close, [true]);
    assert.deepEqual(calls.previous, [true]);
    assert.deepEqual(calls.next, [true]);
  });
});
