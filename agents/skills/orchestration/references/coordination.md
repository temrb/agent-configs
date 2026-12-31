# Coordination

## Refine the request

For each new job in any domain, set the mode and level, then send the request once to a worker on the `intake` tier in [Models](models.md). Skip this for follow-ups, resumed jobs and local-only requests. Without the Prefine skill, skip it and say so. Inspect inputs meanwhile, but settle the plan only afterwards.

Supply the task in the user's exact words without the invocation or its options, the mode, attachments and only the context needed, without secrets. Give the worker Prefine's location and have it apply the whole skill in Refine mode. Set the lead's model as the only target, or `model-neutral` if unknown. List the worker models as reference, never as targets or new requirements. A worker that cannot load Prefine says so and stops.

If Prefine asks a question, answer from the evidence or cancel intake. Treat placeholders as [questions to settle](#settle-questions).

The user's words and later amendments govern. The refined version is only an aid. If no listed model is eligible, or intake fails or is cancelled, continue from the original and say so.

Even without intake, compare the plan or checklist with the user's words both ways. Restore what was dropped and remove unsupported additions.

## Assess the plan

Start with the user's plan. Check assumptions, dependencies, acceptance criteria and recovery against the available evidence. Keep sound decisions and fill gaps. Explain material departures. Pause only work that depends on an unresolved choice, missing authorization or prerequisite.

Keep one plan with the lead. For each independent outcome record its inputs, dependencies, owner, permitted resources, checks and required reviews. Separate work with different domain policies where practical. For inseparable work, choose the assignment by its primary deliverable and preserve every applicable safeguard. Update affected outcomes when a shared assumption changes. Apart from a Full job's [job folder](#keep-a-job-folder), write a durable handoff only when authorized and useful for resuming work. Omit secrets and unnecessary private content.

## Run a Full job

The lead runs both phases on a branch, preferably in a worktree used only for this job. If the session started in a shared checkout, continue there and say so. Stay on its current branch while other work there may be active.

**Planning.** Resolve facts, then [write the plan](#write-the-plan). Use a planner only when context is crowded or an alternative is worth comparing. Get an independent plan review before any dependent edit.

**Implementation.** Record a baseline. Settle shared contracts first. Release packages whose dependencies are integrated and whose paths have no other owner. Rerun each package's checks, integrate one at a time, then get an independent review of the combined result.

After compaction or an interruption, reread the job folder and check live task status before continuing. Whoever resumes the job is the lead, not an assigned worker.

## Write the plan

Write one plan in three parts. Keep it in one file in the [job folder](#keep-a-job-folder).

1. **Intent** — The user's exact request and amendments, without secrets. Then the goal, non-goals, constraints and numbered requirements, each with an acceptance check.
2. **Decisions** — Numbered choices with reasons, interface contracts, pitfalls, edge cases, rollback and open questions. Add signatures, schemas, state transitions or a short example where they remove ambiguity, never full implementations.
3. **Work packages** — Requirements covered, decisions needed, owned paths, dependencies, checks and status.

Only the lead changes the plan. Give each writer the intent, its package and the decisions it cites. Before review, confirm that every requirement has a package and a check, every cited item exists, dependencies form an order and each shared resource has one owner.

## Keep a job folder

For a Full job that edits files, create `.orchestration/<job>/` in the checkout, with `*` in `.orchestration/.gitignore`. Keep the plan, review result, decision log and baseline there. Only the lead writes to it. If it cannot be created, keep the plan in the conversation and say so. When the job stops at a plan or review, create nothing.

Resume in the same checkout, because other worktrees lack the folder. If quota runs low, stop at a clean point with the plan current. After a verified result with nothing held, put the decision log in the report, then delete this job's folder only. Otherwise keep it and report its path. Never remove the worktree itself.

Start the plan file with the job's status and the date it last changed, and keep both current. When starting a Full job, check `.orchestration/` for older folders. Delete any marked verified with nothing held. List the others in the report with their status and date, and delete them only when the user asks, because another thread may still be using them.

## Handle contradictions

Writers report evidence that contradicts the plan. They never work around it silently.

- **Local** — No requirement, decision, contract, owned path or acceptance check changes. Adapt, continue and report it.
- **Plan** — A decision, contract, owned path or check must change. Pause that part, hold dependent work, amend the plan and repeat affected reviews. Do this once per job. After that, hold the part and report it.
- **Intent** — A requirement is infeasible or conflicts with another. Stop that part and [settle the question](#settle-questions). Never change a requirement silently.

## Settle questions

Stop at the first step that answers the question.

1. Check the request, project rules, code and documentation.
2. Run a test or probe that would show which answer is right.
3. If the answer could change the design, ask a specialist one precise question with the evidence, unless the user limited the work to the lead.
4. Take the option that is easiest to undo. Log the reason and how to reverse it.

Ask the user only when requirements conflict or cannot be met and the request does not settle it, when the next step needs permission, access or spending that was not given, or when the host guide says to. Ask once, with a recommendation. Hold only dependent work and finish the rest.

A step that cannot be undone and reaches beyond the working branch is the exception. Unless the user already authorized that exact step, do not run it or ask about it. Deliver it ready to run and report it as held for the user.

Report the decision log with the result.

## Assign work

Choose a responsibility by the result needed.

| Responsibility | Deliverable |
| --- | --- |
| Planner | A proposal for sequencing, dependencies or rollback |
| Investigator | Evidence for a bounded question or dependency trace |
| Implementer | An authorized change with checks and a handoff |
| Reviewer | An independent assessment of a specific candidate |
| Specialist | Advice on a difficult assumption or tradeoff |

The lead integrates proposals and owns decisions. Advice cannot satisfy required review, except a specialist's decision at the [round limit](#review-independently).

Check inherited history, attachments, workspace access and other data visible to the worker. Use a fresh context and a restricted workspace as needed. A read-only brief does not restrict access. Skip routes that expose unauthorized data. If a required input is missing, obtain a shareable copy before dispatch.

Give each worker a self-contained brief with the goal, exact inputs, permitted resources and actions, exclusions, acceptance checks and stopping point. Exclude secrets and unnecessary private data from briefs and attachments. Prohibit further delegation. Request results, changed resources, checks and remaining uncertainty. Only a designated implementer or the lead may write. Assign one writer per workstream and one owner per resource, including shared services and fixtures. Serialize competing edits even across checkouts.

For [selected guidance](skill-selection.md), tell the worker what applies, why, which steps to omit and what evidence to return. Include accessible sources and necessary references at the intended revision, or supply the relevant permitted content. Check access for that worker, including ignored files and personal installations. Hold assignments missing required guidance and report the gap.

Include these instructions in the brief even when the worker has no other context.

> Follow relevant references read-only within the assignment. If a discovery requires more scope, permission or another assignment, pause that part and tell the lead before proceeding. Report which guidance you applied, skipped or could not access and how that affected your checks.

The lead reconciles gaps against the acceptance criteria. Treat a report as a claim and inspect the change. Ask each writer to return this format.

```text
Status:      done | blocked | deviation
Package:     P3, against <base commit> + supplied patch
Changed:     files, including new and deleted
Checks:      command, result, what it covers
Deviations:  level, evidence, what I did or need
Uncertain:   assumptions I could not confirm
```

## Use shared resources

Other runs can interfere even across separate checkouts. Before local or delegated work, identify which shared inputs must stay stable and which resources need exclusive access. Pin a snapshot when a read-only check depends on mutable data. For exclusive access, prefer a private instance or an existing project command that claims the resource for the duration of use. An availability check alone cannot reserve it. If necessary, defer just the conflicting work. Leave other runs and their locks alone.

If interference could affect a result, set aside the affected evidence even if the check passed. Distinguish confirmed contention from a defect in the candidate. Inspect partial effects, then repeat affected checks and required reviews once the conflict is resolved or isolated. Keep unrelated evidence and report unresolved gaps.

## Track work

Use host evidence for job status and effective settings. Mark unreported settings unknown. In the plan associate each assignment with its input revision, owner, selected route, host task and run identifiers when available, status and required evidence. Apply host capacity and overall budgets to the combined team and domain limits across that domain's workstreams. Count each worker once toward each applicable limit.

Match requested work to active assignments before queuing new ones. Recheck dependencies, ownership, permissions and capacity as work settles and launch eligible assignments without requiring another user request. Locally queued work consumes no slots. Prioritize required reviews, blocking fixes and their prerequisites. Leave room for verification.

Count a submission from launch through settlement. **Settlement** means the host confirms rejection before launch or a terminal result for that exact run with no pending work, including children.

Prefer scripts for deterministic tasks. Before expanding a repetitive batch, check a representative sample against known answers, including edge cases. Stop on a material mismatch. Check each output's content and format automatically where possible.

| Host observation | Lead action |
| --- | --- |
| Submission uncertain or acknowledgment missing | Keep the slot and ownership. Reconcile the original request using only recovery methods supported by the host guide. Never infer rejection from silence or start a replacement while the outcome is unknown. |
| Worker waiting for an answer | Keep the slot and ownership. Answer what you can from the brief and permitted evidence. [Settle the rest](#settle-questions) and hold dependent work. Relay the answer to the same worker through the host. |
| Queued, waiting for approval, timed out, cancellation requested or child work pending | Keep the assignment active. Follow host instructions for waiting and cancellation. |
| Definitive rejection before launch | Release the reservation. Recheck eligibility before any new attempt. |
| Matching terminal result with no pending work | Free capacity once. Keep write ownership until inspecting changes, staging and partial effects against the original inputs. |
| Duplicate or stale completion | Leave current work unchanged. Match the exact run even when a thread is reused. |

After an interruption, rebuild assignments from the plan and host evidence before resuming. A turn ending, an approval message or a saved note cannot establish settlement. Cancel redundant work through the host. If the outcome remains unknown, report affected resources and continue independent work only.

Distinguish a failed solution from a missing prerequisite. For a failed solution, try a targeted correction within scope. Carry attempts and evidence across owners. Require a changed prerequisite, new evidence or a different hypothesis before repeating a failed approach. Inspect partial effects before retrying writes.

Allow a writer two attempts at a failed check. Then have an investigator find the cause and allow one more. If that also fails, hold the package and report it as unverified.

## Review independently

Choose a reviewer who did not produce the item. Use a fresh context and the reviewer tier from the selected domain. Supply the user's exact request and amendments within sharing limits, the exact candidate, acceptance criteria and recorded decisions. Ask whether the plan or result drops or adds a requirement. Leave out the author's conversation and reasoning. Ask for independent failure cases, severity, location, impact, supporting evidence and coverage gaps.

Reviewers do not edit. If a reviewer has no shell, supply the full diff and run the tests it asks for. If it could edit, state the limit, snapshot the candidate first and confirm afterwards that it is unchanged. Treat a refused or partial review, or one the provider answered with a model you did not select, as missing coverage that uses no round. Then ask the tier's listed fallback once, where permitted. Its review counts.

Validate material findings with a reproducer or decisive evidence. Record how each blocker was fixed or why it was dismissed. An unmet requirement or credible regression that makes delivery unsafe blocks verification. Note weaknesses that are cheap to fix later without blocking. Discard style and speculation without a failure case. A finished job alone provides no verdict.

When related findings recur, revisit the shared assumption, design or verification method. Inspect comparable cases and, where authorized, add focused regression coverage before requesting another review.

After consequential fixes, obtain targeted re-review from a fresh reviewer. Supply the updated candidate, prior findings, objections and original brief within current sharing limits. Mark superseded instructions as history and state which requirements, permitted inputs and acceptance checks now govern. A requested clarification from the same reviewer adds context without providing fresh coverage.

Allow two rounds per gate. The first reviews everything. The second checks only the fixes and what they touch. If a blocker remains, a specialist decides once and a test confirms the decision where one can exist. Applying the decision to a plan closes its gate. For any other candidate, the gate closes only if passing checks cover everything changed since the second round. Otherwise, or if the blocker still stands, hold the affected work and report it as unverified. A repeat because requirements or other inputs changed starts a new gate. A fix never does, even where another rule says to repeat reviews.

Stop once required coverage is current and material findings are resolved, or at the round limit, unless the user requests more.
