---
name: loom-prune-roadmap
description: Prune docs/ROADMAP.md of finished rows, emptied sections and notes that only tell a finished story, keeping every open idea. Use when the user wants to clean up, trim or prune the roadmap, or when it holds done rows.
license: MIT
metadata:
  internal: true
---

# loom-prune-roadmap

The roadmap is a notebook of what may come next. Finished work has its report, and git history keeps every
removed row, so this skill removes without asking. Chat in the user's language; the roadmap is English.

## Prune

Read `docs/ROADMAP.md` and the shape rules of `../loom-roadmap/SKILL.md`, and check the Status of each
row against its work item's spec, as `../loom-roadmap/SKILL.md` describes. When the roadmap is missing or no row
is `done` or `dropped`, say so and stop. Otherwise work in this order:

1. Choose the rows to remove. Remove each row whose Status is `done`. Move each row whose Status is `dropped`
   to the table under `## Not doing`, adding that phase before Notes when it is missing, as
   `../loom-roadmap/SKILL.md` describes. A moved row keeps its `Work` value, whether `dropped` or a work item id. A row of any other
   status stays, whatever its age. Only list the rows to remove now.
2. Read the note of each `done` row listed for removal, under `## Notes`. An open idea in it, such as a
   measured result to try again or a fact a kept row depends on, moves into the note of the kept row it
   belongs to, the row whose subject it concerns, written for that row. When no kept row fits the idea,
   take that row off the list: it stays with its note, and you say so.
3. Remove the listed `done` rows, and with each its `### R<n>` heading and note. Every idea that did not
   move is gone with its note. A moved `dropped` row keeps its note under `## Notes`, reason included.
4. Remove each phase section left with no rows, heading and table together. Keep `## Not doing` even when
   it is empty.
5. Reword each sentence of a kept note that names a removed `done` row, so that it names none.
6. Keep `Highest id used` as it is. Ids are never reused or renumbered.

A note under `## Notes` needs a `### R<n>` heading of a row that remains.

## Close

Commit `docs/ROADMAP.md` as `docs: prune the roadmap`.

Tell the user, in a few lines, which `done` rows and sections were removed, which `dropped` rows moved to
`## Not doing`, which ideas moved and where, and which done rows stayed and why.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode.
A reply with the letter is the user's order to run that item. Start none until the user picks one.

Recommend `loom-roadmap` to note or order the plans that remain, and `loom-guide` when the user does not
know what to do next.
