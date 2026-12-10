---
name: loom-setup-stack
description: Choose the stack of a repository, once, from its vision, and record the choice as a decision. Use when a new repository has a vision and no stack yet, or the stack a project already uses is not written down.
license: MIT
metadata:
  internal: true
---

# loom-setup-stack

Run once, before real work starts. Chat in the user's language; the record is English. The stack is the
language, the runtime, the main framework, the data store and where it runs.

## 1. Look

Read `docs/VISION.md`. Without it, say so, recommend `loom-setup-vision` and stop.

A file in `docs/decisions/` whose name ends in `-stack.md` means the stack is already recorded: sum it up and
stop. A change of it is judged by `loom-retro`.

## 2. A repository with code

Read the manifests and the build, test and deploy files, and record the stack in use, as section 4 says.
Propose no change. Say that `loom-retro` judges whether it should change.

## 3. A new repository

1. Check the facts that the choice rests on with `../loom-research/SKILL.md`, such as current versions,
   platform support and cost. Do not rely on what you remember.
2. Offer two or three options that can reach the goal. For each, give how it fits the goal and the
   constraints, what the owner must learn or pay, its main risk, and how well you know it, said as your own
   estimate.
3. Rank by fit to the goal and constraints first, then the owner's experience, then your familiarity.
   Recommend one and say why.
4. Post them in one plain-text round, ask what the owner already knows if the vision does not say, end the
   turn and wait. The owner chooses.

## 4. Record

Write `docs/decisions/<YYYYMMDD-HHmm>-stack.md` from `../loom-spec/templates/decision.md`, with
`work_item: none`. The name must end in `-stack.md`, which is how `loom-guide` finds it. State the choice,
why, the rejected options, and the research records it rests on.

Create no application code, build file or CI: setting up the project is the first piece of work. Tell the
owner to name the command that checks a change in the instruction file once there is one.

Commit the record and the research records as `docs: record the project stack`. When other changes are
already staged, commit nothing and name the paths to commit. Do not push.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode. A reply with the letter is the user's order to run that item. Start
none until the user picks one. While the round waits for answers, no menu follows.

Recommend `loom-roadmap`, to lay out the plans that reach the goal. The alternative is `loom-interview`, to
settle the first piece of work.
