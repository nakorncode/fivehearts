# fivehearts

## loom

Read `docs/LOOM.md` before you start any work in this project, and follow it.

## Stack

Read [the stack decision](docs/decisions/20261211-1734-stack.md) before planning or changing code.

## Checks

- `npm --prefix extension run check` must pass (run `npm --prefix extension ci` first).
- After a change to the page, the manifest or sync, `npm --prefix extension run e2e` must pass too, and
  look at `extension/e2e/screenshots`. It needs `npx playwright install chromium` once.

## Looking around in a browser

- Explore with the `agent-browser` skill: use your own session name, load `extension/dist` with
  `--extension` into Playwright's Chromium (`--executable-path`; Google Chrome ignores the flag), and serve
  the page with `network route "https://music.youtube.com/*"`. Close the session afterwards.
- Automate local pages only. Local pages cannot show that YouTube Music changed its markup, so check the
  live site by hand, with the owner's browser, when a change depends on it.
