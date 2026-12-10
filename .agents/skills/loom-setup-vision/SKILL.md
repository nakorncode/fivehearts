---
name: loom-setup-vision
description: Settle what a repository is for, once, and record it in docs/VISION.md. Use when a repository has just been set up, has no vision yet, or the user wants to say or change what the project is meant to be.
license: MIT
metadata:
  internal: true
---

# loom-setup-vision

Run once, at the start of a repository's life. Chat in the user's language; `docs/VISION.md` is English.

## 1. Look

Read `docs/VISION.md`. When it exists, say that the vision is already recorded and sum it up. Change only
what the user asks to change; when they ask for nothing, go to Next step.

Otherwise read the README, the instruction file and what code there is, so that you propose from facts and
do not ask what the files already answer.

## 2. Propose and ask

Post one plain-text round that covers each heading of `templates/vision.md` beside this file: the goal, the
users, the kind of project, what is in scope, what is out of scope and the constraints. For each, give your
proposal, from the user's words and the files, and say when it is a guess. When the user and the files have
said nothing yet, open the same round by asking what they want to build and for whom.

Then end the turn and wait. The goal is the owner's to set: write nothing before the answer. Accept loose
answers such as `recommended`. Ask again only for what is left unanswered and cannot be proposed.

## 3. Write

Write `docs/VISION.md` from the template with the answers. Keep it short: one screen. Record no stack in it,
which is the job of `loom-setup-stack`.

Commit the file as `docs: set the project vision`. When other changes are already staged, commit nothing and
name the path to commit. Do not push.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode. A reply with the letter is the user's order to run that item. Start
none until the user picks one. While the round waits for answers, no menu follows.

Recommend `loom-setup-stack`. The alternative is `loom-roadmap`, to note the plans first.
