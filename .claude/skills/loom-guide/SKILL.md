---
name: loom-guide
description: Say which loom skill to run now, what path it is part of and where that path ends, from the state of the repository, and change nothing. Use when the user asks what to do next, which loom skill fits, or how to start.
license: MIT
metadata:
  internal: true
---

# loom-guide

Reads the repository, shows the path it is on and recommends the next command. Chat in the user's language. It writes no file and
starts no other skill.


## Read

1. `AGENTS.md`: does it hold a loom block (between `<!-- loom:start` and `<!-- loom:end -->`)? That
   means loom is set up. Take the `Finish mode:` line in it; a missing line means `commit-branch`.
2. `docs/VISION.md`, and a file in `docs/decisions/` whose name ends in `-stack.md`: which setup steps
   are done. A stack record with a line starting with `open:` is not done.
3. Whether the repository holds source code. It is new when it holds only documents and loom files.
4. `docs/ROADMAP.md`: each row's Work and any `Set aside:` note under Notes.
5. `docs/work/*/spec.md` and `interview.md`: the `status` of each work item, and an interview with no spec.
6. `docs/work/*/questions.md`: any row whose status is `open`.
7. `docs/decisions/`: whether it holds a record, which decides whether `loom-retro` may be offered.

## Paths

| Path | Steps | Fits |
|---|---|---|
| setup | `loom-init`, `loom-setup-vision`, `loom-setup-stack`, `loom-roadmap` | a repository that is starting |
| unattended | `loom-roadmap`, `loom-autopilot`, `loom-review-proposed` | several plans, and an owner who leaves |
| attended | `loom-interview`, `loom-implement` | an owner who settles the choices |
| small | `loom-implement` | a small or clear change |

`loom-implement` writes the spec, reviews and closes the work, so `loom-spec` is an extra step only for
reading a spec before work. `loom-review-proposed` is needed only when `proposed` decisions wait.

## Choose

The first match wins:

| State | Path | Recommend |
|---|---|---|
| no loom block in `AGENTS.md` | setup | `loom-init` |
| a roadmap row with a `Set aside:` note | unattended | `loom-autopilot <Rn>` |
| a work item whose spec is `open` or `active`, or an interview with no spec | attended | `loom-implement <id>` |
| a questions file with an `open` row | unattended | `loom-review-proposed` |
| a new repository with no `docs/VISION.md` | setup | `loom-setup-vision` |
| a new repository with a vision and no stack record | setup | `loom-setup-stack` |
| a stack record with an `open:` line | none | `loom-setup-stack` |
| a roadmap row whose Work is `none` | unattended | `loom-roadmap <Rn>` |
| a roadmap row whose Status is `done` | none | `loom-prune-roadmap` |
| a vision and no `docs/ROADMAP.md` | setup | `loom-roadmap` |
| none of these | attended | `loom-interview` for a change to settle |

## Answer

Say these four lines, in the user's language after each label. In Path, the steps of the matched path are
joined with `->` and the current one is in brackets. A state whose path is `none` is on none of the four:
Path is then the recommended command alone, in brackets, and Ends says what that command leaves behind.

```text
Path: loom-interview -> [loom-implement]
Now:  work item 20261210-0900-login has an interview and no spec
Next: loom-implement 20261210-0900-login
Ends: merged into the default branch, not pushed
```

Ends says where the path stops, from the finish mode: `do-nothing` is reviewed and left uncommitted on the
work branch; `commit-branch` is committed on its branch for a person to merge; `commit-branch-merge` is
merged into the default branch, not pushed. A setup path ends with a roadmap.

Then give the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode. A reply with the letter is the user's order to run that item. Start
none until the user picks one.

Useful alternatives: `loom-autopilot <order>` for an owner who leaves, `loom-implement <what you want>`
for a small change, `loom-research` for one question that needs facts, `loom-release` to number and release
finished work, `loom-handoff` to stop and pass the work on, and `loom-update` to refresh loom in this
repository. A repository with code may be offered, as an alternative, `loom-setup-vision` when it has no
vision, or `loom-setup-stack` when it has a vision and no stack record. When
`docs/decisions/` holds a record, `loom-retro` may be one of the alternatives, and it is never the
recommended command.
