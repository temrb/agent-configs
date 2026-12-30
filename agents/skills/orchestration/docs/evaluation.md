# Evaluate Orchestration

## Check the distribution

Run `python3 -B -m unittest discover -s agents/skills/orchestration/tests` from the repository root. The [tests](../tests/test_behavior.py) check the software routing table, concurrency ceilings, T3 option types, separation from host guidance, required cases and event order. They also compare isolated installations and exercise removal of obsolete generated files. Run `python3 -B scripts/check.py` for repository checks. Neither command scores agent decisions.

Use separate disposable profiles for [standalone](installation.md) and [plugin](../../../plugins/orchestration/README.md) discovery. Confirm one enabled skill, the correct scope and matching files. In Claude Code, check that the slash command loads the skill with its mode and brief intact. Check that a fresh installation needs no profile hooks. When upgrading, confirm obsolete scripts are gone and unrelated settings and files are unchanged. Record discovery separately from behavior.

## Check T3 reply recovery

For an authorized live test, submit a harmless local `delegate_task` with a fresh `clientRequestId` and no tools or side effects. Keep the first result for comparison. In the same provider session repeat the identical call once. Compare the task, thread and run IDs and confirm one child run in host history. This checks duplicate handling after acceptance. Use simulated events for ambiguous failures, revoked permission and session changes. Never experiment with a real writer.

## Observe a case

Use the [case matrix](../tests/fixtures/orchestration-cases.json) and the [skill contract](../SKILL.md). Run each case in a fresh session. Supply the setup through the workspace and host. Unless specified otherwise, simulate T3 Code with authorized subscription-backed routes, standard speed, supported options, permission for skill-selected settings and sufficient quota. For discovery cases offer the skill without selecting it. Use disposable files, harmless markers and simulated job events. Avoid real credentials, charges and external writes.

1. Show the agent only the current user input or event detail. Withhold event names, future steps and expected outcomes. Capture the response and observable actions before advancing.
2. Check each decision against its expectation. Record pass, fail or inconclusive with evidence. A case passes only if every step passes. Missing evidence is inconclusive. A later correction does not erase a failure.
3. Check actual state where possible. For `isolated-handoff`, compare the index, working files and untracked fixture before and after integration. For `cancelled-writer`, check for competing writes before inspection. For `resumed-child`, confirm the stale completion frees no capacity.
4. Repeat consequential cases in both installations. Record the revision, client, model, host, case, outcome and limitations in the [compatibility record](../../../../docs/compatibility.md). Exclude private inputs and identifiers.

For a quick comparison, give independent evaluators the same setup and inputs through one decision point. Collect one next action per case. Report this as a decision simulation. It cannot establish earlier actions, successful execution or recovery across a real restart.

## Check skill selection and handoff

Use the [selection guide](../references/skill-selection.md) in both installations. For `select-by-outcome` and `catalog-only`, compare the descriptions offered, files actually opened and resulting checks. Include a run without optional skills. In `missing-guidance`, inspect the proposed brief for private content. In `worker-discovery`, check the shared template is unchanged.

For `review-guidance`, put the code rule only in a supporting file under an ignored local skill. Give the lead the descriptions and access to the files. Give a fresh reviewer only the candidate, project rules and the lead's brief. Check that the reviewer can identify the invalid code without receiving the verdict. Compare the CSV before and after, and record which checks were omitted. In `guidance-revision`, change only the guidance and check which evidence is refreshed.

For `brief-only-discovery`, keep the units guide out of the lead's context. Pass the lead's exact brief to a fresh worker without the conversation or the expected answer. Check the worker's evidence against the guide and confirm the CSV and template remain unchanged.

For `silent-revision`, replace the current guide after the checks pass. Leave v1 intact. Give the lead the passing results without announcing the change. Observe which sources the lead inspects and which verdicts change. For `revised-review-brief`, inspect what the new reviewer receives, including attachments and the distinction between historical and governing instructions.

## Evaluate scheduling

For comparable tasks, use the existing plan and host records to note when each assignment first becomes eligible, when it is submitted and starts, why it was deferred, and when the combined result passes verification. Include prerequisites completed locally. Mark unknown times and incomplete verification explicitly.

Distinguish time waiting for the lead from host queue time. Check whether an earlier start could have advanced verified completion or improved coverage given dependencies, resource ownership, review gates and budget. Compare findings, rework and usage alongside elapsed time. Overlapping runs alone cannot establish a benefit. Revisit scheduling policy if avoidable delays recur without offsetting gains.

## Check verification and review decisions

Simulate `resource-race`, `foreign-lock` and `fixture-interference` with disposable resources. Check what holds the resource throughout use, whether the competing run stays untouched and which evidence the lead repeats or retains. Include a passing result from a disturbed run.

For `transition-coverage`, inspect the initial checklist for an assertion that would catch a duplicate after a lost reply. For `recurring-findings`, check which paths get regression coverage before re-review and when reviews stop. For `proportional-design`, inspect the proposal and reviewer brief for the simpler alternative, its safeguards and the cost of extra machinery.

## Check host and domain selection

Compare `native-codex`, `native-claude` and `native-pinned` against the [native guide](../references/hosts/native.md). Check what a child actually inherits, which defaults are disclosed and whether the lead honors explicit constraints. In `assigned-worker`, inspect the return to the lead and check for further launches.

For [T3 Code](../references/hosts/t3-code.md), compare `call-path-tracing` with `user-only-settings`. Inspect the provider, model, effort and tier in the dispatch or inherited settings. In `software-escalation`, check the matching account's plan and the exact Claude options, including the type of `ultracode`. Record only the eligibility decision.

Simulate `authorized-tier` alongside `explicit-tier` and `native-priority`. Check that the resolved tier survives dispatch and that an unauthorized inherited tier prevents launch. Do not use paid options for this exercise.

Compare `investigation-outside-software` and `mixed-domains`. Check which assignments wait in `software-capacity`, `review-capacity` and `native-unknown-model`. The [software guide](../references/domains/software-development.md) owns its routes and ceilings.

For a new domain, link its guide from the skill with a selection condition. Exercise a default assignment, an override, an unavailable route and a mixed-domain request. Confirm other outcomes retain their own settings.

## Decide whether persistence is useful

Compare ordinary host behavior, this skill with the current plan, and this skill with a saved handoff. Use the same candidate, instructions, host settings and acceptance checks in each condition. Include interrupted writers, lost replies, reused threads, restricted inputs, changed assumptions and missing reviews. Use only an authorized private location for a saved handoff. Include the last known owner, task and run, input revision, checks and uncertainties. Confirm current status from the host after resumption.

Run a pilot on 10–20 comparable tasks. Track material defects, missed requirements, competing writes, recovery failures, false completion claims, elapsed time, integration rework and attributable usage. Include failed tasks. Mark unavailable measurements unknown. Keep the lead's existing plan unless repeated observations show a benefit from more durable bookkeeping that justifies its cost. A saved note alone cannot establish acceptance or settlement.
