// The sync conflict dialog. It shows when this device and the cloud both changed, and asks the owner for one of
// three choices. ask resolves with the choice; Decide later, Escape and a backdrop click resolve null.
// Nothing is chosen by default, and focus starts on Decide later so that Enter cannot pick a choice.
import { Fragment, h, render, type VNode } from "preact";
import type { Library } from "./library.ts";
import type { Choice } from "./sync-rules.ts";
import { BASE_CSS, UI_CLASS } from "./style.ts";

export type ConflictInfo = {
  localSongs: number;
  cloudSongs: number;
  // The upload time of the cloud copy in milliseconds, and the device that wrote it; null when the cloud does not say.
  cloudTime: number | null;
  cloudBy: string | null;
};

export type SyncDialog = {
  ask: (info: ConflictInfo) => Promise<Choice | null>;
};

// The number of songs that hold at least one heart of 1 or more in some category. Entries with no valid level do not count.
export function songCount(library: Library): number {
  let count = 0;
  const ratings: unknown = library.ratings;
  if (ratings === null || typeof ratings !== "object") {
    return 0;
  }
  for (const levels of Object.values(ratings)) {
    if (levels === null || typeof levels !== "object") {
      continue;
    }
    if (Object.values(levels).some((level) => typeof level === "number" && Number.isFinite(level) && level >= 1)) {
      count += 1;
    }
  }
  return count;
}

// The local time of an instant as YYYY-MM-DD HH:mm, with every part zero padded.
export function formatWhen(ms: number): string {
  const when = new Date(ms);
  const pad = (part: number) => String(part).padStart(2, "0");
  const year = String(when.getFullYear()).padStart(4, "0");
  return `${year}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
}

// The line that describes the cloud copy. The time and the device are left out when the cloud does not give them.
function cloudLine(info: ConflictInfo): string {
  const base = `Cloud: ${info.cloudSongs} songs`;
  const parts: string[] = [];
  // A time that is not a valid date (NaN, Infinity, out of range) is left out like a missing one.
  if (info.cloudTime !== null && Number.isFinite(new Date(info.cloudTime).getTime())) {
    parts.push(`saved ${formatWhen(info.cloudTime)}`);
  }
  if (info.cloudBy !== null) {
    parts.push(`by ${info.cloudBy}`);
  }
  return parts.length === 0 ? base : `${base}, ${parts.join(" ")}`;
}

// The three choices in the order they are shown.
const CHOICES: Array<{ choice: Choice; label: string; className: string; hint: string }> = [
  {
    choice: "merge",
    label: "Merge",
    className: "fivehearts-merge",
    hint: "Keep this device's hearts and add what only the cloud has",
  },
  {
    choice: "cloud",
    label: "Use cloud",
    className: "fivehearts-use-cloud",
    hint: "Replace this device's hearts with the cloud copy",
  },
  {
    choice: "local",
    label: "Keep this device",
    className: "fivehearts-keep-device",
    hint: "Replace the cloud copy with this device's hearts",
  },
];

// The dialog's own rules come after BASE_CSS, which gives the buttons their look.
const STYLE = `${BASE_CSS}
#fivehearts-sync-dialog { position: fixed; inset: 0; z-index: 2001; display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.6); font-size: 14px; line-height: 1.4; }
#fivehearts-sync-dialog .fivehearts-sync-panel { display: flex; flex-direction: column; gap: 12px; box-sizing: border-box;
  width: min(420px, 92vw); padding: 16px; background: var(--fh-ink); border-radius: 12px; }
