---
id: 01
status: done
blocked_by: []
owns: [extension/package.json, extension/package-lock.json, extension/tsconfig.json, extension/src/library.ts, extension/test/library.test.ts, .gitignore]
---

# TypeScript project and the pure library module

## Goal

The extension folder is a Node project, and every pure function of the userscript lives in a typed
module with the old tests ported.

## Acceptance

- [x] `npm --prefix extension run typecheck` passes with `strict`.
- [x] `node --test extension/test/library.test.ts` passes with as many tests as `userscript/test/fivehearts.test.js` has.
- [x] No `any` in `library.ts`.

## Notes

- Verified: typecheck exits 0 under `strict`; `library.test.ts` has 36 pass, 0 fail, the same 36 as `fivehearts.test.js`; `library.ts` has no `any` type.
- Changes: every top-level declaration of the moved block is exported; `package.json` also has a `name` field; the test adds type casts where the old tests pass partial or invalid data, and its fake storage returns `?? null`.

- `extension/package.json`: `"private": true`, `"type": "module"`, `"version": "0.1.0"`, `engines.node` `>=22.18`.
  devDependencies, exact versions: `typescript` 7.0.2, `esbuild` 0.28.2, `@types/node` 24 (latest 24.x),
  `jsdom` 31.0.1 and `@types/jsdom` (latest), `fflate` 0.8.4. Run `npm install` in `extension/`.
- Scripts: `typecheck` = `tsc -p tsconfig.json`; `test` = `node --test "test/*.test.ts"`;
  `build` = `node build.ts`; `pack` = `node pack.ts`; `store:publish` = `node publish.ts`;
  `check` = `npm run typecheck && npm run build && npm test`. `build.ts`, `pack.ts` and `publish.ts`
  come in later tasks.
- `tsconfig.json`: `target` ES2022, `lib` ES2022, DOM, DOM.Iterable, `module` nodenext, `types` node,
  `strict`, `noEmit`, `allowImportingTsExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`;
  include `src`, `test`, `*.ts`.
- `src/library.ts`: move lines 14 to 348 of `userscript/fivehearts.user.js` (constants and pure functions,
  not the `module.exports` line) with `export`, add types, keep comments and behaviour exactly. Export a
  type `Library { version: number; categories: string[]; ratings: Record<string, Record<string, number>> }`
  and a type `StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }`.
  Keep the runtime shape checks: stored data is untrusted.
- Port the test file with `import` from `../src/library.ts`; keep every case and assertion.
- `.gitignore`: add `extension/node_modules/` and `extension/dist/`.
- Do not delete or change anything under `userscript/`.
