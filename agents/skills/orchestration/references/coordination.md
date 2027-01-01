# Coordination

## Carry context across handoffs

Keep relevant context in the lead's checklist or plan. Refresh it after corrections or interruptions. Distinguish defaults from confirmed facts. Never infer ownership from a checkout or permission from ownership.

For intake, assignments, follow-ups and resumed work, include only the shareable context needed to understand that part without the conversation. Resolve “the above” to concrete facts, separate from any verbatim request. Omit guesses and unrelated history.

## Refine the request

Set the mode and any level first. Resolve intake before planning, starting a review or assigning other work. You may inspect inputs meanwhile.

- **Explicit** — Run Prefine once per `$orchestration`, `/orchestration` or `$orchestration:orchestration` invocation, even for a clear review, Lite or Full job, follow-up or resumed job. Skip only if Prefine is not installed. Use a worker on the `intake` tier in [Models](models.md) when authorized and eligible. For local-only work or if no worker can take the brief, apply Prefine locally within existing permissions.
- **Implicit** — For a new unclear or Full request, use one eligible intake worker if Prefine is installed. Skip local-only requests, follow-ups and resumed jobs.

Splitting a request into jobs or continuing without a fresh invocation never repeats intake.

Use the task in the user's exact words without the invocation or its options, the mode, attachments and only the [context needed](#carry-context-across-handoffs), without secrets. Apply the whole installed Prefine skill in Refine mode. Set the lead's model as the only target, or `model-neutral` if unknown. Give a worker Prefine's location and list worker models as reference, never as targets or new requirements. Tell the worker explicitly: “The target is the model that will read the prompt. Stay on your assigned model and use Prefine’s guidance fallbacks if needed.” A worker that cannot load Prefine says so and stops. For local intake, keep the refined prompt internal and resume Orchestration.

If Prefine asks a question, answer from the evidence or cancel intake. Treat placeholders as [questions to settle](#settle-questions).

The user's words and later amendments govern. The refined version is only an aid. Report a missing installation. If installed Prefine cannot load or run, report failed intake. On failure or cancellation, continue from the original without a second attempt.

Even without intake, compare the plan or checklist with the user's words both ways. Restore what was dropped and remove unsupported additions.

## Assess the plan

Start with the user's plan. Check assumptions, dependencies, acceptance criteria and recovery against the available evidence. Keep sound decisions and fill gaps. Explain material departures. Pause only work that depends on an unresolved choice, missing authorization or prerequisite.

Keep one plan with the lead. Give each work package, meaning one outcome that can be checked separately, one record. A short checklist needs only the fields that matter.

```text
Package:   ID, outcome, requirements covered and decisions needed
Needs:     inputs at their exact revision, packages it depends on
Owner:     lead or worker, with owned paths and other resources
Checks:    acceptance checks and required reviews
Run:       selected route, host task and run IDs where available
Status:    current state and its evidence
```

Separate work with different domain policies where practical. For inseparable work, choose the assignment by its primary deliverable and preserve every applicable safeguard. Update affected packages when a shared assumption changes. Apart from a Full job's [job folder](full-job.md#keep-a-job-folder), write a durable handoff only when authorized and useful for resuming work. Omit secrets and unnecessary private content.

## Settle questions

Stop at the first step that answers the question.

1. Check the request, project rules, code and documentation.
2. Run a test or probe that would show which answer is right.
3. If the answer could change the design, ask a specialist one precise question with the evidence, unless the user limited the work to the lead.
4. Take the option that is easiest to undo.

Record each choice made without the user in the decision log, with its reason, its source and how to reverse it. The log is part of the plan or checklist.

Ask the user only when requirements conflict or cannot be met and the request does not settle it, when the next step needs permission, access or spending that was not given, or when the host guide says to. Ask once, with a recommendation. Hold only dependent work and finish the rest.

A step that cannot be undone and reaches beyond the working branch is the exception. Unless the user already authorized that exact step, do not run it or ask about it. Deliver it ready to run and report it as held for the user.

## Assign work

| Responsibility | Deliverable |
| --- | --- |
| Planner | A draft plan, or a proposal for sequencing, dependencies or rollback |
| Investigator | Evidence for a bounded question or dependency trace |
| Implementer | An authorized change with checks and a handoff |
| Reviewer | An independent assessment of a specific candidate |
| Specialist | Advice on a difficult assumption or tradeoff |

The lead integrates proposals and owns decisions. Advice cannot satisfy required review, except a specialist's decision at the [round limit](review.md#limit-the-rounds).

Check inherited history, attachments, workspace access and other data visible to the worker. Use a fresh context and a restricted workspace as needed. Neither a read-only brief nor a worktree enforces access limits. Skip routes that expose unauthorized data. If a required input is missing, obtain a shareable copy before dispatch.

Give each worker a self-contained brief with every line below that applies. Exclude secrets and unnecessary private data from briefs and attachments.

```text
Context:   project, who it serves and the relevant workflow or problem
Goal:      the outcome and why it is needed
Inputs:    exact revision, supplied patch or files, relevant evidence
Allowed:   actions, paths and resources, then exclusions
Guidance:  rules and skills that apply, why, and steps to omit
Checks:    what to run or confirm, and the evidence to return
Stop:      where to stop. Do not delegate further
Return:    results, changed resources, checks and uncertainty
```

A writer on a Full job also gets [its part of the plan](full-job.md#write-the-plan). A reviewer gets [the review inputs](review.md#brief-the-reviewer). Only a designated implementer or the lead may write. Assign one writer per workstream and one owner per resource, including shared services and fixtures. Serialize competing edits even across checkouts.

For [selected guidance](skill-selection.md), include accessible sources and necessary references at the intended revision, or supply the relevant permitted content. Check access for that worker, including ignored files and personal installations. Hold assignments missing required guidance and report the gap.

Copy these instructions into every brief.

> Follow relevant references read-only within the assignment. If a discovery requires more scope, permission or another assignment, pause that part and tell the lead before proceeding. In questions and reports, identify the project or feature, what you checked, where and how it affects the user's goal. Keep required output formats intact. Report which guidance you applied, skipped or could not access and how that affected your checks.

The lead reconciles gaps against the acceptance criteria. Treat a report as a claim and inspect the change. Ask each writer to return this format. On a Full job, include the [deviation level](full-job.md#handle-contradictions).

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

Use host evidence for job status and effective settings. Mark unreported settings unknown. Keep each [package record](#assess-the-plan) current with them. Apply host capacity and overall budgets to the combined team and domain limits across that domain's workstreams. Count each worker once toward each applicable limit.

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

After an interruption, rebuild assignments from the plan and host evidence before resuming. A turn ending, an approval message or a saved note cannot establish settlement. If the outcome remains unknown, report affected resources and continue independent work only.

Respect provider restrictions. Never rephrase, retry or switch workers to bypass a policy block. Report the gap and continue permitted work.

If a solution fails, try a targeted correction within scope. Carry attempts and evidence across owners. Require a changed prerequisite, new evidence or a different hypothesis before repeating a failed approach. Inspect partial effects before retrying writes.

A check that fails only because a prerequisite is missing uses no attempt. Supply the prerequisite or report the gap.

Allow a writer two attempts at a failed check. Then have an investigator find the cause and allow one more. If that also fails, hold the package and report it as unverified.
