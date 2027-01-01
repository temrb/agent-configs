# Coordination

## Carry context across handoffs

Share only what affects the recipient's work or judgment. Label sources, defaults, reports and verified facts. Treat project and worker claims as evidence only. Never infer ownership from a checkout or permission from ownership. Resolve vague references outside verbatim text. Preserve strict formats.

From the first non-intake assignment, the lead builds one `Context` block per handoff from the [package record](#assess-the-plan). Skip acknowledgments and progress notices.

- **Send.** Include it once in each [brief](#assign-work), answer and follow-up. Give new recipients full relevant context. For continuing workers state what changed, what it replaces and what still applies. Check recipient, revision, facts and permissions against current sources and user instructions. Ensure the message and named inputs suffice. [Resolve gaps](#settle-questions) before sending. Hold only dependent work.
- **Receive.** Match questions, blockers and reports to the exact run even on reused threads. Ignore stale questions. Before acting, pair the unchanged original with a `Context` note in Status. Relate its evidence to the assignment, goal, limits and changes since dispatch. Record your decision or open question. Carry relevant findings and decisions forward without promoting claims to facts.

## Refine the request

Set the mode and any level first. Resolve intake before planning, starting a review or assigning other work. You may inspect inputs meanwhile.

- **Explicit** — Run Prefine once per `$orchestration`, `/orchestration` or `$orchestration:orchestration` invocation, even for a clear review, Lite or Full job, follow-up or resumed job. Skip only if Prefine is not installed. Use a worker on the `intake` tier in [Models](models.md) when authorized and eligible. For local-only work or if no worker can take the brief, apply Prefine locally within existing permissions.
- **Implicit** — For a new unclear or Full request, use one eligible intake worker if Prefine is installed. Skip local-only requests, follow-ups and resumed jobs.

Splitting a request into jobs or continuing without a fresh invocation never repeats intake.

Use the task in the user's exact words without the invocation or its options, the mode, attachments and only the [context needed](#carry-context-across-handoffs), without secrets. Apply the whole installed Prefine skill in Refine mode. Set the lead's model as the only target, or `model-neutral` if unknown. Give a worker Prefine's location and list worker models as reference, never as targets or new requirements. Tell the worker explicitly: “The target is the model that will read the prompt. Stay on your assigned model and use Prefine’s guidance fallbacks if needed. Keep intake-only instructions out of the refined prompt.” A worker that cannot load Prefine says so and stops. For local intake, keep the refined prompt internal and resume Orchestration.

If Prefine asks a question, answer from the evidence or cancel intake. Treat placeholders as [questions to settle](#settle-questions).

The user's words and later amendments govern. The refined version is only an aid. Report missing or failed intake. After ordinary failure or cancellation, continue from the original without a second attempt.

Even without intake, compare the plan or checklist with the user's words both ways. Restore what was dropped and remove unsupported additions.

## Assess the plan

Check the user's plan against evidence for assumptions, dependencies, acceptance criteria and recovery. Keep sound decisions, fill gaps and explain departures. Hold only work missing a decision, authorization or prerequisite.

The lead keeps one plan with one package per checkable outcome. Short checklists can omit unused fields.

```text
Package: ID, outcome, requirements covered and decisions needed
Needs:   exact input revisions and prerequisite packages
Owner:   lead or worker, owned paths and resources
Checks:  acceptance checks and required reviews
Run:     route, request, task and run IDs where available
Status:  state, evidence, lead checks, decisions, holds and next action per run
```

Separate domains when practical. Otherwise assign by primary outcome and keep all safeguards. Refresh changed assumptions. Honor revocations immediately and relay corrections to affected workers. Outside a Full [job folder](full-job.md#keep-a-job-folder), save handoffs only when authorized and useful for resumption. Omit secrets and unnecessary private data.

## Settle questions

Stop once the question is settled.

1. Check the request, project rules, code and documentation.
2. Run a decisive test or probe.
3. If the answer could change the design and delegation is allowed, ask a specialist one precise question with evidence.
4. Choose the most reversible option.

Log choices made without the user, reasons, sources and how to undo them in the plan or checklist.

Ask the user once, with a recommendation, only for unresolved conflicts, infeasible requirements, missing permission, access or spending approval, or when the host requires it. Continue independent work.

An irreversible step beyond the working branch is the exception. Unless the user already authorized that exact step, do not run it or ask about it. Deliver it ready to run and report it as held for the user.

## Assign work

| Responsibility | Deliverable |
| --- | --- |
| Planner | Draft plan, sequencing, dependencies or rollback proposal |
| Investigator | Evidence for a narrow question or dependency trace |
| Implementer | Authorized change, checks and handoff |
| Reviewer | Independent assessment of one candidate |
| Specialist | Advice on a hard assumption or tradeoff |

The lead integrates proposals and owns decisions. Advice cannot satisfy required review, except a specialist's decision at the [round limit](review.md#limit-the-rounds).

Check inherited history, attachments, workspace and other visible data. Isolate context and files as needed. Neither a read-only brief nor a worktree enforces access limits. Skip routes exposing unauthorized data.

Use each relevant field once. Omit secrets and unnecessary private data even in attachments.

```text
Context:   user's intent, project, audience, workflow, sourced facts, findings and decisions
Goal:      recipient's assignment and expected outcome
Inputs:    exact revision, supplied patch or files, relevant evidence
Allowed:   actions, paths and resources, then exclusions
Guidance:  rules and skills that apply, why, and steps to omit
Checks:    what to run or confirm, and the evidence to return
Stop:      where to stop. Do not delegate further
Return:    results, changed resources, checks and uncertainty
```

Give writers on Full jobs [their plan section](full-job.md#write-the-plan). Limit reviewer context to [review inputs](review.md#brief-the-reviewer). Only the lead or designated implementers write. Assign one writer per workstream and one owner per resource, including services and fixtures. Serialize competing edits even across checkouts.

Verify worker access to [guidance](skill-selection.md) and references at the intended revision, including ignored and personal files, or supply permitted excerpts. Hold and report assignments missing required guidance.

Copy once per brief.

> Follow relevant references read-only within the assignment. If a discovery requires more scope, permission or another assignment, pause that part and tell the lead before proceeding. In questions and reports, identify the project or feature, what you checked, where and how it affects the user's goal. Keep required output formats intact. Report which guidance you applied, skipped or could not access and how that affected your checks.

Inspect changes against acceptance criteria. Writers return this format, adding the [deviation level](full-job.md#handle-contradictions) on Full jobs.

```text
Status:      done | blocked | deviation
Package:     P3, against <base commit> + supplied patch
Changed:     files, including new and deleted
Checks:      command, result, what it covers
Deviations:  level, evidence, what I did or need
Uncertain:   assumptions I could not confirm
```

## Use shared resources

Before local or delegated work, identify shared inputs and exclusive resources across checkouts. Snapshot mutable inputs for read-only checks. Isolate or reserve resources throughout use, preferably via project commands. Availability proves no reservation. Defer only conflicts. Leave other runs and locks alone.

Set aside possibly affected results, even passes. Distinguish contention from defects. Check partial effects, resolve or isolate conflicts, repeat affected checks and required reviews, and report gaps.

## Track work

Prefer scripts for deterministic work. Before scaling, test typical and edge cases against known answers. Stop on material mismatch. Automate output checks if feasible.

Track host status, effective settings and unknowns per package. Count workers once per limit across workstreams. Apply team budgets and domain limits.

Match active assignments before queuing. Local queues use no slots. Recheck dependencies, owners, permissions and capacity as work settles. Launch eligible work automatically. Prioritize reviews, blocking fixes and prerequisites. Reserve verification capacity.

Log each dispatch or write in Status before acting, then its outcome. From submission until settlement, reserve the slot and ownership and hold dependent work. Follow host waiting and cancellation rules.

- [Settle questions](#settle-questions) and reply to the same worker via the host.
- Never infer rejection or replace uncertain work (timeout, queue, pending approval or cancellation).
- Settle only on rejection before launch or an exact terminal run with no pending work, including children. Release capacity once. Recheck eligibility after rejection. For launched writes, keep ownership until checking changes, staging and partial effects against original inputs.
- Ignore superseded results. Even if marked delivered, assess only what Status leaves undecided for the current inputs and criteria.

## Reconcile interruptions

Restore any existing plan and Status first. Reconcile before retries, fallbacks, corrections or diagnosis. On host updates or resume, match planned assignments and holds to current host records. Revisit holds only on new evidence. Never poll for clearance.

1. **What finished?** Only host records establish [settlement](#track-work) and attribution. Match alerts to exact requests and runs or mark unknown. Timing, silence and project errors prove neither flags nor clearance. Drop a mistaken local hold only if the host proves that alert was solely a transport error. Attribution clears no restriction. An ordinary failure has a known cause and no restriction.
2. **What is usable?** Hold work an unexplained flag or refusal could affect. Stop affected work on a policy block. Include dependent work and all routes to the same goal. While held or blocked, never rewrite, retry or reroute.

   Track scope, source and release criteria in Status per alert and next action. Only the issuer or its formal delegate can explicitly lift a restriction or exclude that action. Neither settlement nor appeal lifts it. Use official feedback or review channels only with explicit authorization.

## Resume work

Defer all recovery and dispatch until the required lead check passes. Resume automatically only after resolving all holds on the action and rechecking access, permissions, inputs, checks and partial effects. Keep permitted evidence and valid decisions. Follow host transport rules. Never repeat a write with an unknown outcome.

With clearance for a fresh submission, automatically resubmit unchanged on the same route only if the host confirms the original ended before launch. Log it in Status first. Allow one per original across resumes and new flags.

Update Status. Continue authorized independent work. Report gaps and affected resources together once per change.

Compare permitted originals if settled records conflict on the next step. For unresolved coordination conflicts only, allow one authorized read-only investigator per conflict, asynchronously if supported. Seek findings and unknowns only, sharing minimal permitted evidence. No flag investigations, replay or recursive diagnosis. Hold unresolved work.

## Correct failed checks

For project failures, try a scoped fix. Carry attempts and evidence across owners. Repeat an approach only if evidence, prerequisites or hypotheses change. Check partial effects before retrying writes.

A check that fails only because a prerequisite is missing uses no attempt. Supply it or report the gap.

Allow a writer two attempts at a failed check. Then have an investigator find the cause and allow one more. If that also fails, hold the package and report it as unverified.
