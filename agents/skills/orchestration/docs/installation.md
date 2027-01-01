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

[Prefine](../../prefine/docs/installation.md) is optional. Install it where the lead and eligible workers can read it for [intake on every explicit invocation](../references/coordination.md#refine-the-request). The lead can run it locally.

## Give workers project context

The [personal-project default](../SKILL.md#establish-scope) needs no global instructions. If you're working on a client app or contributing to another project, the lead uses that context when it appears in your request or the project materials.

For example, a reviewer might receive this [handoff](../references/coordination.md#carry-context-across-handoffs) alongside the exact request and revision.

> Treat Daybook as the user's personal notes app for this review. They report that after saving a new title in local Chromium, Back shows the old title until reload. They expect the saved title immediately. Review the list and navigation tests in the supplied checkout, read-only. Report what the tests cover and what still needs a browser check.

The project description grants no additional access. Keep any limits on files, data and services explicit.

## Allow the model tiers in T3 Code

T3 Code lets a lead set the model and effort of a worker on its own provider only when the user asks for those settings. The skill cannot ask on your behalf. Without your request, a Codex lead may be unable to use the listed tiers or get required reviews, and jobs then end as unverified.

To request them for every job, add an instruction like this to your personal or project instructions. Use the path of your installed copy.

```text
For delegated work, use the models and efforts in
/absolute/path/to/skills/orchestration/references/models.md.
I am asking for them by name. This does not authorize delegation or extra spending.
```

Remove any other model table from those instructions, because it would override the file.

## Check discovery

Start a fresh session in the target project. In Claude Code, check `/skills` and try `/orchestration --mode plan Outline a local workshop.` In Codex, use the corresponding invocation above. Expect a plan without edits. With Prefine installed, check for one refinement before planning, locally if necessary. Otherwise expect a missing-skill report. Check delegation separately using the [evaluation procedure](evaluation.md).

## Update or remove

Preserve local edits and move the old standalone directory outside skill discovery before installing a fresh copy. For removal, remove only that installed directory. Restart and check discovery. For the plugin, use the [marketplace instructions](../../../plugins/orchestration/README.md#update-or-remove).

If you tested a build with provider hooks, reconcile outstanding work and preserve the original runtime and private state before removing its registrations. Replacing the skill alone leaves those hooks in place.
