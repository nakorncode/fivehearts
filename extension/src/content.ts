import { startPage } from "./page.ts";

if (typeof document !== "undefined") {
  if (document.body) {
    startPage();
  } else {
    document.addEventListener("DOMContentLoaded", startPage, { once: true });
  }
}
