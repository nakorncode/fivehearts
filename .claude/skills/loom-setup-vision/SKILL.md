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

## 4. Decisions made for the old vision

Only when a recorded vision changed. Read the decisions in force in `docs/decisions/`, the stack record
among them, and list those that conflict with the new vision, each with the reason. When none conflicts, go
to Next step.

Offer to remove them in one plain-text round, then end the turn and wait. Change no record without the
owner's yes. Remove an approved one as section 4 of `../loom-spec/SKILL.md` replaces a decision: when a
part of it still binds, write a successor that restates that part, and delete the old file in the same
commit. When nothing in it still binds, delete it without a successor, except the stack record, which always
gets one, so that the code's old stack is not recorded again. A successor of the stack record keeps
a name ending in `-stack.md`, and holds
one line starting with `open:` for each part of the stack it drops, such as `open: main framework`, which
`loom-setup-stack` then chooses. It keeps the `open:` lines of the old record that are still unchosen. Commit
as `docs: drop decisions for the old vision`, under the staged-changes rule of section 3.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode. A reply with the letter is the user's order to run that item. Start
none until the user picks one. While the round waits for answers, no menu follows.

Recommend `loom-setup-stack`. The alternative is `loom-roadmap`, to note the plans first.
