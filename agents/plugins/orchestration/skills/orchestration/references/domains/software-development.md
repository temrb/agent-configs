# Software development

Inspect the repository instructions, relevant code, tests and working tree. Identify acceptance checks and independent reviews before editing. For routine, reversible changes with decisive checks, the lead can verify locally.

## Choose software workers

For each delegated software assignment, assess the work and difficulty before applying overrides. These preferences refine the [shared responsibilities](../coordination.md#assign-work). Use the lowest sufficient listed effort. Only the lead and designated execution workers may edit files.

| Assignment | Responsibility | Preferred model | Effort | Pool | Use for |
| --- | --- | --- | --- | --- | --- |
| Mechanical | Investigator | Codex `gpt-6-luna` | `low`, `medium`, `high` | Mechanical | Read-only extraction, classification or transformation. Return output for the lead to check and apply |
| Investigation | Investigator | Codex `gpt-6.2-sol` | `low`, `medium` | General | Direct lookups at low, call paths and dependency tracing at medium |
| Planning | Planner | Codex `gpt-6.3-astra` | `high`, `xhigh` | Complex or Deep reasoning | Decomposition, sequencing and dependencies |
| Routine execution | Implementer | Codex `gpt-6.3-astra` | `medium` | General | Well-defined features, tests, bulk edits and known fixes |
| Complex execution | Implementer | Codex `gpt-6.3-astra` | `high` | Complex | Cross-cutting changes and difficult debugging |
| Independent review | Reviewer | Codex `gpt-6.3-astra` | `high` | Complex | Challenge a plan, implementation or integrated candidate |
| Deep reasoning | Specialist | Codex `gpt-6.3-astra` | `xhigh` | Deep reasoning | Difficult design decisions, competing constraints or persistent unexplained failures |
| Expert consultation | Specialist | Claude `claude-opus-5-6` | `high`, `xhigh` | Expert | An independent opinion on one consequential decision |

By default, confirm subscription backing, standard speed and premium modes off before dispatch. Use the host guide for account and setting checks. On standalone clients, the active session's settings or user confirmation can establish these conditions. If they remain uncertain, skip the route and report the gap.

If a preferred model is unavailable, the same provider's default model on the same subscription at the selected effort is an eligible fallback when the host permits substitution and the budget allows it. Standalone clients may also use the native defaults described in their host guide. Honor user-specified models and efforts, including standing choices, unless the user authorized an alternative. Never switch models to bypass a full pool or a missing account or speed check.

## Plan and escalate

- For consequential designs, compare the simplest approach that meets current requirements and safeguards with any proposed abstraction, dependency or operational step. Identify the need it serves and weigh maintenance, failure handling and removal costs. Defer speculative extensions.
- Keep planning local when the lead can resolve it. For delegated planning, assign one planner per approach or workstream. Use `high` in Complex for routine sequencing. If an unresolved constraint could reverse the plan, give that planner `xhigh` in Deep reasoning. This uses one planner slot and one Deep reasoning slot without a separate specialist. Add a second planner only for an independent complex workstream or a materially different approach.
- For uncertain dependencies or shared contracts, first establish the affected paths, prerequisites, ordered steps, edge cases, tests, reviews and rollback. A difficult fix with a sound checklist can go directly to a Complex execution writer. Reassess scope and ownership if investigation uncovers a defect.
- Escalate unresolved technical disagreements to Deep reasoning or Expert consultation. Give Opus one read-only question with evidence, constraints and the relevant diff. Use `high` by default and `xhigh` for a difficult tradeoff or critical assumption. Ask for a recommendation, rationale, uncertainty and a counterexample or decisive test. End the consultation there. Keep execution, monitoring and repeated reviews with Codex by default.

## Schedule software work

Start with the smallest useful team. Share these default ceilings across all software workstreams, counting native and host-managed workers together and excluding the lead. Respect tighter host, provider and user limits.

| Scope | Maximum concurrent workers |
| --- | ---: |
| All software workers | 20 |
| Astra across all efforts | 8 |
| Mechanical pool | 15 |
| General pool | 10 |
| Complex pool | 5 |
| Deep reasoning pool | 2 |
| Expert pool | 2 |
| Planners across both pools | 2 |
| Reviewers | 3 |

Check the total, assessed pool, role and actual model before every launch. If a native default hides the model, reserve against every model ceiling it could use. Queue the assignment if any applicable ceiling is full. Overrides and fallbacks preserve the original pool and role. For example, a routine planner requested at `medium` still needs a Complex slot and a planner slot. Follow [assignment tracking](../coordination.md#track-work) through cancellation, recovery and inspection.

Overlap only independent work. When a required review is ready or its last prerequisite is running, protect one reviewer slot under every applicable limit from optional work. Let prerequisites and blocking fixes proceed within the ceilings. Release the hold on dispatch, deferral, cancellation or loss of eligibility.

## Select review coverage

Include every stage the user requests. Assess these requirements separately.

| Stage | When independent review is required | Review target |
| --- | --- | --- |
| Plan | A wrong design assumption would be costly to reverse | Requirements, justification for added complexity, dependencies, failure handling and rollback |
| Implementation | Changes are substantial or consequential, including public contracts | The actual change, edge cases, regressions and tests |
| Integration | Changes interact materially, even with a single writer | Shared contracts and end-to-end behavior on the combined candidate |

A required plan review must clear before the lead or any worker begins dependent implementation. If unavailable, report the gap and continue only planning, investigation or unrelated work. An unverified label cannot waive this prerequisite.

A design review covers the plan alone. One [independent review](../coordination.md#review-independently) can cover implementation and integration when it explicitly examines both. Give extra reviewers distinct risks unless the user specifies a count.

## Protect changes and hand off exact inputs

1. **Assign ownership.** Give each implementer a checklist of permitted paths, checks and expected outputs. The lead owns shared contracts and lockfiles unless explicitly assigned. Coordinate access to generated files, Git state, fixtures, databases and services. A worker investigating a defect should return evidence before expanding scope.
2. **Capture inputs.** Record the base commit, staging and exact working files, including unstaged changes, deletions and relevant untracked files. A diff against `HEAD` omits untracked files. Give an isolated writer a reachable commit or complete scoped patch and missing files. Have them confirm the reconstructed inputs before editing.
3. **Request the writer's delta.** Require changes relative to the supplied snapshot, including new files. A patch against the original commit could replay the user's edits. Check returned paths and obtain missing outputs before integration.
4. **Integrate safely.** Compare current files and staging with the captured inputs. Reconcile intervening edits before applying the delta. Pause conflicting paths if intent is unclear. Check applicability and preserve unrelated work, untracked files and staging.
5. **Supply the review candidate.** Confirm the reviewer's base. Send the full relevant change against that base, including user edits, integrated changes and untracked fixtures. Refresh the diff for re-review. Skip a route if required inputs cannot be shared safely.

## Verify the integrated result

Inspect the combined diff and run acceptance checks on the final files. If a change to code, contracts, configuration, tests or assumptions could alter a verdict, update every affected candidate, including the combined result. Repeat affected checks and required reviews. Retain unaffected evidence. Report remaining blockers and missing coverage.

Only the lead manages PR watches, when the user requests monitoring or the host requires it for pending work. A PR reference or one-time review alone never starts a watch.
