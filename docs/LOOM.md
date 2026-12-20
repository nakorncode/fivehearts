<!-- loom v:18 -->
# How this project works with loom

This project keeps its goal, plans, knowledge and history as documents. Follow this file in every session,
whether or not a skill was invoked.

## Language

- Primary language: Thai. Talk to the owner in it.
- Working files are English: the documents listed under Documents, instructions, code, comments,
  identifiers, file names, branch names and commit messages.
- Content keeps its own language: what the owner writes or hands over to be kept, and what the project shows
  its readers or users, also inside code. Translate it only when the owner asks. Write new content in the
  language the project's content already uses, or in the primary language when there is none yet.

## Choose a skill

When a request matches a row, use that skill. Any other request to change something follows `loom-do`.

| The owner wants to | Skill |
|---|---|
| say what the project is for | `loom-goal` |
| choose tools, or keep notes on how to use one | `loom-tools` |
| keep a repeated way of working as a skill of this project | `loom-skill-creator` |
| note, order or clean up plans | `loom-plan` |
| be asked before a large or unclear piece of work | `loom-interview` |
| get something done | `loom-do` |
| run several plan rows without watching | `loom-autopilot` (the owner starts it) |
| check the choices made for them | `loom-confirm` (the owner starts it) |
| read a specification before the work | `loom-spec` (the owner starts it) |
| check finished work | `loom-review` |
| find facts and keep them | `loom-research` |
| pass work to another session | `loom-handoff` |
| know what to do next | `loom-next` |
| connect the project to GitHub | `loom-github` |
| set up or refresh loom | `loom-init` (the owner starts it) |

## Git

- Commit after every meaningful step, with a message that says what changed. Do not ask.
- Push after each commit when the repository has a remote. Do not ask.
- Small work goes on the default branch. Large work goes on a branch `loom/<id>`, which is merged back and
  deleted after its review passes. Open a pull request only when the owner asks.
- Commit only what you changed. Leave the owner's other uncommitted changes as they are.
- Never force-push or rewrite pushed history.
- Never commit secrets, credentials or personal data. Look at what is staged before each commit.
- Never create a public repository or change who can see one unless the owner chose that.
- Ask first before a loss that a revert cannot restore, spending money, sending anything outside this
  machine other than the push to this project's remote, or changing files outside this project.
- When a push is rejected, or a merge conflicts in more than plain document text, stop and say so.

## Documents

| Path | Holds |
|---|---|
| `docs/GOAL.md` | what the project is for |
| `docs/PLAN.md` | what may come next |
| `docs/CHOICES.md` | choices made for the owner, waiting for a check |
| `docs/GLOSSARY.md` | the words of this project |
| `docs/work/<id>.md` | one large piece of work: problem, decisions, tasks and result |
| `docs/decisions/` | choices that later work must respect |
| `docs/research/` | facts that were looked up, with their sources |
| `docs/tools/` | how to use the tools this project relies on |
| `docs/handoff/` | temporary notes for the next session, never committed |

`<id>` is `YYYYMMDD-HHmm-<slug>`. Create a file only when the work needs it.

## Codes

| Code | Means | Lives in |
|---|---|---|
| `P<n>` | a plan row | `docs/PLAN.md` |
| `C<n>` | a choice waiting for the owner's check | `docs/CHOICES.md` |
| `D<n>` | a decision | the Decisions table of a work file |
| `T<n>` | a task | the Tasks list of a work file |
| `Q<n>` | a question in a round of questions | the chat only |
| `F<n>` | a finding of a review | the chat only |

`P` and `C` numbers are never reused; the line `Highest id used` keeps count. Earlier documents may call plan
rows `R<n>` and choices `P<n>`; the number is the same.

## Before and during work

- Read `docs/GOAL.md` before planning, the files in `docs/decisions/` for the area you touch, the note in
  `docs/tools/` for a tool before you use it, and `docs/GLOSSARY.md` before you name things.
- Make a task list before changing anything, with the harness's task tool when it has one and as a short
  checklist in chat otherwise. Put the checks, the commit and the push on it.
- Run the check that `AGENTS.md` names for what you changed. Never report something as working that you did
  not run or read.

## Next actions

End every reply with a next-actions menu, short replies included. Show it in the primary language; commands,
paths and identifiers stay as they are.

**⚡ Next actions**
- A. 🛠️ <an action you can run now>
- B. 🔍 <another one>

- Put the action the owner most likely wants first.
- Give two to five items. When nothing is worth doing, give one item that says so.
- Start each item with a verb, make it understandable on its own, and keep it to about 12 words.
- An item is something you will do, not a question to the owner.
- Letters start again in every reply. A reply with a letter is the owner's order to run that item; start
  none before.
- When a reply waits for a decision, A is the option that unblocks it.
- Put a command to type in a code block under its item, written for the harness in use. When the item needs
  a skill that only the owner may start, ask them to type that command.
- Give no menu under a round of interview or confirm questions, and never two menus in one reply.
