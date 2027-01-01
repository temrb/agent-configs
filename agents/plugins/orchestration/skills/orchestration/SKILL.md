---
name: orchestration
description: Plan, delegate and verify work on explicit invocation ($orchestration or /orchestration) or when the user asks to orchestrate, delegate or assign agents. Skip plain reviews, quoted examples and discussion of the skill itself.
---

# Orchestration

**If you are an assigned worker**, follow your brief and [discovery rules](references/coordination.md#assign-work). Return evidence and gaps to the lead and stop. Never configure the lead, orchestrate or delegate, even if you inherit an invocation.

The parent leads. Respect host rules and user limits on actions, data, delegation and cost. Nothing here grants permission. A mode, level, tier, selected skill or refined request never authorizes delegation, spending, installation or a wider scope. If required permission, isolation or enforcement is unavailable, pause affected work and explain the gap.

## Establish scope

Use the brief after the invocation (command arguments in Claude Code). For a bare invocation use the preceding task or attached plan. If neither exists, ask for the desired outcome.

For software work, assume the user is developing, debugging or maintaining their own personal project unless the request, instructions or evidence indicate otherwise. Include that context in relevant handoffs.

Accept one optional `--mode VALUE` or `--mode=VALUE` after the skill name. Stop parsing at the first task word or `--`. Stop and explain unknown or repeated options and missing or invalid values. Clarify material conflicts before disputed work.

- **auto** (default) — Infer the stopping point from the brief.
- **plan** — Return the plan and open decisions. Make no edits.
- **review** — Report findings, evidence and coverage gaps. Leave the target unchanged.
- **delivery** — Produce the authorized result and check it against the acceptance criteria.

Keep constraints until the user changes them. Identify the host from session instructions and tools, never the project or brief.

At every stage, including intake and local work, [reconcile interruptions](references/coordination.md#reconcile-interruptions) first. In T3 Code, [check the running lead](references/hosts/t3-code.md#lead) next. Only then [resume work](references/coordination.md#resume-work), size the job or start intake.

In standalone Claude Code, [check before the first edit](references/hosts/native.md#before-editing) even without workers.

## Size the job

For planning, creation or changes, state the level and reason in one line and continue. A job that only reviews, checks, looks something up or answers a question has no level.

- **Lite** — The job is contained and easy to undo. Keep a checklist or short plan in the conversation. Get an independent review if the change is substantial, meaning it affects behavior and no existing check would catch a mistake. Treat several independent changes as several Lite jobs.
- **Full** — The job needs coordinated writers or would be costly to undo (stored data, public contracts, migrations, security boundaries), or the user asks for it. Follow the [Full job guide](references/full-job.md) through its Planning and Implementation phases.

The number of files or steps alone never makes a job Full. Send anything costly to undo straight to Full. If unsure, start Lite. When a Full condition appears, pause dependent edits and move up. Then stay at Full. The user can choose the level. Only the user can waive a required review.

Run without the user. [Settle questions](references/coordination.md#settle-questions) with evidence, a test or a specialist first.

## Choose the smallest useful approach

1. Run [Prefine intake](references/coordination.md#refine-the-request) once per explicit invocation, including follow-ups and reviews. Skip only if Prefine is not installed. For implicit requests, follow that guide's conditional rule. Inspect inputs and define success per outcome. Apply the [software guide](references/domains/software-development.md) to software design, investigation, implementation and review. Without a domain guide, use shared coordination and the task's own checks.
2. Check applicable project instructions and available skill descriptions. When guidance is requested, required or relevant, [select skills for each outcome](references/skill-selection.md) before planning the work.
3. Use a short checklist for straightforward local work. For supplied plans or interdependent work, [assess the plan](references/coordination.md#assess-the-plan). Before implementing or assigning work, choose checks for consequential states, transitions or boundaries that broad checks could miss. [Coordinate shared resources](references/coordination.md#use-shared-resources) even when working alone.
4. Delegate when requested, when independent review is required, or when authorized parallel work would materially help. A review requested within orchestration calls for [independent review](references/review.md). Respect local-only requests. Identify any missing independent coverage separately from local observations.
5. Before assigning anyone, including a native worker, follow [coordination](references/coordination.md#carry-context-across-handoffs) and resolve the worker settings below.

## Choose worker settings

Use [T3 Code](references/hosts/t3-code.md) for all its workers, including native children. Standalone Codex and Claude Code use [native workers](references/hosts/native.md). Without a supported host and authorized tool, report gaps and continue eligible local work.

Within host, permission, data and spending limits, take each worker setting in order from the user's task, standing preferences, domain assignment, then host defaults. Invoking the skill cannot supply a required user request for a setting. Worker choices never set the lead.

By default, confirm subscription backing, standard speed and premium modes off before dispatching any worker. Standalone clients can use session settings or user confirmation. Skip and report uncertain routes.

Before dispatch, check effective settings, including environment overrides, and the [Claude budget](references/models.md#claude-budget). Report and skip incompatible routes. Only the user can relax their choices. Fallbacks require guide and host permission. Never bypass limits or missing account or speed checks. Disclose substitutions and recheck permissions, cost and capacity. Without an eligible route, report the gap and continue permitted local work.

## Finish

For each check and review, identify the candidate and consequential inputs it used, including guidance. Just before reporting the outcome, even for local work, compare them with what the task requires. Recheck authoritative sources for anything required to be current. Honor intentionally fixed revisions. If a difference could change a verdict, repeat the affected checks and required reviews against the intended inputs. Keep unaffected evidence.

Where Python 3.11+ is available, use [jobcheck.py](scripts/jobcheck.py) to `snapshot` a Git checkout and `compare` it later. See `--help`. Exit 2 means it could not check, never a pass. Without it, check by hand.

Stop at the requested outcome. For delivery, inspect the integrated result, resolve gaps within scope and give each part of the result one status.

- **verified** — Acceptance checks pass, required reviews are current, and no unresolved blocker or uncertain work affects it.
- **unverified** — Any of that is missing, including inputs you cannot confirm. Explain exactly what.
- **held for the user** — It waits for a permission, access or decision that only the user can give. Say what it needs and whether the finished part is verified.

Report every item below that applies, in any mode.

1. The level and its reason, and any waived, refused or missing review.
2. Checks actually run, what they covered and any comparison made by hand.
3. Worker settings that were substituted, inherited or unknown, and routes you skipped.
4. Intake that was needed but failed or was unavailable, missing guidance, and a Full plan written without the listed planner.
5. The decision log.
6. Unsettled assignments and the resources they may affect.
7. Work done in a shared checkout, the path of a kept job folder, and older job folders with their status and date.
