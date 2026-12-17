// The song table's top bar, filter bar and footer, drawn with Preact. The components take props and hold no state.
import { Fragment, h, type ComponentChildren, type VNode } from "preact";
import type { Order } from "./play.ts";
import type { TableFilter } from "./table-state.ts";

export type TableBarsProps = {
  // The number of rows shown so far, out of the total in matching.
  shown: number;
  filter: TableFilter;
  // Pairs of [category name, label], as the category select shows them.
  categories: Array<[string, string]>;
  // Video ids of the selected songs, across all rows.
  selected: string[];
  // Video ids of every song that matches the filter.
  matching: string[];
  // The message of the last play, or an empty string.
  result: string;
  // The scroll area with the rows; drawn between the filter bar and the footer.
  body?: ComponentChildren;
  // The Columns control; drawn in the top bar after Close.
  columnsMenu?: ComponentChildren;
  // The progress note of a details load, or an empty string.
  loading: string;
  // True while the details are being refreshed; the Refresh details button is then disabled.
  refreshing: boolean;
  onRefresh: () => void;
  onClose: () => void;
  // Called with the whole new filter after one of the filter controls changes.
  onFilter: (filter: TableFilter) => void;
  onPlay: (videoIds: string[], order: Order) => void;
};

const HEARTS = ["1", "2", "3", "4", "5"];

// The value of the select that fired the change event.
function selectValue(event: Event): string {
  return (event.currentTarget as HTMLSelectElement).value;
}

// Returns the top bar, the filter bar, the body and the footer, in that order, as one fragment.
export function tableBars(props: TableBarsProps): VNode {
  const { shown, filter, categories, selected, matching, result, body, columnsMenu, loading, refreshing, onRefresh, onClose, onFilter, onPlay } = props;
  const picked = selected.length;
  const rows = matching.length;

  const top = h(
    "div",
    { className: "fivehearts-table-bar" },
    h("button", { type: "button", onClick: () => onClose() }, "Close"),
    columnsMenu,
    h("button", { type: "button", disabled: refreshing, onClick: () => onRefresh() }, "Refresh details"),
  );

  const filters = h(
    "div",
    { className: "fivehearts-table-bar" },
    h("span", null, "Category"),
    h(
      "select",
      {
        "aria-label": "Category",
        value: filter.category ?? "",
        onChange: (event: Event) => {
          const value = selectValue(event);
          onFilter({ ...filter, category: value === "" ? null : value });
        },
      },
      // All comes first and has the value "", which means null in the filter.
      [["", "All"] as [string, string], ...categories].map(([name, label]) => h("option", { key: name, value: name }, label)),
    ),
    h("span", null, "Lowest hearts"),
    h(
      "select",
      {
        "aria-label": "Lowest hearts",
        value: String(filter.lowest),
        onChange: (event: Event) => onFilter({ ...filter, lowest: Number(selectValue(event)) }),
      },
      HEARTS.map((value) => h("option", { key: value, value }, value)),
    ),
    h("span", null, "Highest hearts"),
    h(
      "select",
      {
        "aria-label": "Highest hearts",
        value: String(filter.highest),
        onChange: (event: Event) => onFilter({ ...filter, highest: Number(selectValue(event)) }),
      },
      HEARTS.map((value) => h("option", { key: value, value }, value)),
    ),
  );

  const footer = h(
    "div",
    { className: "fivehearts-table-bar" },
    h("span", { className: "fivehearts-table-summary" }, `${rows} songs, ${picked} selected`),
    h("span", { className: "fivehearts-table-showing" }, `Showing ${shown} of ${rows}`),
    loading === "" ? null : h("span", { className: "fivehearts-table-loading", role: "status" }, loading),
    h(
      "div",
      { className: "fivehearts-table-pair" },
      h(
        "button",
        { type: "button", disabled: picked === 0, onClick: () => onPlay(selected, "given") },
        `Play selected (${picked})`,
      ),
      h(
        "button",
        { type: "button", disabled: picked === 0, onClick: () => onPlay(selected, "shuffle") },
        `Play selected shuffled (${picked})`,
      ),
    ),
    h(
      "div",
      { className: "fivehearts-table-pair" },
      h(
        "button",
        {
          type: "button",
          className: "fivehearts-table-primary",
          disabled: rows === 0,
          onClick: () => onPlay(matching, "given"),
        },
        `Play all matching (${rows})`,
      ),
      h(
        "button",
        { type: "button", disabled: rows === 0, onClick: () => onPlay(matching, "shuffle") },
        `Play all matching shuffled (${rows})`,
      ),
    ),
    h("span", { className: "fivehearts-table-result" }, result),
  );

  return h(Fragment, null, top, filters, body, footer);
}