#fivehearts-sync-dialog h2 { margin: 0; font-size: 16px; }
#fivehearts-sync-dialog p { margin: 0; color: var(--fh-muted); }
#fivehearts-sync-dialog .fivehearts-sync-choice { display: flex; flex-direction: column; gap: 2px; }
#fivehearts-sync-dialog .fivehearts-sync-choice button { align-self: flex-start; padding: 6px 12px; border: 1px solid var(--fh-line); color: var(--fh-text); }
#fivehearts-sync-dialog .fivehearts-sync-actions { display: flex; justify-content: flex-end; }
#fivehearts-sync-dialog button.fivehearts-cancel { padding: 6px 12px; border: 1px solid var(--fh-line); color: var(--fh-muted); }
`;

type ViewProps = { info: ConflictInfo; choose: (choice: Choice | null) => void };

// The whole dialog: the style, the counts, the three choices with a hint each, and Decide later.
function ConflictView(props: ViewProps): VNode {
  return h(
    Fragment,
    null,
    h("style", null, STYLE),
    h(
      "div",
      { className: "fivehearts-sync-panel" },
      h("h2", null, "This device and the cloud both changed"),
      h("p", null, `This device: ${props.info.localSongs} songs`),
      h("p", null, cloudLine(props.info)),
      ...CHOICES.map((item) =>
        h(
          "div",
          { key: item.choice, className: "fivehearts-sync-choice" },
          h(
            "button",
            { type: "button", className: item.className, onClick: () => props.choose(item.choice) },
            item.label,
          ),
          h("p", { className: "fivehearts-sync-hint" }, item.hint),
        ),
      ),
      h(
        "div",
        { className: "fivehearts-sync-actions" },
        h(
          "button",
          { type: "button", className: "fivehearts-cancel", onClick: () => props.choose(null) },
          "Decide later",
        ),
      ),
    ),
  );
}

type OpenDialog = {
  root: HTMLElement;
  // The element that had focus before the first ask of this run, restored when the dialog closes for good.
  returnTo: HTMLElement | null;
  // Removes the dialog from the page without moving focus.
  detach: () => void;
  resolve: (choice: Choice | null) => void;
};

export function createSyncDialog(doc: Document): SyncDialog {
  // The dialog on the page, or null. Only one is open at a time.
  let current: OpenDialog | null = null;

  function ask(info: ConflictInfo): Promise<Choice | null> {
    let returnTo: HTMLElement | null;
    if (current !== null) {
      // A second ask replaces the open dialog: the first resolves with null, and the focus target stays the same.
      const replaced = current;
      current = null;
      returnTo = replaced.returnTo;
      replaced.detach();
      replaced.resolve(null);
    } else {
      returnTo = doc.activeElement as HTMLElement | null;
    }

    return new Promise<Choice | null>((resolve) => {
      const root = doc.createElement("div");
      root.id = "fivehearts-sync-dialog";
      root.classList.add(UI_CLASS);
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-modal", "true");
      root.setAttribute("aria-label", "Sync conflict");

      let settled = false;
      // Set when the dialog stops: a late event from a replaced or closed dialog does nothing.
      const detach = () => {
        settled = true;
        doc.removeEventListener("keydown", onEscape);
        render(null, root);
        root.remove();
      };
      const finish = (choice: Choice | null) => {
        if (settled) {
          return;
        }
        if (current?.root === root) {
          current = null;
        }
        detach();
        returnTo?.focus();
        resolve(choice);
      };
      const onEscape = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          finish(null);
        }
      };

      // Clicks and keys in the dialog must not reach the app's own handlers; Escape closes the dialog.
      for (const type of ["click", "keyup"]) {
        root.addEventListener(type, (event) => event.stopPropagation());
      }
      root.addEventListener("keydown", (event) => {
        event.stopPropagation();
        onEscape(event);
      });
      // A click closes the dialog only when the press also began on the backdrop.
      let pressedOnBackdrop = false;
      root.addEventListener("mousedown", (event) => {
        pressedOnBackdrop = event.target === root;
      });
      root.addEventListener("click", (event) => {
        if (event.target === root && pressedOnBackdrop) {
          finish(null);
        }
        pressedOnBackdrop = false;
      });
      doc.addEventListener("keydown", onEscape);

      const entry: OpenDialog = { root, returnTo, detach, resolve };
      current = entry;
      doc.body.append(root);
      render(h(ConflictView, { info, choose: finish }), root);
      // Decide later takes the focus, so that Enter cannot pick a destructive choice.
      root.querySelector<HTMLButtonElement>(".fivehearts-cancel")?.focus();
    });
  }

  return { ask };
}
