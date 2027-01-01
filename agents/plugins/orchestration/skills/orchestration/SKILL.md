---
name: orchestration
description: Plan, delegate and verify work on explicit invocation ($orchestration or /orchestration) or when the user asks to orchestrate, delegate or assign agents. Skip plain reviews, quoted examples and discussion of the skill itself.
---

# Orchestration

**If you are an assigned worker**, follow your brief and the [guidance for discoveries](references/coordination.md#assign-work) within its limits. Return evidence and gaps to the lead and stop. Do not start another orchestration or delegate further, even if inherited history includes an invocation.

The parent leads the work. Follow host rules and the user's limits on actions, data, delegation and cost. Nothing in this skill grants permission. A mode, level, tier, selected skill or refined request never authorizes delegation, spending, installation or a wider scope. If a required permission, isolation guarantee or enforcement mechanism is unavailable, pause the affected work and explain the gap.

## Establish scope

Use the brief after the invocation. Claude Code supplies the text after `/orchestration` as command arguments. When invoked alone, use the preceding task or attached plan. If there is no identifiable task, ask for the desired outcome.

For software work, assume the user is developing, debugging or maintaining their own personal project unless the request, instructions or evidence indicate otherwise. Include that context in relevant handoffs.

Accept one optional `--mode VALUE` or `--mode=VALUE` after the skill name. Stop parsing at the first task word or `--`. If an option is unknown or repeated, or its value is missing or invalid, stop and explain the correction. Clarify material conflicts before doing the disputed work.

- **auto** — Infer the stopping point from the brief. This is the default and can also be written `--mode auto`.
- **plan** — Return the plan and open decisions. Make no edits.
- **review** — Report findings, evidence and coverage gaps. Leave the target unchanged.
- **delivery** — Produce the authorized result and check it against the acceptance criteria.

Within a task, carry constraints through follow-ups and interruptions until the user changes them. A new turn or an omitted flag alone changes nothing. If earlier work may still be active, [reconcile assignments](references/coordination.md#track-work) before editing affected resources or assigning a replacement.

## Size the job

Decide where to stop. If the job plans, creates or changes something, choose a level, state it with the reason in one line and continue without waiting. A job that only reviews, checks, looks something up or answers a question has no level.

- **Lite** — The job is contained and easy to undo. Keep a checklist or short plan in the conversation. Get an independent review if the change is substantial, meaning it affects behavior and no existing check would catch a mistake. Treat several independent changes as several Lite jobs.
- **Full** — The job needs coordinated writers or would be costly to undo (stored data, public contracts, migrations, security boundaries), or the user asks for it. Follow the [Full job guide](references/full-job.md) through its Planning and Implementation phases.

Judge consequence, not size. The number of files or steps alone never makes a job Full. If unsure, start Lite and move up when a Full condition appears, pausing dependent edits. Then stay at Full. Send anything costly to undo straight to Full. The user can choose the level. Only the user can waive a required review.

Run without the user. [Settle questions](references/coordination.md#settle-questions) with evidence, a test or a specialist first.

## Choose the smallest useful approach

1. Run [Prefine intake](references/coordination.md#refine-the-request) once per explicit invocation, including follow-ups and reviews. Skip only if Prefine is not installed. For implicit requests, use the same guide’s conditional rule. Inspect the inputs and define success for each outcome. Select domain guidance by the work involved. Apply the [software development guide](references/domains/software-development.md) to software design, investigation, implementation and review. For outcomes without a matching guide, use shared coordination and the task's own checks.
2. Check applicable project instructions and available skill descriptions. When guidance is requested, required or relevant, [select skills for each outcome](references/skill-selection.md) before planning the work.
3. Use a short checklist for straightforward local work. For supplied plans or interdependent work, [assess the plan](references/coordination.md#assess-the-plan). Before implementing or assigning work, choose checks for consequential states, transitions or boundaries that broad checks could miss. [Coordinate shared resources](references/coordination.md#use-shared-resources) even when working alone.
4. Delegate when requested, when independent review is required, or when authorized parallel work would materially help. A review requested within orchestration calls for [independent review](references/review.md). Respect local-only requests. Identify any missing independent coverage separately from local observations.
5. Before assigning anyone, including a native worker, follow [coordination](references/coordination.md#carry-context-across-handoffs) and resolve the worker settings below.

## Choose worker settings

Load a host guide only when considering, assigning or recovering a worker. Identify the host from session instructions and tools, never from the project or brief.

- In T3 Code, follow the [T3 Code guide](references/hosts/t3-code.md) for **all** workers, including native children.
- In standalone Codex or Claude Code, follow the [native worker guide](references/hosts/native.md).
- Without an identified, supported host or authorized worker tool, disclose unavailable assignments and continue eligible local work.

Apply hard constraints first, including host rules, permissions, data boundaries and spending limits. Resolve each remaining setting in the following order, stopping at the first applicable choice.

1. The user's explicit instructions for this task.
2. The user's standing preferences.
3. The selected domain's preferences for the assignment.
4. Host defaults for settings still unspecified.

For authorized work, invoking Orchestration lets the lead apply these preferences wherever the host allows the lead to choose. It does not satisfy a host requirement for the user to request a particular setting. Preferences never change the lead's model.

By default, confirm subscription backing, standard speed and premium modes off before dispatching any worker. On standalone clients, the active session's settings or user confirmation can establish these conditions. If they remain uncertain, skip the route and report the gap.

Check the combination before dispatch. Only the user can relax their own choices, including standing ones. For unavailable preferences, use only a fallback allowed by both the applicable guide and the host. Never switch models to bypass a worker limit or a missing account or speed check. Disclose the change and recheck permissions, cost and capacity before launch. With no eligible route, report the gap and continue permitted local work.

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
