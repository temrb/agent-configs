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

The lead handles [both directions](../references/coordination.md#carry-context-across-handoffs) using the existing plan. Intake keeps its own format. Here are excerpts from a debugging task after intake.

**Lead to investigator** — The lead checks the recipient, source and limits before sending the brief.

```text
Context: Daybook, personal app by default. The user expects the new title
         after Back in Chromium. They report the old title until reload.
Goal:    Check whether the navigation test covers that action.
Inputs:  navigation.test at C
Allowed: Read that file only, offline.
```

**Investigator to lead** — The investigator returns the requested JSON.

```json
{"checksEditedTitle":true,"checksBack":false}
```

**Lead's plan** — The lead links the reply to its run and records a separate note before using the finding.

```text
Context: Navigation check at C, read-only. I confirmed the test ends
         before Back. The reported symptom and its cause remain unverified.
Decision: Check list coverage before recommending a test.
```

**Lead to the same investigator** — After the user allows one more file, the lead sends a follow-up.

```text
Context: The user also allows list.test at C. Still read-only and offline.
         The navigation test misses Back. Does the list test check the
         saved title when returning to the list?
```

This exchange needs no extra worker. The lead adds context on receipt, so the JSON stays usable as returned. The skill has no hook to intercept messages or restore a lost plan.

## T3 lead selection

Orchestration reads the [lead default](../references/models.md#lead) for every T3 job, even when all work stays with the lead. Set a different lead model or effort in your request or standing instructions. A choice for a worker applies only to that worker.

When a new lead thread is requested, the launcher can supply the choice from the start. In an existing thread, T3 may have started the turn on a different model or effort. The lead first restores any job records and [reconciles holds](../references/coordination.md#reconcile-interruptions). It [checks the running turn](../references/hosts/t3-code.md#lead) before work or recovery.

An authorized correction saves the choice for this thread, reuses a matching queued continuation or queues one if none exists. Uncertain queue state or unrelated queued work prevents correction. The selection persists for later turns. Project and global defaults stay unchanged.

If T3 cannot make the change, for example because a provider switch requires an idle thread, the lead reports the mismatch and holds the job. A saved selection alone cannot confirm the running model. The skill has no hook before the first turn.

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
