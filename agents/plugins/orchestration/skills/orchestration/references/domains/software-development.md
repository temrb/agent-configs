# Software development

Inspect the repository instructions, relevant code, tests and working tree. Identify acceptance checks and independent reviews before editing. For routine, reversible changes with decisive checks, the lead can verify locally.

## Choose software workers

For each delegated software assignment, assess the work and difficulty before applying overrides. [Models](../models.md) gives each tier's model, effort and fallback. Only the lead and designated implementers may edit files.

| Assignment | Responsibility | Tier | Use for |
| --- | --- | --- | --- |
| Mechanical | Investigator | `batch` | Read-only extraction, classification or transformation. Return output for the lead to check and apply |
| Investigation | Investigator | `scout` | Direct lookups, call paths and dependency tracing |
| Planning | Planner | `senior` | An optional plan, or one alternative worth comparing |
| Routine implementation | Implementer | `builder` | Well-defined features, tests, bulk edits and known fixes |
| Complex implementation | Implementer | `senior` | Cross-cutting changes and difficult debugging |
| Independent review | Reviewer | `senior` | Challenge a plan, implementation or integrated candidate |
| Expert consultation | Specialist | `expert` | One consequential decision, competing constraint or persistent unexplained failure |

By default, confirm subscription backing, standard speed and premium modes off before dispatch. Use the host guide for account and setting checks. On standalone clients, the active session's settings or user confirmation can establish these conditions. If they remain uncertain, skip the route and report the gap.

If a tier's model is unavailable, use its listed fallback when the host permits substitution and the budget allows it. Standalone clients may also use the native defaults described in their host guide. Disclose either change. Honor user-specified models and efforts, including standing choices, unless the user authorized an alternative. Never switch models to bypass a worker limit or a missing account or speed check.

## Plan and escalate

- For consequential designs, compare the simplest approach that meets current requirements and safeguards with any proposed abstraction, dependency or operational step. Identify the need it serves and weigh maintenance, failure handling and removal costs. Defer speculative extensions.
- For delegated planning, assign one planner per approach or workstream. Add a second only for an independent complex workstream or a materially different approach.
- For uncertain dependencies or shared contracts, first establish the affected paths, prerequisites, ordered steps, edge cases, tests, reviews and rollback. A difficult fix with a sound checklist can go directly to a Complex implementation writer. Reassess scope and ownership if investigation uncovers a defect.
- Before the [round limit](../coordination.md#review-independently), escalate a disagreement to a specialist only when the answer could change the design and no test can settle it cheaply. Give one read-only question with evidence, constraints and the relevant diff. Ask for a recommendation, rationale, uncertainty and a counterexample or decisive test. End the consultation there. Keep execution, monitoring and repeated reviews with Codex by default.

## Schedule software work

Start with the smallest useful team. Count native and host-managed workers together and exclude the lead. Concurrent jobs share the maximums. Lower user, host, provider and quota limits also apply. Only the user can raise a limit.

| Limit | Lite | Full, start | Maximum |
| --- | --- | --- | --- |
| Writers | 0 or 1 | 1 | 3 |
| Reviewers | 0 or 1 | 1 | 2 |
| Planners and specialists combined | 0 or 1 | 0 or 1 | 2 |
| All active workers, including investigators | 0 to 3 | 1 to 4 | 6 |

Check every applicable limit before each launch and queue the assignment if one is full. Add a writer only when ready packages share nothing and integration keeps up. A validated mechanical batch may use all six slots if no review is waiting.

Overlap only independent work. When a required review is ready or its last prerequisite is running, protect one reviewer slot under every applicable limit from optional work. Let prerequisites and blocking fixes proceed within the limits. Release the hold on dispatch, deferral, cancellation or loss of eligibility.

## Select review coverage

Include every stage the user requests. Assess these requirements separately.

| Stage | When independent review is required | Review target |
| --- | --- | --- |
| Plan | The job is Full | Requirements, justification for added complexity, dependencies, failure handling and rollback |
| Implementation | The job is Full, or a Lite change is substantial | The actual change, edge cases, regressions and tests |
| Integration | The job is Full, or changes interact materially, even with a single writer | Shared contracts and end-to-end behavior on the combined candidate |

A required plan review must clear before the lead or any worker begins dependent implementation. If unavailable, report the gap and continue only planning, investigation or unrelated work. An unverified label cannot waive this prerequisite. Only the user can.

A design review covers the plan alone. One [independent review](../coordination.md#review-independently) can cover implementation and integration when it explicitly examines both. Give extra reviewers distinct risks unless the user specifies a count.

## Protect changes and hand off exact inputs

1. **Assign ownership.** Give each implementer a checklist of permitted paths, checks and expected outputs. The lead owns shared contracts and lockfiles unless explicitly assigned. Coordinate access to generated files, Git state, fixtures, databases and services. A worker investigating a defect should return evidence before expanding scope.
2. **Capture inputs.** Record the base commit, staging and exact working files, including unstaged changes, deletions and relevant untracked files. A diff against `HEAD` omits untracked files. Give an isolated writer a reachable commit or complete scoped patch and missing files. Have them confirm the reconstructed inputs before editing.
3. **Request the writer's delta.** Require changes relative to the supplied snapshot, including new files. A patch against the original commit could replay the user's edits. Check returned paths and obtain missing outputs before integration.
4. **Integrate safely.** Compare current files and staging with the captured inputs. Reconcile intervening edits before applying the delta. Pause conflicting paths if intent is unclear. Check applicability and preserve unrelated work, untracked files and staging.
5. **Supply the review candidate.** Confirm the reviewer's base. Send the full relevant change against that base, including user edits, integrated changes and untracked fixtures. Refresh the diff for re-review. Skip a route if required inputs cannot be shared safely.

## Verify the integrated result

Inspect the combined diff and run acceptance checks on the final files. If a change to code, contracts, configuration, tests or assumptions could alter a verdict, update every affected candidate, including the combined result. Repeat affected checks and required reviews.

Only the lead manages PR watches, when the user requests monitoring or the host requires it for pending work. A PR reference or one-time review alone never starts a watch.
