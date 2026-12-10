// Answers the "still listening?" dialog. The element names are YouTube Music's own and may change.
import type { StorageLike } from "./library.ts";

export const KEEP_KEY = "fivehearts.keepplaying.v1";
const DIALOG = "ytmusic-you-there-renderer";

function shown(node: Element): boolean {
  for (let current: Element | null = node; current; current = current.parentElement) {
    const style = (current as HTMLElement).style;
    if (current.hasAttribute("hidden") || current.getAttribute("aria-hidden") === "true" || style?.display === "none") {
      return false;
    }
  }
  return true;
}

export function keepPlayingOn(storage: StorageLike | null): boolean {
  try {
    return storage?.getItem(KEEP_KEY) === "on";
  } catch {
    return false;
  }
}

// One run of the page's timer. The setting is read each time, so a change applies at once.
export function checkStillThere(storage: StorageLike | null, document: Document): boolean {
  return keepPlayingOn(storage) && answerStillThere(document);
}

// Returns true when a dialog was answered.
export function answerStillThere(document: Document): boolean {
  const dialog = document.querySelector(DIALOG);
  if (!dialog || !shown(dialog)) {
    return false;
  }
  const control = dialog.querySelector<HTMLElement>("button") ?? document.querySelector<HTMLElement>("ytmusic-popup-container");
  control?.click();
  const video = document.querySelector("video");
  if (video?.paused) {
    void video.play()?.catch(() => {
      // The browser refused; the user can press play.
    });
  }
  return true;
}
