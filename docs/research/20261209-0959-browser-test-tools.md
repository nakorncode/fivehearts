---
id: 20261209-0959-browser-test-tools
created: 2026-12-09T09:59+07:00
work_item: none
status: current
superseded_by: none
---

# Which browser tool should test the userscript and extension locally?

## Question

Which tool should run the repository's browser tests of the userscript and the unpacked extension on the owner's Windows PC with a local Brave? The preference is CLI first, with MCP optional. Also: how do the LLM-driven browser agents (browser-use, agent-browser, Stagehand, Skyvern) compare for this repository?

The decision waiting on it: which test runner the userscript tests use, and whether to install a repository skill for browser work (through `loom-equip add`).

## Answer

Use Playwright's test runner and library for the deterministic tests. Launch the installed Brave through `executablePath` in a persistent context, pass the unpacked extension as flags, and serve music.youtube.com pages from local fixtures. This was run on this PC and worked with Brave 158. No MCP server is needed.

Keep LLM-driven agents out of the test suite. If an agent is wanted later for exploration, browser-use is the strongest CLI-first option reviewed. agent-browser is the other CLI-first option. Its installed 0.45.0 CLI drives Brave and loads the unpacked extension in a test on this PC (see Findings), so it can be used for quick CLI checks. The Playwright test runner stays the choice for the suite, because it has assertions and a test runner. Stagehand and Skyvern need model keys and cloud features. Chrome DevTools MCP officially supports only Chrome and Chrome for Testing, so it does not fit Brave.

Whatever the tool, tests use local fixtures. Automated access to live YouTube Music conflicts with its terms (see [20261208-1804-view-count-local-access](20261208-1804-view-count-local-access.md)).

## Findings

