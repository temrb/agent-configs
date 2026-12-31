# Install Orchestration

Choose one copy per session. Install the [bundled skill](../../../plugins/orchestration/skills/orchestration/) with its instructions, references, script and MIT notice from the same reviewed revision.

| Client and scope | Destination | Invocation |
| --- | --- | --- |
| Codex project | `.agents/skills/orchestration/` | `$orchestration` |
| Codex personal | `~/.agents/skills/orchestration/` | `$orchestration` |
| Claude Code project | `.claude/skills/orchestration/` | `/orchestration` |
| Claude Code personal | `~/.claude/skills/orchestration/` | `/orchestration` |
| Codex user profile | [Local marketplace plugin](../../../plugins/orchestration/README.md#install-from-a-local-marketplace) | `$orchestration:orchestration` |

## Standalone installation

From this repository's root, set `project` to an existing project you control or to `"$HOME"` for a personal installation. Choose `.agents` for Codex or `.claude` for Claude Code.

```sh
project="/absolute/path/to/your/project"
client=".agents"  # Use ".claude" for Claude Code.
skill="agents/plugins/orchestration/skills/orchestration"
skills="$project/$client/skills"
test -d "$project" &&
  mkdir -p "$skills" &&
  mkdir "$skills/orchestration" &&
  cp -R "$skill/." "$skills/orchestration/"
```

The copy stops if the destination already exists. Keep the relative paths intact. No hooks, database or provider configuration changes are required.

Python 3.11 or later is optional. With it, the lead can run `scripts/jobcheck.py` to confirm which files changed during delegated work. Without it, the lead checks by hand and says so. Your client may ask you to approve the command.

[Prefine](../../prefine/docs/installation.md) is optional. Install it where both the lead and its workers can read it to have each new request refined before planning. Without it, Orchestration skips that step.

## Check discovery

Start a fresh session in the target project. In Claude Code, check `/skills` and try `/orchestration --mode plan Outline a local workshop.` In Codex, use the corresponding invocation above. Expect a plan without edits. In Codex, one intake worker may run first if Prefine is installed. Check delegation separately using the [evaluation procedure](evaluation.md).

## Update or remove

Preserve local edits and move the old standalone directory outside skill discovery before installing a fresh copy. For removal, remove only that installed directory. Restart and check discovery. For the plugin, use the [marketplace instructions](../../../plugins/orchestration/README.md#update-or-remove).

If you tested a build with provider hooks, reconcile outstanding work and preserve the original runtime and private state before removing its registrations. Replacing the skill alone leaves those hooks in place.
