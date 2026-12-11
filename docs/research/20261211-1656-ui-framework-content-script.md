---
id: 20261211-1656-ui-framework-content-script
created: 2026-12-11T16:56+07:00
work_item: none
status: current
superseded_by: none
---

# Should the extension's menu and song table use a UI framework such as SolidJS, Preact, Svelte or Lit?

## Question

Should the menu and the song table of this Chrome MV3 content script (on music.youtube.com, TypeScript, esbuild, no runtime
dependencies yet) use a UI framework, and if so which one? The decision that waits on this is whether to replace the stack
record `20261210-0935-stack`, which says "Framework: none for now" and that a UI framework would be a new decision that
replaces it.

## Answer

No framework is chosen; that is the owner's decision. Of the four, Preact is the smallest measured (5,045 B gzip for the
whole package), needs no compiler plugin, and in the one source file checked builds DOM without HTML strings. That matters
because `music.youtube.com` sends `require-trusted-types-for 'script'`. Solid, Svelte and Lit write HTML strings through
their templates, and Solid and Svelte need extra build steps or have an unmeasured runtime. Whether those HTML-string paths
break inside a content script is unverified; a test settles it (see Findings).

## Findings

Sizes are whole-package numbers from bundlephobia, gzipped. They are not what a content script would ship after tree-shaking.

