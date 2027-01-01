# Full jobs

Read this guide only for a Full job. [Coordination](coordination.md) still applies.

## Run a Full job

The lead runs both phases on a branch, preferably in a worktree used only for this job. If the session started in a shared checkout, continue there. Stay on its current branch while other work there may be active.

**Planning.** Resolve facts, then [write the plan](#write-the-plan). If the domain sets a tier for Full plans and the lead is not confirmed to be on its model at that effort or higher, have one planner on that tier draft it. Supply the user's exact words and the evidence. The lead checks, completes and owns the plan. If neither the tier's model nor its fallback is permitted and available, the lead writes it. Get an independent plan review before any dependent edit.

**Implementation.** Record a baseline before any change, meaning the starting state of the inputs and the results of any acceptance checks that already exist. Settle shared contracts first. Release packages whose dependencies are integrated and whose paths have no other owner. Rerun each package's checks, integrate one at a time, then get an independent review of the combined result.

After compaction or an interruption, reread the job folder first. Whoever resumes the job is the lead, not an assigned worker.

## Write the plan

Write one plan in three parts.

1. **Intent** — The user's exact request and amendments, without secrets. Then the [project context](coordination.md#carry-context-across-handoffs), goal, non-goals, constraints and numbered requirements, each with an acceptance check.
2. **Decisions** — The job's one decision log. Number each choice and give its reason, its source and how to reverse it. Add interface contracts, pitfalls, edge cases, rollback and open questions. Include signatures, schemas, state transitions or a short example where they remove ambiguity, never full implementations.
3. **Work packages** — One [package record](coordination.md#assess-the-plan) each.

Only the lead changes the plan. Give each writer the intent, its package and the decisions it cites. Before review, confirm that every requirement has a package and a check, every cited item exists, dependencies form an order and each shared resource has one owner.

## Keep a job folder

For a Full job that edits files, create `.orchestration/<job>/` in the checkout, with `*` in `.orchestration/.gitignore`. Keep the plan with its decision log, the review results and the baseline there. Only the lead writes to it. If it cannot be created, keep the plan in the conversation. When the job stops at a plan or review, create nothing.

Resume in the same checkout, because other worktrees lack the folder. If quota runs low, stop at a clean point with the plan current. After a verified result with nothing held, put the decision log in the report, then delete this job's folder only. Otherwise keep it. Never remove the worktree itself.

Start the plan file with the job's status and the date it last changed, and keep both current. Delete older `.orchestration/` folders only if the user asks, because another thread may be using them.

## Handle contradictions

Writers report evidence that contradicts the plan. They never work around it silently.

- **Local** — No requirement, decision, contract, owned path or acceptance check changes. Adapt, continue and report it.
- **Plan** — A decision, contract, owned path or check must change. Pause that part, hold dependent work, amend the plan and repeat affected reviews. The amended plan starts a [new gate](review.md#limit-the-rounds). Do this once per job. After that, hold the part and report it.
- **Intent** — A requirement is infeasible or conflicts with another. Stop that part and [settle the question](coordination.md#settle-questions). Never change a requirement silently.
