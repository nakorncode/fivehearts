---
name: loom-setup-stack
description: Choose the stack of a repository, once, from its vision, and record the choice as a decision. Use when a new repository has a vision and no stack yet, or the stack a project already uses is not written down, or its stack record has a part marked open.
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

The exception is a record with a line starting with `open:`, which names a part that a change of vision
dropped. Choose only the open parts, by the steps of section 3, even when the repository has code: the code
still shows what was dropped. A part the owner states is still compared with its alternatives, as section 3
says, and the owner's choice stands. Then, as section 4 says, write a
successor that holds the parts that still bind and the new choices, with no `open:` line, and delete the old
record in the same commit. When the code differs from the successor, the successor also says how and names the
migration, as section 2 does for a target.

## 2. A repository with code

Read the manifests and the build, test and deploy files, and record the stack in use, as section 4 says.
Propose no change. Say that `loom-retro` judges whether it should change.

When the owner states a target stack that differs from the code, the target is the choice to record. The
record also says how the current code differs, including code the owner has abandoned, and names the
migration as a work item still to start. Take the target as given: ask only for a part of the stack it
leaves open and the code cannot answer, and do not judge whether the change is worth it, which
`loom-retro` does when the owner asks. Create no work item here.

## 3. A new repository

1. Research the candidates with `../loom-research/SKILL.md`, starting from the goal in `docs/VISION.md`. Look
   for what teams use now, in the current period, not what is most starred or oldest. For each candidate,
   record with its date:
   - the current version and when it was released;
   - the star count and how fast it grew over a short recent window, such as the last 30 to 90 days, from a
     trend source;
   - the star count of the most popular option in the same role, to see the gap;
   - whether the packages it depends on run under Node, and how well its dependencies are maintained;
   - recent maintenance activity, platform support and cost.
   Stars alone never decide. A candidate with fewer than 10,000 stars is flagged as a risk. It may be
   recommended only when its recent trend and maintenance justify it, and the record says why. A candidate
   with a very wide gap to the most popular option carries an ecosystem risk, and the record says so. Do not
   rely on what you remember.
2. Offer two or three options that can reach the goal. When the owner has already named a stack, that stack is
   one of the options and is compared the same way; the research still runs. For each option, give:
   - how it fits the goal and the constraints;
   - what the owner must learn or pay;
   - its main risk;
   - the research facts from step 1, with their dates;
   - what you already know about it, labelled as your own prior knowledge, which may be out of date and is
     never a reason on its own.
   Show the options side by side, with the pros and cons of each in parallel rows, so the owner compares them
   before choosing.
3. Rank by fit to the goal and constraints first, then the recent trend and maintenance evidence from step 1,
   then the owner's experience. Your own familiarity comes last and cannot decide a ranking alone. Recommend one
   and say why. When the owner has named a stack and the research does not support it, say so plainly and
   state the evidence; the owner still chooses.
4. Post the comparison in one plain-text round, ask what the owner already knows if the vision does not say,
   end the turn and wait. The owner chooses. Write the record only after that choice.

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

When the record names a migration, recommend `loom-interview` to settle it, with `loom-roadmap` as the
alternative, to note it for later.
