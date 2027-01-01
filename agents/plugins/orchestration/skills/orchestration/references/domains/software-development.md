# Software development

Inspect project instructions, relevant code, tests and working tree. Identify acceptance checks and reviews before editing.

In debugging handoffs include the feature, action, expected and observed behavior and environment. Distinguish user reports, local reproductions and hypotheses.

## Choose software workers

Match difficulty to [tiers and limits](../models.md#workers) before overrides.

| Assignment | Responsibility | Tier | Use for |
| --- | --- | --- | --- |
| Mechanical | Investigator | `batch` | Read-only extraction, classification or transformation checked by the lead |
| Investigation | Investigator | `scout` | Lookups, call paths and dependencies |
| Full plan | Planner | `senior` | Unless the lead [drafts it](../full-job.md#run-a-full-job) |
| Extra planning | Planner | `senior` | Alternative design, independent workstream or bounded question |
| Routine implementation | Implementer | `builder` | Defined features, tests, bulk edits or fixes |
| Complex implementation | Implementer | `senior` | Cross-cutting changes or difficult debugging |
| Plan review | Reviewer | `senior` | Before dependent edits |
| Change review | Reviewer | `senior` | Implementation or integration |
| Additional reviewer | Reviewer | `expert` | Paired review only |
| Expert consultation | Specialist | `expert` | Consequential choice or persistent unexplained failure |
| Architecture consultant | Specialist | `senior` | Paired consultation only |

## Plan and escalate

Compare consequential designs with the simplest safe solution. Weigh need, maintenance, failure handling and removal cost. Avoid speculation. For shared contracts or uncertain dependencies, map affected paths, order, edge cases and rollback first.

Before the [round limit](../review.md#limit-the-rounds), consult if a design choice depends on a question no cheap test settles. The lead records its view privately. Give one fresh expert a read-only question, constraints, evidence and relevant diff without the lead's preference. Ask for reasons, uncertainty and a counterexample or test. Compare the recommendation with the lead's view. Stop after one answer unless paired.

## Second opinions

Use one reviewer or consultant by default. Follow the [pairing guide](paired-opinions.md) for requested pairs or these Full exceptions only.

- **Review.** Checks cannot rule out a specific costly failure.
- **Architecture consultation.** Viable alternatives face conflicting constraints and reversal is costly.

## Schedule software work

Count native and host workers across jobs, excluding the lead. Jobs without a level use only the maximums. Lower user, host, provider and quota limits also apply. Only the user can raise a limit.

| Limit | Lite | Full, start | Maximum |
| --- | --- | --- | --- |
| Writers | 0 or 1 | 1 | 3 |
| Reviewers | 0 or 1 | 1 | 2 |
| Planners and specialists combined | 0 or 1 | 0 or 1 | 2 |
| All active workers, including investigators | 0 to 3 | 1 to 4 | 6 |

Check every limit before launch. Queue at capacity. Add writers only for disjoint packages when integration keeps up. Between a worker's snapshot and comparison, let no other agent edit that checkout. Use separate worktrees or take turns. A validated mechanical batch may use all six slots if no review is waiting.

Reserve a slot under all limits for a required review from its last running prerequisite or readiness until dispatch, deferral, cancellation or ineligibility.

## Select review coverage

Include every stage the user requests.

| Stage | When independent review is required | Review target |
| --- | --- | --- |
| Plan | The job is Full | Requirements, justification for added complexity, dependencies, failure handling and rollback |
| Implementation | The job is Full, or a Lite change is substantial | The actual change, edge cases, regressions and tests |
| Integration | The job is Full, or changes interact materially, even with a single writer | Shared contracts and end-to-end behavior on the combined candidate |

A required plan review must clear before the lead or any worker begins dependent implementation. If unavailable, report the gap and continue only planning, investigation or unrelated work.

Plan review covers only the plan. One [review](../review.md) can cover implementation and integration if it explicitly checks both.

## Protect changes and hand off exact inputs

1. **Ownership.** The lead owns shared contracts and lockfiles unless explicitly assigned. Coordinate generated files, Git state and services.
2. **Inputs.** Snapshot base commit, index and working files, including deletions and relevant untracked files. Give isolated writers a reachable commit or full scoped patch plus missing files. They confirm inputs and snapshot before editing.
3. **Delta.** Require each writer's changes from that snapshot, including new files. Compare with `--allow` in their checkout to check ownership. Obtain missing outputs before integration.
4. **Integration.** Before applying an isolated delta, compare without `--allow` and reconcile intervening edits. In shared checkouts inspect the diff too, since snapshots lack attribution. Pause ambiguous conflicts. Check applicability and preserve unrelated work, staging and untracked files. Take a new snapshot of your checkout after each integration, because the old one now reports your own edit.
5. **Review.** Confirm each reviewer's base. Send the complete change against it, including user edits, integrated changes and untracked fixtures.
6. **Verification.** Inspect the combined diff and run acceptance checks on final files.

Commit only when the user or project rules call for it, including in worker checkouts. Otherwise pass integrated changes to later writers as patches.