| Finding | State | Source |
|---|---|---|
| solid-js 2.0.5 is MIT; the whole entry is 48,371 B gzip | verified | https://bundlephobia.com/api/size?package=solid-js@2.0.5 ; https://registry.npmjs.org/solid-js/latest |
| @solidjs/web 2.0.5 (the DOM renderer, split out in 2.x) is MIT; 16,263 B gzip | verified | https://bundlephobia.com/api/size?package=@solidjs/web@2.0.5 |
| Solid 2.0 runtime reported at about 20.3 KB brotli, up from 4.8 KB in 1.x | unverified (secondary blog only) | https://byteiota.com/solidjs-2-async-signals-smaller-api/ ; settle by minifying a one-component esbuild bundle |
| preact 11.3.0 is MIT; the whole entry is 5,045 B gzip | verified | https://bundlephobia.com/api/size?package=preact@11.3.0 |
| Preact's own "3kB" claim | unverified (site not fetched) | https://preactjs.com/ |
| svelte 5.60.2 is MIT; its entry includes the compiler, 11,892 B gzip | verified for the entry; runtime size unverified | https://bundlephobia.com/api/size?package=svelte@5.60.2 ; settle by minifying a one-component bundle |
| lit 3.3.3 is BSD-3-Clause; the whole entry is 6,024 B gzip | verified | https://bundlephobia.com/api/size?package=lit@3.3.3 |
| solid-js 2.0.5 `dist/solid.js` has no eval, Function constructor, innerHTML or trustedTypes use | verified (unminified build read) | https://unpkg.com/solid-js@2.0.5/dist/solid.js |
| @solidjs/web 2.0.5 `dist/web.js` sets `innerHTML` for template rendering through an optional trusted-types policy hook; no eval | verified for the code read; the hook's export name unverified | https://unpkg.com/@solidjs/web/dist/web.js |
| preact 11.3.0 `src/diff/index.js` has no eval, Function or trustedTypes; innerHTML only for `dangerouslySetInnerHTML` | verified for one file; the rest of `src/` not checked | https://raw.githubusercontent.com/preactjs/preact/main/src/diff/index.js |
| svelte 5.60.2 client renders templates by setting innerHTML through a policy named `svelte-trusted-html`; no eval in the excerpt read | verified for the template path; a full runtime grep unverified | https://raw.githubusercontent.com/sveltejs/svelte/main/packages/svelte/src/internal/client/dom/template.js |
| lit-html 3.3.3 writes `el.innerHTML` and creates a policy named `lit-html`; lit-element and reactive-element not checked | verified for lit-html | https://raw.githubusercontent.com/lit/lit/main/packages/lit-html/src/lit-html.ts |
| Chrome: an isolated-world content script gets its own CSP, which blocks eval and external scripts; the page CSP applies only to the main world | verified | https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts |
| `music.youtube.com` sends `require-trusted-types-for 'script'`, and a separate `script-src` CSP with a nonce, `'unsafe-inline'`, `'unsafe-eval'` and `https:` | verified for a HEAD request on 2026-12-11 at 16:56 (`curl -sI https://music.youtube.com/`) | the same command; the header is read, not the page body |
| Chrome's YouTube post says YouTube enforces Trusted Types from 25 July 2024, and that extensions that do not comply "may stop working"; the post does not mention music.youtube.com | verified | https://developer.chrome.com/blog/trusted-types-on-youtube |
| Whether Chrome applies the page's Trusted Types enforcement to a content script's isolated world | unverified. Sources conflict: the W3C wiki says isolated worlds are not affected; Chrome's post warns of breakage; a Chromium forum tester found none. Settle with an e2e test that serves a page with `require-trusted-types-for 'script'`, loads the extension, and checks the menu builds and no TypeError or violation is raised | https://github.com/w3c/trusted-types/wiki/Effects-of-deploying-Trusted-Types-on-browser-extension-developers ; https://groups.google.com/a/chromium.org/g/chromium-extensions/c/kZkpKcCNawI |
| The current extension source has no innerHTML, insertAdjacentHTML, outerHTML, createContextualFragment, eval or `new Function` | verified | grep over `extension/src` on 2026-12-11, no matches |
| Rewriting `menu.ts` (207 lines) and `table-dialog.ts` (331 lines) is the cost of moving to a framework | line counts verified; the rewrite effort is not estimated | `wc -l extension/src/*.ts` |
| Preact: esbuild `jsx: 'automatic'` with `jsxImportSource: 'preact'`, no compiler plugin | partly verified: esbuild's content-types page confirms the JSX options; the full option text was not read | https://esbuild.github.io/content-types/ ; https://raw.githubusercontent.com/preactjs/preact/main/package.json |
| Solid needs a Babel-based transform; the community `esbuild-plugin-solid` runs @babel/core. The official esbuild guidance was not found | verified for the plugin's approach | https://unpkg.com/esbuild-plugin-solid@0.6.0/README.md ; https://github.com/solidjs/solid/issues/2557 |
| Svelte 5 has no official esbuild plugin; community plugins exist (`esbuild-svelte`, `@hyrious/esbuild-plugin-svelte`); their maintenance was not checked | verified that no official plugin was found | https://www.npmjs.com/package/esbuild-svelte ; https://www.npmjs.com/package/@hyrious/esbuild-plugin-svelte |
| Lit: `html` tagged templates need no compiler; decorators need a compiler step | verified | https://lit.dev/docs/components/decorators/ |
| Preact and Lit export maps have no browser or node condition, so node:test needs no resolve setting; the jsdom run itself is unverified | verified for the export maps | https://raw.githubusercontent.com/preactjs/preact/main/package.json ; https://unpkg.com/lit@3.3.3/package.json |
| Solid and Svelte export maps pick their server build unless the `browser` condition is set; the node:test flag is unverified (Svelte's docs say set it for Vitest) | verified for the export maps and Svelte's Vitest setting | https://unpkg.com/solid-js@2.0.5/package.json ; https://raw.githubusercontent.com/sveltejs/svelte/main/packages/svelte/package.json ; https://svelte.dev/docs/svelte/testing |
| Reactive state for the table (for example Preact Signals) and its size were not checked | unverified | settle by reading the @preact/signals package page |
| Licences: solid-js, @solidjs/web, preact and svelte are MIT; lit is BSD-3-Clause | verified | the registry pages listed above |

## Sources

- https://registry.npmjs.org/solid-js/latest
- https://registry.npmjs.org/@solidjs/web/latest
- https://registry.npmjs.org/preact/latest
- https://registry.npmjs.org/svelte/latest
- https://registry.npmjs.org/lit/latest
- https://bundlephobia.com/api/size?package=solid-js@2.0.5
- https://bundlephobia.com/api/size?package=@solidjs/web@2.0.5
- https://bundlephobia.com/api/size?package=preact@11.3.0
- https://bundlephobia.com/api/size?package=svelte@5.60.2
- https://bundlephobia.com/api/size?package=lit@3.3.3
- https://unpkg.com/solid-js@2.0.5/dist/solid.js
- https://unpkg.com/solid-js@2.0.5/package.json
- https://unpkg.com/@solidjs/web/dist/web.js
- https://raw.githubusercontent.com/preactjs/preact/main/src/diff/index.js
- https://raw.githubusercontent.com/preactjs/preact/main/package.json
- https://raw.githubusercontent.com/sveltejs/svelte/main/packages/svelte/src/internal/client/dom/template.js
- https://raw.githubusercontent.com/sveltejs/svelte/main/packages/svelte/package.json
- https://raw.githubusercontent.com/lit/lit/main/packages/lit-html/src/lit-html.ts
- https://unpkg.com/lit@3.3.3/package.json
- https://lit.dev/docs/components/decorators/
- https://unpkg.com/esbuild-plugin-solid@0.6.0/README.md
- https://github.com/solidjs/solid/issues/2557
- https://esbuild.github.io/content-types/
- https://svelte.dev/docs/svelte/testing
- https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- https://developer.chrome.com/blog/trusted-types-on-youtube
- https://github.com/w3c/trusted-types/wiki/Effects-of-deploying-Trusted-Types-on-browser-extension-developers
- https://groups.google.com/a/chromium.org/g/chromium-extensions/c/kZkpKcCNawI
- `curl -sI https://music.youtube.com/` (run 2026-12-11 16:56, header lines only)
- `grep` over `extension/src` (2026-12-11)
