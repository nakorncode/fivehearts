---
id: <YYYYMMDD-HHmm-slug, equal to the folder name>
status: open
created: <ISO 8601 with offset>
kind: <feature | fix | chore>
---

# <Title: what changes for the user>

## Problem

<What is wrong today, from the user's point of view. Two short paragraphs at most.>

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | <what was chosen> | <reason that outlives the task> | <interview round, decision record, research record, or the user's words with date> |

Withdrawn: <rejected options, one line each, or "none">.

## Acceptance

- [ ] <observable behaviour, with the command or number that proves it>

## Out of scope

- <what this work deliberately leaves alone>

## Technical shape

<Modules, test seams and interfaces in words. Paths and code belong in the task files.>

## Registration points

<Each place outside the code that the change must also touch: the README skill table, the install lines of
loom-init, the managed block of the instruction file and its template, the copies and lock file from the
sync, the CHANGELOG, GLOSSARY.md, and the tests that name skills. Each line names the place, and either the
task whose `owns` holds it, or "not touched" with the reason. Write "none" when the change touches none of
them.>

## Risks and unverified facts

- <fact not yet checked, and what would settle it, or "none"; an unanswered question is a line
  starting with `undecided:`>

## Provenance

- <interview, research and decision records this rests on, or "none">
