// Shared stylesheet and design tokens for every extension surface.
// Pure module: it exports strings only, with no DOM access and no imports.

export const UI_CLASS = "fh-ui";
export const POPOVER_CLASS = "fh-popover";

export const BASE_CSS = `
.fh-ui {
  --fh-ink: #171512;
  --fh-raised: #221F1A;
  --fh-line: #3B352D;
  --fh-text: #F2ECE4;
  --fh-muted: #9D948A;
  --fh-heart: #E4577A;
  --fh-font: "Segoe UI Variable Text", "Segoe UI", Roboto, system-ui, sans-serif;
  font-family: var(--fh-font);
  color: var(--fh-text);
}

.fh-ui button, .fh-ui select, .fh-ui input[type="checkbox"] {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 8px;
  margin: 0;
  cursor: pointer;
  appearance: none;
}

.fh-ui input[type="checkbox"] {
  width: 16px;
  height: 16px;
  border: 1px solid var(--fh-muted);
  border-radius: 4px;
}

.fh-ui input[type="checkbox"]:checked {
  background: var(--fh-heart);
  border-color: var(--fh-heart);
}

.fh-ui select {
  background-color: var(--fh-raised);
  padding: 4px 24px 4px 8px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%239D948A' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 8px center;
}

.fh-ui :focus-visible {
  outline: 2px solid var(--fh-text);
  outline-offset: 2px;
}

.fh-ui button:disabled {
  opacity: .4;
  cursor: default;
}

.fh-ui button {
  transition: background-color 120ms;
}

/* The solid form of every category icon is drawn in the heart accent; outline forms keep the text colour. */
.fh-ui path[fill="currentColor"] {
  color: var(--fh-heart);
}

@media (prefers-reduced-motion: reduce) {
  .fh-ui * { transition: none; }
}

.fh-popover {
  background: var(--fh-raised);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, .45);
}
`;
