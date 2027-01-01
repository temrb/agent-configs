# Software development

Inspect the repository instructions, relevant code, tests and working tree. Identify acceptance checks and independent reviews before editing.

For debugging, include the feature, user action, expected and observed behavior and environment in the [handoff](../coordination.md#carry-context-across-handoffs). Distinguish user reports, local reproductions and hypotheses.

## Choose software workers

For each delegated software assignment, assess the work and difficulty before applying overrides. [Models](../models.md) gives each tier's model, effort and fallback.

| Assignment | Responsibility | Tier | Use for |
| --- | --- | --- | --- |
| Mechanical | Investigator | `batch` | Read-only extraction, classification or transformation. Return output for the lead to check and apply |
| Investigation | Investigator | `scout` | Direct lookups, call paths and dependency tracing |
| Full plan | Planner | `senior` | Drafting a Full job's plan, unless [the lead writes it](../full-job.md#run-a-full-job) |
| Extra planning | Planner | `senior` | A materially different approach, an independent complex workstream or one bounded question |
| Routine implementation | Implementer | `builder` | Well-defined features, tests, bulk edits and known fixes |
| Complex implementation | Implementer | `senior` | Cross-cutting changes and difficult debugging |
| Plan review | Reviewer | `senior` | Challenging a plan before dependent edits |
| Change review | Reviewer | `senior` | Challenging an implementation or integrated candidate |
| Expert consultation | Specialist | `expert` | One consequential decision, competing constraint or persistent unexplained failure |

## Plan and escalate

- For consequential designs, compare the simplest approach that meets current requirements and safeguards with any proposed abstraction, dependency or operational step. Identify the need it serves and weigh maintenance, failure handling and removal costs. Defer speculative extensions.
- For uncertain dependencies or shared contracts, first establish the affected paths, order, edge cases and rollback.
- Before the [round limit](../review.md#limit-the-rounds), escalate a disagreement to a specialist only when the answer could change the design and no test can settle it cheaply. Give one read-only question with evidence, constraints and the relevant diff. Ask for a recommendation, rationale, uncertainty and a counterexample or decisive test. End the consultation there.

## Schedule software work

Count native and host-managed workers together and exclude the lead. Concurrent jobs share the maximums. A job without a level has only the maximums. Lower user, host, provider and quota limits also apply. Only the user can raise a limit.

| Limit | Lite | Full, start | Maximum |
| --- | --- | --- | --- |
| Writers | 0 or 1 | 1 | 3 |
| Reviewers | 0 or 1 | 1 | 2 |
| Planners and specialists combined | 0 or 1 | 0 or 1 | 2 |
| All active workers, including investigators | 0 to 3 | 1 to 4 | 6 |

Check every applicable limit before each launch and queue the assignment if one is full. Add a writer only when ready packages share nothing and integration keeps up. Between a worker's snapshot and comparison, let no other agent edit that checkout. Use separate worktrees or take turns. A validated mechanical batch may use all six slots if no review is waiting.

When a required review is ready or its last prerequisite is running, protect one reviewer slot under every applicable limit from optional work. Release the hold on dispatch, deferral, cancellation or loss of eligibility.

## Select review coverage

Include every stage the user requests.

| Stage | When independent review is required | Review target |
| --- | --- | --- |
| Plan | The job is Full | Requirements, justification for added complexity, dependencies, failure handling and rollback |
| Implementation | The job is Full, or a Lite change is substantial | The actual change, edge cases, regressions and tests |
| Integration | The job is Full, or changes interact materially, even with a single writer | Shared contracts and end-to-end behavior on the combined candidate |

A required plan review must clear before the lead or any worker begins dependent implementation. If unavailable, report the gap and continue only planning, investigation or unrelated work.

A design review covers the plan alone. One [independent review](../review.md) can cover implementation and integration when it explicitly examines both. Give extra reviewers distinct risks unless the user specifies a count.

## Protect changes and hand off exact inputs

1. **Assign ownership.** The lead owns shared contracts and lockfiles unless explicitly assigned. Coordinate access to generated files, Git state and services.
2. **Capture inputs.** Snapshot the base commit, staging and exact working files, including unstaged changes, deletions and relevant untracked files. A diff against `HEAD` omits untracked files. Give an isolated writer a reachable commit or complete scoped patch and missing files. Have them confirm the inputs and take their own snapshot before editing.
3. **Request the writer's delta.** Require changes relative to the supplied snapshot, including new files. A patch against the original commit could replay the user's edits. Confirm that changes stay inside owned paths, comparing with `--allow` where the writer worked, and obtain missing outputs before integration.
4. **Integrate safely.** Before applying an isolated delta, compare your checkout without `--allow` and reconcile intervening edits. In a shared checkout, inspect the diff too, because a comparison cannot say who made an edit. Pause conflicting paths if intent is unclear. Check applicability and preserve unrelated work, untracked files and staging. Take a new snapshot of your checkout after each integration, because the old one now reports your own edit.
5. **Supply the review candidate.** Confirm the reviewer's base. Send the full relevant change against that base, including user edits, integrated changes and untracked fixtures.
6. **Verify the result.** Inspect the combined diff and run acceptance checks on the final files.

Commit only when the user or project rules call for it, on the job branch as well as in a writer's worktree. Without commits, give each later writer a patch that includes the packages already integrated.
