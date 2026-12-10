---
name: loom-retro
description: Re-check a whole project against its earlier decisions and specs, and advise on whether a large change of stack is worth its risk and cost, most of all early in a project's life. Each judgment is written as a research record. Use when the owner asks to re-check a project as a whole, to judge a rewrite or a change of language, runtime or main framework, or to see whether an early stack choice still holds.
license: MIT
metadata:
  internal: true
---

# loom-retro

Re-check the whole project and advise on large stack changes. The skill advises: it writes research
records and changes nothing else. Chat in the user's language; records are English.

## 1. Scope

Run it by hand, when the owner asks. The project is the repository the skill runs in.

A stack change is a change of the language, the runtime or the main framework the application is built on,
such as JavaScript to TypeScript, Python to Rust or Go, React to SolidJS, Express to Fastify, or Electron
to Tauri. A library or tooling change inside one framework, such as a bundler or a test runner, is not a
stack change and is out of scope.

## 2. Read the project

Read, in this order:

1. The code, the tests and the build files: what the project is written in, how it is built and run, and
   what it depends on.
2. The decision records in `docs/decisions/` that are in force.
3. The specs in `docs/work/*/spec.md`, and the reports where they exist.

Reading the code of a project larger than a quick lookup goes to a sub-agent, picked as
`../loom-research/SKILL.md` step 2 says. The sub-agent reads and changes nothing. Record each fact with
its path and line, or with the command that showed it.

When there are no decision records and no specs, say so at the top of the report. Judge from the code
alone, mark every judgment as thin evidence, and list the decisions the owner should record first.

## 3. Find candidate stack changes

From what was read, name each candidate stack change that a fact of the project suggests, for example a
language that the project's own code shows to be slow or hard to read at its size. Give each candidate a
short title. A candidate that rests on preference alone is not a candidate.

## 4. Judge each candidate

For each candidate, ask what the change costs and gains for this project. Gather the answer with
`../loom-research/SKILL.md`, from primary sources. Claims that a change brings speed, better developer
experience, fewer type errors or easier maintenance are findings to verify, not premises.

Weigh the cost of the change now against the benefit that the project's own facts show: the code and tests
that would change, the migration risk and the time. Say how the cost grows as the project grows.

A verdict needs every decisive claim verified. A claim is decisive when the verdict depends on it. When a
decisive claim is unverified, the verdict is "not judged", and the record names what would settle the claim.

## 5. Write the records

Write one research record per candidate judgment, from the template of `../loom-research/templates/research.md`,
saved as `docs/research/<YYYYMMDD-HHmm-slug>.md`. The question names the candidate change. The record holds
the verdict or "not judged", its findings marked `verified` or `unverified`, and the thin-evidence note when
section 2 applied. A record that replaces an older one follows `../loom-research/SKILL.md` step 4.

Queries sent to outside services carry no project or personal names: use the names of the technologies only.

The skill writes no other file. It does not edit a decision record, a spec, the roadmap, the glossary or any
source, and it adds no script, hook or generated file to the repository.

## 6. Advise

Report in a few lines: each candidate with its verdict or "not judged", and the paths of the records. The
skill asks the owner nothing and decides nothing. A stack change is decided by the owner, as a decision or
as a work item.

## Next step

End with the next-actions menu: A is the recommended command, and B and C are at most two alternatives.
Put each command in a code block under its label, written for the harness in use: `/name` in Claude Code,
`$name` in Codex, `@name` in OpenCode.
A reply with the letter is the user's order to run that item. Start none until the user picks one.

Recommend the interview when the owner must decide a verdict, and the research skill when a "not judged"
claim waits for the fact that would settle it.

```
/loom-interview
```

```
/loom-research
```