| Finding | State | Source |
|---|---|---|
| Playwright 1.65.1 (global npm install, no download) launched Brave 158.0.8127.108 through `executablePath` and read a page title. | verified | Probe run by the author on 2026-12-09. Launch shape in the Sources section. |
| With `ignoreDefaultArgs: ['--disable-extensions']` and `--disable-extensions-except` plus `--load-extension` pointing at the repository's `extension` folder, the control `#fivehearts-hearts` appeared and both fixture rows got `.fivehearts-row`. A run with no extension flags showed neither. | verified | Same probe; screenshot checked by the author. |
| The fixture was served by `route.fulfill` for `music.youtube.com`, so the probe sent no request to YouTube. | verified | Same probe. |
| Playwright docs: `executablePath` runs a browser that is not bundled, and the docs say "use at your own risk". | verified | https://playwright.dev/docs/api/class-browsertype (read by a researcher agent, 2026-12-09) |
| Playwright docs: Google Chrome and Edge removed the command-line flags for side-loading extensions. Extensions work only in Chromium, with a persistent context. Brave is not covered. | verified for Chrome and Edge; Brave verified only by the probe | https://playwright.dev/docs/chrome-extensions (same) |
| Playwright 1.65.1 expects Chromium 159 (revision 1255). The Brave used is Chromium 158, and the probe worked anyway. | verified | https://raw.githubusercontent.com/microsoft/playwright/v1.65.1/packages/playwright-core/browsers.json ; probe |
| `@playwright/cli` (microsoft/playwright-cli) is an interactive CLI, Apache-2.0. It runs a file with `run-code --filename`. Install: `npm install -g @playwright/cli@latest`, Node 20 or newer. Latest version and its date are not verified (npm returned HTTP 403). | verified (license, install); unverified (version, date) | https://github.com/microsoft/playwright-cli ; LICENSE raw file |
| Playwright MCP is Apache-2.0. It offers `--cdp-endpoint` and `--extension` attach modes. Its docs and schema disagree on browser names, and Brave is not listed. | verified | https://github.com/microsoft/playwright-mcp |
| Playwright Test agents (planner, generator, healer) write test files. The docs do not say whether those files run with `npx playwright test` and no LLM. | unverified | Settle by generating one spec and running it with no AI tool. https://playwright.dev/docs/test-agents |
| Chrome DevTools MCP is Apache-2.0 and "officially supports Google Chrome and Chrome for Testing only". | verified | https://github.com/ChromeDevTools/chrome-devtools-mcp |
| agent-browser is Apache-2.0. Latest release v0.45.0 was published 2026-11-25. It is a Rust CLI with a per-session daemon over CDP, and has `agent-browser mcp`. | verified (license, release date) | https://github.com/vercel-labs/agent-browser ; https://api.github.com/repos/vercel-labs/agent-browser/releases/latest |
| agent-browser 0.45.0 `--help` lists `--executable-path <path>` (env `AGENT_BROWSER_EXECUTABLE_PATH`). A run on this PC launched Brave 158.0.8127.108 and `navigator.brave.isBrave()` returned true. | verified | `agent-browser --help` on the scratchpad install; run by the author on 2026-12-09. |
| agent-browser 0.45.0 `--help` lists `--extension <path>` (env `AGENT_BROWSER_EXTENSIONS`). On a fixture served through `network route` for `https://music.youtube.com/*`, the repository extension ran: 2 rows marked, control present. | verified | Same run; content type `text/html`. The extension manifest was not changed. |
| agent-browser 0.45.0 `network route <url> --body <text>` serves a local response in place of a live URL. | verified | `--help` and the run above. |
| agent-browser's Brave run reported Chromium 158.0.8127.108 as behind stable 159.0.8154.58, which fixes CVEs. | verified as tool output | Same run. The owner should update Brave. |
| agent-browser could not open `brave://settings/shields` (ERR_NAME_NOT_RESOLVED). Brave Shields state is unverified. | verified (failure); unknown (Shields) | Same run. |
| With agent-browser's default fresh profile, four ad and tracking script hosts (doubleclick, googlesyndication, googletagservices, googleadservices) reach the network, so Brave does not block them. A control host (example.com) loads. The launch flags include `--disable-component-update` and `--disable-background-networking`, which stop Brave from downloading its filter lists into a new profile. | verified (observed); cause inferred from the flags | Probe runs on 2026-12-09 against a 127.0.0.1 page. |
| A profile first opened through Playwright with those two flags removed (`ignoreDefaultArgs`) blocked one of four hosts at 25 seconds and still only one at 50 seconds. A later run that reused that profile through agent-browser `--profile` blocked all four, and example.com still loaded. YouTube's own ads were not tested. | verified for four hosts; unknown for YouTube | Same probes. |
| agent-browser issue #422: `--executable-path` was silently ignored in v0.9.2. Current status unknown. | verified (old issue); unknown (current) | https://github.com/vercel-labs/agent-browser/issues/422 |
| browser-use is MIT. It documents `executable_path` and `user_data_dir`, CDP attach (with a README warning about an unauthenticated debug port), and `browser-use --mcp`. It needs an LLM. No extension option and no no-LLM mode are documented. | verified | https://github.com/browser-use/browser-use ; https://docs.browser-use.com/customize/browser/all-parameters |
| browser-use latest version is 1.0.12, released 2026-12-08. | verified | https://pypi.org/project/browser-use/ |
| Stagehand is MIT. Local runs need Chrome installed. No executable-path or CDP option is documented. `act`, `observe` and `extract` need a model key. Browserbase cloud is optional. The TypeScript package version is unknown (npm returned HTTP 403). | verified; TypeScript version unknown | https://github.com/browserbase/stagehand |
| Skyvern core is AGPL-3.0. Install `skyvern[server]`. CDP attach carries a README warning. An LLM key is required. MCP is supported. No local executable-path option is documented. Windows needs Rust and the C++ build tools. | verified | https://github.com/Skyvern-AI/skyvern |
| Registry install counts from `npx skills find`: vercel-labs/agent-browser@agent-browser 1.9M; microsoft/playwright-cli@playwright-cli 239.7K; browser-use/browser-use@browser-use 101K. Counts show popularity, not fit. | verified (counts) | `npx --yes skills@1.10.0 find browser automation playwright`, run 2026-12-09 |
| Whether an unpacked extension loads on Brave in agent-browser, browser-use, Stagehand or Skyvern is not documented. | unverified | Settle with one run per tool against the same fixture. |

## Sources

- https://playwright.dev/docs/api/class-browsertype
- https://playwright.dev/docs/chrome-extensions
- https://playwright.dev/docs/browsers
- https://playwright.dev/docs/test-agents
- https://raw.githubusercontent.com/microsoft/playwright/v1.65.1/packages/playwright-core/browsers.json
- https://github.com/microsoft/playwright-cli
- https://github.com/microsoft/playwright-mcp
- https://github.com/ChromeDevTools/chrome-devtools-mcp
- https://github.com/vercel-labs/agent-browser
- https://agent-browser.dev/installation
- https://github.com/vercel-labs/agent-browser/issues/422
- https://github.com/browser-use/browser-use
- https://docs.browser-use.com/customize/browser/all-parameters
- https://pypi.org/project/browser-use/
- https://github.com/browserbase/stagehand
- https://github.com/Skyvern-AI/skyvern

The primary pages above were read by researcher agents on 2026-12-09; the author did not re-read them. The probe was run by the author.

Launch shape used in the probe (paths shown as placeholders):

```js
const { chromium } = require('playwright');
const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
  executablePath: BRAVE_EXE,
  headless: false,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: [`--disable-extensions-except=${EXT_DIR}`, `--load-extension=${EXT_DIR}`],
});
await ctx.route(/^https:\/\/music\.youtube\.com\//, (route) =>
  route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: FIXTURE_HTML }));
```
