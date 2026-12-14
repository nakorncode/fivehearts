// Five-heart control: five buttons beside YouTube Music's like and dislike buttons in the player bar,
// and the drawing that any five-heart control shares. Each button holds one icon from icons.ts.

import { iconElement } from "./icons.ts";
import type { IconPreset } from "./icons.ts";
import { UI_CLASS } from "./style.ts";

export const PLAYER_HEARTS_CLASS = "fh-player-hearts";
export const RATING_CLASS = "fh-rating";

const HEART_COUNT = 5;
const LIKE_SELECTOR = "ytmusic-like-button-renderer";
const DISLIKE_SELECTOR = "ytmusic-dislike-button-renderer";
// Events a heart button must not pass on to the player bar, which handles them for its own buttons.
const STOPPED_EVENTS = ["click", "dblclick", "pointerdown", "mousedown"];

// Size and gap of the five-heart control. Colours come from BASE_CSS in style.ts.
// The solid icon colour comes from BASE_CSS too, so it is not repeated here.
export const CONTROL_CSS = `
.fh-rating {
  display: inline-flex;
  align-items: center;
  gap: 0;
}

.fh-rating button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  width: 20px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--fh-muted);
  font-size: 16px;
}

/* The icon's size is set by class, so a page rule on svg elements cannot shrink it. The button is taller than the icon,
   so the hit area is easier to press. */
.fh-rating button svg {
  display: block;
  flex: none;
  width: 18px;
  height: 18px;
}

.fh-player-hearts button {
  width: 24px;
  height: 24px;
  font-size: 22px;
}

.fh-player-hearts button svg {
  width: 22px;
  height: 22px;
}

.fh-title-play {
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.fh-title-play:hover {
  text-decoration: underline;
}
`;

export type BarTarget = { parent: Element; anchor: Element };

// Returns the parent of the dislike renderer and the renderer itself; the like renderer when there is no dislike one.
// Returns null when the bar has neither.
export function barTarget(bar: Element): BarTarget | null {
  const anchor = bar.querySelector(DISLIKE_SELECTOR) ?? bar.querySelector(LIKE_SELECTOR);
  if (anchor === null || anchor.parentElement === null) {
    return null;
  }
  return { parent: anchor.parentElement, anchor };
}

// Inserts the five-heart control after the dislike renderer once; a later call returns the same element.
// Returns null when the bar has no like or dislike renderer.
export function mountBarHearts(bar: Element, doc: Document, onRate: (hearts: number) => void): HTMLElement | null {
  const existing = bar.querySelector<HTMLElement>(`.${PLAYER_HEARTS_CLASS}`);
  if (existing !== null) {
    return existing;
  }
  const target = barTarget(bar);
  if (target === null) {
    return null;
  }
  const control = doc.createElement("div");
  control.className = `${UI_CLASS} ${PLAYER_HEARTS_CLASS} ${RATING_CLASS}`;
  for (let n = 1; n <= HEART_COUNT; n++) {
    const button = doc.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `Rate ${n} of ${HEART_COUNT} hearts`);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      onRate(n);
    });
    for (const type of STOPPED_EVENTS) {
      button.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    }
    control.appendChild(button);
  }
  target.parent.insertBefore(control, target.anchor.nextSibling);
  return control;
}

// Draws the icons of a five-heart control: the solid form up to the level, the outline above it.
// A button whose form is unchanged keeps its svg. Nothing is written when the arguments match the last draw.
export function drawHearts(
  control: HTMLElement,
  hearts: number,
  preset: IconPreset,
  enabled: boolean,
  doc: Document,
): void {
  const shown = `${enabled}:${hearts}:${preset}`;
  if (control.dataset.shown === shown) {
    return;
  }
  const buttons = Array.from(control.querySelectorAll<HTMLButtonElement>("button")).slice(0, HEART_COUNT);
  buttons.forEach((button, index) => {
    const solid = index + 1 <= hearts;
    const form = `${preset}-${solid ? "solid" : "outline"}`;
    if (button.dataset.icon !== form) {
      const icon = iconElement(preset, solid, doc);
      const current = button.querySelector("svg");
      if (current === null) {
        button.appendChild(icon);
      } else {
        button.replaceChild(icon, current);
      }
      button.dataset.icon = form;
    }
    button.disabled = !enabled;
  });
  control.dataset.shown = shown;
}
