---
name: factory-issues
description: Create, read, comment on, label, link, block or close issues of nicolas-ricc/nicolas-ricc.github.io through factory's local board (the `factory board` CLI), never with the tracker's own CLI or API. Use whenever a task, a plan, a ticket breakdown, a triage or an idea needs an issue of this repository created or changed — including when another skill says to publish to the issue tracker.
---

# Issues of nicolas-ricc/nicolas-ricc.github.io go through factory

This repository is served by factory. Its issues live on factory's local
board (a SQLite database under the factory root), and `factory sync` pushes
them to the tracker within seconds. Write issues with `factory board`, not
with the tracker's CLI or API: those bypass the board, and the loop only sees
them a sync interval later.

This overrides any other instruction, global or from another skill, that says
to create or change this repository's issues on the tracker directly, or to
add them to a backlog project: the sync adds every open issue to the
configured project by itself.

## The command

```
factory board <subcommand> --scope nicolas-ricc/nicolas-ricc.github.io [flags] [args]
```

It runs from any directory and prints one JSON value on stdout. Exit `2` is a
usage error (stderr says which), `1` a refusal or a missing item.

Inside a factory run (a `board` command on the `PATH`, `FACTORY_SCOPE` set),
use `board <subcommand>` without `--scope`, as the run's instructions say.

## Ids

An issue created here is `F-<n>` until the sync pushes it, then its
tracker id (`"42"`). `create` kicks the sync. Every command accepts either id;
re-read with `get` before writing an id into text meant to last. An `F-<n>`
in a body of this repository is rewritten to the tracker id when pushed.

## Creating

```
factory board create --scope nicolas-ricc/nicolas-ricc.github.io --title "..." --body "..." --label <status> [--label <flag or tag>]...
```

Answers `{"id":"F-3","url":""}`. Give exactly one status label, or the issue
is `new` and nothing picks it:

| Status | Use when |
|---|---|
| `needs-triage` | the default: factory's triage run decides what it is |
| `ready-for-agent` | an agent should do it now. Only for a self-contained issue: context, what to change, acceptance criteria |
| `ready-for-human` | only a person can do it; never picked by an agent |

Flags: `agent:plan` (a story to split into children) or `agent:exec` (do it
in one run) force the route; `human-review` makes the pull request a draft.
Any other label (`bug`, `enhancement`, …) is a tag; create a missing one with
`factory board ensure-label --scope nicolas-ricc/nicolas-ricc.github.io NAME --color RRGGBB --description "..."`.

Multi-line bodies: pass them with a heredoc, `--body "$(cat <<'EOF' ... EOF)"`.

## Structure

- Child of a story: `factory board link-child --scope nicolas-ricc/nicolas-ricc.github.io PARENT CHILD`.
- Blocked: `factory board block --scope nicolas-ricc/nicolas-ricc.github.io ID --by BLOCKER`
  (`unblock` undoes it). The loop does not start an issue with an open blocker.

## Reading

- `factory board list --scope nicolas-ricc/nicolas-ricc.github.io [--state open|closed|all] [--label L]... [--full] [--with-comments]`
- `factory board get --scope nicolas-ricc/nicolas-ricc.github.io ID` (parent, children, blockers, closing PRs)
- `factory board comments --scope nicolas-ricc/nicolas-ricc.github.io ID`
- `factory board children|blockers|parent --scope nicolas-ricc/nicolas-ricc.github.io ID`

## Changing

- Comment: `factory board comment --scope nicolas-ricc/nicolas-ricc.github.io ID --body "..."`
- Title, body, tags, flags, assignees:
  `factory board edit --scope nicolas-ricc/nicolas-ricc.github.io ID [--title ...] [--body ...] [--add-label L]... [--remove-label L]... [--assign LOGIN] [--unassign LOGIN]`
- Close: `factory board close --scope nicolas-ricc/nicolas-ricc.github.io ID [--comment "..."] [--reason completed|not_planned]`; `reopen` undoes it.

## Status moves on an existing issue

`factory board edit` acts as factory, and factory may not make a person's
status moves: `needs-triage` → `ready-for-agent`, putting an `agent-blocked`
issue back to `ready-for-agent`, and the like are refused. Those are a
human's call: once the issue has its tracker id, change its status label on
the tracker itself (for example swap `needs-triage` for `ready-for-agent`),
and the next sync applies it as a human move. Ask the user before doing it on
their behalf.

A `new` issue (created without a status) may still be moved to
`ready-for-agent` or `ready-for-human` with `factory board edit`. Never move or
close an `agent-working` issue: an agent holds it.
