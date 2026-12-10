// The one-time box that suggests heart categories to a new user.
import type { StorageLike } from "./library.ts";

export const PRESETS_KEY = "fivehearts.presets.v1";
export const PRESETS = ["fun", "slow", "deep meaning", "focus"];

// Shows the box unless it was answered before; add receives the ticked names.
export function offerPresets(storage: StorageLike, add: (names: string[]) => void): void {
  try {
    if (storage.getItem(PRESETS_KEY) !== null) {
      return;
    }
  } catch {
    return;
  }
  const box = document.createElement("div");
  box.id = "fivehearts-presets";
  box.style.cssText =
    "position: fixed; right: 12px; bottom: 130px; z-index: 2002; padding: 12px; background: #212121; color: #eee; border-radius: 8px; font: 13px/1.6 sans-serif;";
  const title = document.createElement("div");
  title.textContent = "Rate songs by mood too? Pick heart categories:";
  box.append(title);
  for (const name of PRESETS) {
    const label = document.createElement("label");
    label.style.display = "block";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = name;
    check.checked = true;
    label.append(check, ` ${name}`);
    box.append(label);
  }
  const close = (names: string[]) => {
    try {
      storage.setItem(PRESETS_KEY, "answered");
    } catch {
      // Storage was blocked or full; the box may show again.
    }
    box.remove();
    add(names);
  };
  for (const [text, ticked] of [["Add", true], ["No thanks", false]] as const) {
    const control = document.createElement("button");
    control.type = "button";
    control.textContent = text;
    control.addEventListener("click", () => {
      close(ticked ? Array.from(box.querySelectorAll<HTMLInputElement>("input:checked"), (input) => input.value) : []);
    });
    box.append(control);
  }
  for (const type of ["click", "keydown", "keyup", "pointerdown", "mousedown"]) {
    box.addEventListener(type, (event) => event.stopPropagation());
  }
  document.body.append(box);
}
