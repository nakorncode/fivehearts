# fivehearts

<!-- loom:start v:12 -->
## Working with loom

Specs, tasks and decisions live in the repository. Chat in the user's language; write documents in
English.

| To | Use the skill |
|---|---|
| say what the repository is for, once | `loom-setup-vision` |
| choose or record the stack, once | `loom-setup-stack` |
| note and order plans (optional) | `loom-roadmap` |
| settle open questions (optional) | `loom-interview` |
| write a spec and its tasks | `loom-spec` |
| work the tasks, writing the spec first when there is none | `loom-implement` |
| review finished work against the standards and the spec, and fix what the spec covers | `loom-review` |
| see the path you are on, which skill to run now and where it ends | `loom-guide` |
| prune finished rows and emptied notes from the roadmap | `loom-prune-roadmap` |
| release a version, or see how and which number comes next | `loom-release` |
| re-check a whole project against its decisions and specs, and judge a large change of stack | `loom-retro` |
| investigate a question | `loom-research` |
| pass work to another session | `loom-handoff` |
| manage this repository's skills | `loom-equip` |
| update, repair or reconfigure loom here (installed on your own machine) | `loom-update` |
| run an order unattended, for an owner who leaves: a plain sentence, roadmap row ids or a work item id; marks only unsure choices proposed (none in full mode) | `loom-autopilot` |
| review the proposed decisions an autopilot run left | `loom-review-proposed` |

- Finish mode: commit-branch-merge
- When `docs/VISION.md` exists, read it before planning work: it says what the repository is for.
- End every response with a next-actions menu of one to three items, lettered A, B and C, the recommended
  one first, in the user's language. Put a command to type, written for the harness in use, in a code
  block under its item. A reply with the letter is the user's order to run that item; start none until then.
  Give no menu when you end by asking a round of questions, and only one menu even when other instructions
  ask for one too.
- The interview is optional: a work item without one has its open questions settled by the model.
- Documents: `docs/work/<id>/` (`spec.md`, `interview.md`, `tasks/NN-slug.md`, `review.md`,
  `questions.md`), `docs/decisions/`, `docs/research/`, `docs/handoff/`, `docs/ROADMAP.md`,
  `docs/RELEASE.md`, `docs/VISION.md`, `GLOSSARY.md`. `<id>` is `YYYYMMDD-HHmm-<slug>`.
- Create only the files the current task needs, and keep loom's notes inside the work item. Leave
  documents and folders of other tools alone.
- `status` in frontmatter is the only record of progress. A task changes only the paths in its `owns`.
  A closed work item keeps its spec and its report; closing deletes its interview, task files and
  review, and git history keeps them.
- Check a change with the command this file names for the repository; loom runs no script of its own.
<!-- loom:end -->

## Stack

Read [the stack decision](docs/decisions/20261210-0935-stack.md) before planning or changing code. The
Rust code is the earlier native player and is no longer developed.

## Checks

- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` must pass.
- `npm --prefix extension run check` must pass (run `npm --prefix extension ci` first).
- After a change to the page, the manifest or sync, `npm --prefix extension run e2e` must pass too, and
  look at `extension/e2e/screenshots`. It needs `npx playwright install chromium` once.
- `cargo run --release --example smoke` and `pwsh scripts/measure.ps1` need the network and the helper programs in `.tools`.

## Looking around in a browser

- Explore with the `agent-browser` skill: use your own session name, load `extension/dist` with
  `--extension` into Playwright's Chromium (`--executable-path`; Google Chrome ignores the flag), and serve
  the page with `network route "https://music.youtube.com/*"`. Close the session afterwards.
- Automate local pages only. Local pages cannot show that YouTube Music changed its markup, so check the
  live site by hand, with the owner's browser, when a change depends on it.
