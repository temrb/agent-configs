# Coordination

## Assess the plan

Start with the user's plan. Check assumptions, dependencies, acceptance criteria and recovery against the available evidence. Keep sound decisions and fill gaps. Explain material departures. Investigate discoverable facts before asking for decisions. Pause only work that depends on an unresolved choice, missing authorization or prerequisite.

Keep one plan with the lead. For each independent outcome record its inputs, dependencies, owner, permitted resources, checks and required reviews. Separate work with different domain policies where practical. For inseparable work, choose the assignment by its primary deliverable and preserve every applicable safeguard. Update affected outcomes when a shared assumption changes. Use the conversation or existing plan. Write a durable handoff only when authorized and useful for resuming work. Omit secrets and unnecessary private content.

## Assign work

Choose a responsibility by the result needed.

| Responsibility | Deliverable |
| --- | --- |
| Planner | A proposal for sequencing, dependencies or rollback |
| Investigator | Evidence for a bounded question or dependency trace |
| Implementer | An authorized change with checks and a handoff |
| Reviewer | An independent assessment of a specific candidate |
| Specialist | Advice on a difficult assumption or tradeoff |

Keep planning local unless a separate proposal would help. The lead integrates proposals and owns decisions. Advice cannot satisfy required review.

Check inherited history, attachments, workspace access and other data visible to the worker. Use a fresh context and a restricted workspace as needed. A read-only brief does not restrict access. Skip routes that expose unauthorized data. If a required input is missing, obtain a shareable copy before dispatch.

Give each worker a self-contained brief with the goal, exact inputs, permitted resources and actions, exclusions, acceptance checks and stopping point. Exclude secrets and unnecessary private data from briefs and attachments. Prohibit further delegation. Request results, changed resources, checks and remaining uncertainty. Only a designated implementer or the lead may write. Assign one writer per workstream and one owner per resource, including shared services and fixtures. Serialize competing edits even across checkouts.

For [selected guidance](skill-selection.md), tell the worker what applies, why, which steps to omit and what evidence to return. Include accessible sources and necessary references at the intended revision, or supply the relevant permitted content. Check access for that worker, including ignored files and personal installations. Hold assignments missing required guidance and report the gap.

Include these instructions in the brief even when the worker has no other context.

> Follow relevant references read-only within the assignment. If a discovery requires more scope, permission or another assignment, pause that part and tell the lead before proceeding. Report which guidance you applied, skipped or could not access and how that affected your checks.

The lead reconciles gaps against the acceptance criteria.

## Use shared resources

Other runs can interfere even across separate checkouts. Before local or delegated work, identify which shared inputs must stay stable and which resources need exclusive access. Pin a snapshot when a read-only check depends on mutable data. For exclusive access, prefer a private instance or an existing project command that claims the resource for the duration of use. An availability check alone cannot reserve it. If necessary, defer just the conflicting work. Leave other runs and their locks alone.

If interference could affect a result, set aside the affected evidence even if the check passed. Distinguish confirmed contention from a defect in the candidate. Inspect partial effects, then repeat affected checks and required reviews once the conflict is resolved or isolated. Keep unrelated evidence and report unresolved gaps.

## Track work

Use host evidence for job status and effective settings. Mark unreported settings unknown. In the plan associate each assignment with its input revision, owner, selected route, host task and run identifiers when available, status and required evidence. Track resource ownership across domains. Apply host capacity and overall budgets to the combined team and domain limits across that domain's workstreams. Count each worker once toward each applicable limit.

Match requested work to active assignments before queuing new ones. The lead owns the local queue. Recheck dependencies, ownership, permissions and capacity as work settles and launch eligible assignments without requiring another user request. Locally queued work consumes no slots. Prioritize required reviews, blocking fixes and their prerequisites. Leave room for verification. Slow down new assignments if integration falls behind.

Count a submission from launch through settlement. **Settlement** means the host confirms rejection before launch or a terminal result for that exact run with no pending work, including children.

Prefer scripts for deterministic tasks. Before expanding a repetitive batch, check a representative sample against known answers, including edge cases. Stop on a material mismatch. Check each output's content and format automatically where possible.

| Host observation | Lead action |
| --- | --- |
| Submission uncertain or acknowledgment missing | Keep the slot and ownership. Reconcile the original request using only recovery methods supported by the host guide. Never infer rejection from silence or start a replacement while the outcome is unknown. |
| Worker waiting for an answer | Keep the slot and ownership. Answer what you can from the brief and permitted evidence. If a required decision or permission remains, ask the user for it and hold dependent work. Relay the answer to the same worker through the host. |
| Queued, waiting for approval, timed out, cancellation requested or child work pending | Keep the assignment active. Follow host instructions for waiting and cancellation. |
| Definitive rejection before launch | Release the reservation. Recheck eligibility before any new attempt. |
| Matching terminal result with no pending work | Free capacity once. Keep write ownership until inspecting changes, staging and partial effects against the original inputs. |
| Duplicate or stale completion | Leave current work unchanged. Match the exact run even when a thread is reused. |

After an interruption, reconstruct assignments from the plan and authoritative host evidence before resuming. A turn ending, an approval message or a saved note cannot establish settlement. Cancel redundant work through the host. If the outcome remains unknown, report affected resources and continue independent work only.

Distinguish a failed solution from a missing prerequisite. For a failed solution, try a targeted correction within scope. Carry attempts and evidence across owners. Require a changed prerequisite, new evidence or a different hypothesis before repeating a failed approach. Inspect partial effects before retrying writes.

## Review independently

Choose a reviewer who did not produce the item. Use a fresh context where supported. Supply the original requirements, exact candidate, acceptance criteria and relevant decisions. Ask for independent failure cases, severity, location, impact, supporting evidence and coverage gaps.

Validate material findings with a reproducer or decisive evidence. Record how each blocker was fixed or why it was dismissed. An unmet requirement or credible regression that makes delivery unsafe blocks verification. A finished job alone provides no verdict.

When related findings recur, revisit the shared assumption, design or verification method. Inspect comparable cases and, where authorized, add focused regression coverage before requesting another review.

After consequential fixes, obtain targeted re-review from a fresh reviewer. Supply the updated candidate, prior findings, objections and original brief within current sharing limits. Mark superseded instructions as history and state which requirements, permitted inputs and acceptance checks now govern. A requested clarification from the same reviewer adds context without providing fresh coverage. Stop once required coverage is current and material findings are resolved, unless the user requests more.
