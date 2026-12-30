# Orchestration

Use Orchestration to plan a task, get an independent review or coordinate work through delivery. The lead keeps the plan, protects shared changes and checks the combined result. Simple tasks can stay with the lead.

## Get started

Choose one [standalone installation](docs/installation.md) or the [Codex plugin](../../plugins/orchestration/README.md).

Start a new session. Ask in plain language or use `$orchestration` in standalone Codex, `$orchestration:orchestration` with the Codex plugin or `/orchestration` in Claude Code.

```text
Orchestrate a workshop agenda for the attached brief. Keep it local.
/orchestration --mode plan Fill the rollout gaps in my migration plan.
$orchestration --mode review Review this patch for regressions.
$orchestration --mode delivery Fix the parser and verify the integrated change.
```

All three forms accept the same optional `--mode`. Omit it or use `--mode auto` to infer where to stop. With no task after the invocation, the lead uses the previous task or attached plan. A plain review request or discussion of this skill alone leaves Orchestration inactive.

## What to expect

- The lead [selects relevant skills](references/skill-selection.md) for each outcome using your instructions, project guidance and available descriptions. No registry or extra installation is needed. For example, when reviewing a report, the lead can use a style guide for terminology and a separate checklist for missing sections without rewriting the report.
- Workers receive the rules, references and checks they need. If a worker cannot access required guidance, the lead supplies permitted content or identifies which work must wait.
- Planning returns a plan and open decisions. Review reports findings and coverage gaps. Neither mode edits the target. **Review launches an independent reviewer by default** when authorized and available, consuming worker capacity and quota. Say “use only the lead” for a local review.
- The lead chooses worker settings per outcome. The [software policy](references/domains/software-development.md#choose-software-workers) sets model, effort and concurrency preferences for software assignments only. Your explicit instructions and standing preferences take precedence within host, privacy and budget limits.
- [T3 Code](references/hosts/t3-code.md) controls dispatch in its sessions. Standalone Codex and Claude Code can use [native workers](references/hosts/native.md) with their configured defaults when preferred settings are unavailable. The lead discloses substitutions and missing coverage. Invoking the skill cannot override host restrictions or approve extra spending.
- For delivery, the lead checks the actual result. Missing required evidence means **unverified**, even when every worker has finished.

This is an instruction-only skill. It uses the current plan and host task records, with no required database, local runtime or provider hooks. The host controls permissions and isolation. A resumed session may need a handoff and fresh host evidence.

See the [skill contract](SKILL.md), [coordination guide](references/coordination.md), [software safeguards](references/domains/software-development.md) and [evaluation procedure](docs/evaluation.md).
