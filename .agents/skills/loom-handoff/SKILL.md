---
name: loom-handoff
description: Save a handoff record so another session or person can continue the work. Use when the user wants to hand off, pause, wrap up a long session, move work to a fresh context, or pick a handoff record up.
license: MIT
metadata:
  internal: true
---

# loom-handoff

The reader has only the repository and this record. Chat in the user's language; the record is
English.

Adapted from mattpocock/skills (MIT).

1. Before writing, make sure `.gitignore` at the root of the repository lists `docs/handoff/`: create the
   file when it is missing, add the line when it is not there, and name the change in the reply. Then
   write `docs/handoff/<YYYYMMDD-HHmm-slug>.md` from `templates/handoff.md` beside this file, creating the
   folder when it is missing. Set its `target_repository` to the folder name of the repository the next
   session works in, such as `loom`, never a path.
2. Link to specs, tasks, decisions and commits instead of retelling them. Record what exists nowhere
   else: where things stand, what was tried, what was checked and how, and the next action.
3. Fill `## Recheck` with the commands or reads that show the State still holds, one per line: the
   branch and its last commit, the check command, the file a claim rests on. A claim about what a loom
   skill does names the path of its `SKILL.md` on a line of its own. The reader runs them first.
4. Leave out secrets and personal data. The record is temporary and is never committed; `.gitignore`
   keeps it out.
5. Delete earlier `active` records for the same work, after copying what still holds into this one; never
   leave a `superseded` record behind.
6. Give the user the file path to pass to the next session. Do not ask whether to commit: the record is
   gitignored.

## Picking a record up

Given the path of a record, read it and compare its `target_repository` with the folder name of this
checkout; when they differ, stop before any Recheck line runs and name the repository the record is for.
Otherwise, run its Recheck lines before anything else. The reader also reads each loom skill file a claim
names as it is now, before it trusts the claim; a claim the file no longer supports is a difference like any
other. Say what differs from the State, such as a moved branch, a missing commit, a failing check or a changed
skill. Start from the Next step only when nothing differs, or when the owner agrees to the state as it now
is; with no owner present, stop and report the differences. Once the next session starts from the Next step,
delete the record and say so in the reply. When a difference stopped the pick-up, the record stays until the
owner settles it.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode. Add the work item id when there is one.
A reply with the letter is the user's order to run that item. Start none until the user picks one.

Recommend what to type in the next session, with the record's path, for example
`loom-implement <id>`.
