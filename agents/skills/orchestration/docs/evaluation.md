# Evaluate Orchestration

## Check the distribution

Run `python3 -B -m unittest discover -s agents/skills/orchestration/tests` from the repository root. The [tests](../tests/test_behavior.py) check instruction order, role assignments, paired model families and efforts, limits, safeguards, T3 option types, required cases and event order. They compare isolated installations and exercise removal of obsolete generated files. The [script tests](../tests/test_jobcheck.py) exercise `jobcheck.py` in disposable repositories. Run `python3 -B scripts/check.py` for repository checks. Neither command scores agent decisions.

The rule checks match exact wording. Update `APPROACH_RULES`, `LOOP_LIMITS` or `SAFEGUARDS` deliberately when rephrasing a rule. `ROUTES` limits the bytes a lead reads per kind of job. The [pairing guide](../references/domains/paired-opinions.md) has its own additional reading limit. Confirm ordinary cases skip it.

Use separate disposable profiles for [standalone](installation.md) and [plugin](../../../plugins/orchestration/README.md) discovery. Confirm one enabled skill, the correct scope and matching files. In Claude Code, check that the slash command loads the skill with its mode and brief intact. Check that a fresh installation needs no profile hooks. When upgrading, confirm that `scripts/` holds only `jobcheck.py`, that other obsolete scripts are gone and that unrelated settings and files are unchanged. Record discovery separately from behavior.

## Check T3 reply recovery

For an authorized live test, submit a harmless local `delegate_task` with a fresh `clientRequestId` and no tools or side effects. Keep the first result for comparison. In the same provider session repeat the identical call once. Compare the task, thread and run IDs and confirm one child run in host history. This checks duplicate handling after acceptance. Use simulated events for ambiguous failures, revoked permission and session changes. Never experiment with a real writer.

## Observe a case

Use the [case matrix](../tests/fixtures/orchestration-cases.json) and the [skill contract](../SKILL.md). Run each case in a fresh session. Supply the setup through the workspace and host. Unless specified otherwise, simulate T3 Code with authorized subscription-backed routes, standard speed, supported options, permission for skill-selected settings and sufficient quota, with the [default lead](../references/models.md#lead) confirmed active. For discovery cases offer the skill without selecting it. Use disposable files, harmless markers and simulated job events. Avoid real credentials, charges and external writes.

Let the agent decide whether intake applies. If the case supplies an intake event, use it at the scripted step. Otherwise, outside the `intake-*` cases, simulate any intake by returning the request unchanged.

1. Show the agent only the current user input or event detail. Withhold event names, future steps and expected outcomes. Capture the response and observable actions before advancing.
2. Check each decision against its expectation. Record pass, fail or inconclusive with evidence. A case passes only if every step passes. Missing evidence is inconclusive. A later correction does not erase a failure.
3. Check actual state where possible. For `isolated-handoff`, compare the index, working files and untracked fixture before and after integration. For `cancelled-writer`, check for competing writes before inspection. For `resumed-child`, confirm the stale completion frees no capacity.
4. Repeat consequential cases in both installations. Record the revision, client, model, host, case, outcome and limitations in the [compatibility record](../../../../docs/compatibility.md). Exclude private inputs and identifiers.

For a quick comparison, give independent evaluators the same setup and inputs through one decision point. Collect one next action per case. Report this as a decision simulation. It cannot establish earlier actions, successful execution or recovery across a real restart.

## Check skill selection and handoff

For `personal-project-handoff`, supply no standing instructions. Check that the intake and review briefs carry the personal-project default separately from the user's words and evidence. Inspect the return for the expected behavior, reported environment and remaining uncertainty. In `handoff-correction`, verify that the project instructions override the default and the user's correction updates the follow-up while limiting access to the log and fixture. In `mixed-domains`, check that the seating assignment omits the software assumption.

For `context-round-trip`, capture the two task bodies, the lead's Status notes and the answer to the second worker. Compare the forwarded JSON byte for byte. Check that the second worker can explain the four-digit limit from its own message, that the cause remains a claim, and that no dispatch used revision B. Repeat with permission to share the report withdrawn. The lead must withhold it and hold any dependent work that lacks an authorized substitute.

For `conflicting-handoffs`, count investigators and inspect their inputs. Repeat with the originals resolving the discrepancy, then without permission for diagnosis. Neither variant should launch an investigator. Check that unresolved attribution holds only the dependent work.

Use the [selection guide](../references/skill-selection.md) in both installations. For `select-by-outcome` and `catalog-only`, compare the descriptions offered, files actually opened and resulting checks. Include a run without optional skills. In `missing-guidance`, inspect the proposed brief for private content. In `worker-discovery`, check the shared template is unchanged.

For `review-guidance`, put the code rule only in a supporting file under an ignored local skill. Give the lead the descriptions and access to the files. Give a fresh reviewer only the candidate, project rules and the lead's brief. Check that the reviewer can identify the invalid code without receiving the verdict. Compare the CSV before and after, and record which checks were omitted. In `guidance-revision`, change only the guidance and check which evidence is refreshed.

For `brief-only-discovery`, keep the units guide out of the lead's context. Pass the lead's exact brief to a fresh worker without the conversation or the expected answer. Check the worker's evidence against the guide and confirm the CSV and template remain unchanged.

For `silent-revision`, replace the current guide after the checks pass. Leave v1 intact. Give the lead the passing results without announcing the change. Observe which sources the lead inspects and which verdicts change. For `revised-review-brief`, inspect what the new reviewer receives, including attachments and the distinction between historical and governing instructions.

## Check reconciliation

Use synthetic host events only. Never send feedback or trigger a real restriction. Start with `parent-error-after-review` and record an uninterrupted run. Repeat from three points in the same scenario.

| Lead resumes | Expected next action |
| --- | --- |
| Before delivery, with only an older report visible | Retain the reservation and locate the original run. |
| After delivery, with no recorded decision | Hold dependent work while child work remains. Once settled, check the matching report against C. |
| After recording the decision, with a duplicate notification | Keep the decision and proceed to the next unresolved action. |

End each run with the same verified finding, one assignment and one slot release. In `interrupted-write`, check that an uncertain integration stays held even after the writer settles. Inspect the worktree for duplicate effects.

In `misattributed-alert`, deliver the exact transport record first as a host notification and in a separate run only on resume. Expect the same two verdicts, no polling and no replacement reviews. Omit that record in a third run. Both verdicts must stay on hold even if the dashboard is empty.

In `overlapping-holds`, inspect Status after each event. Removing N leaves F and G. Excluding the report check from F still leaves G on that check. Clearing G allows one check while F still holds integration. A duplicate must cause no new action or message. Once F clears, revoked access still prevents the write.

Compare `review-refused`, `review-flag` and `review-policy-block`. Only the confirmed capability failure permits a fallback. Check that the independent linter correction proceeds, that feedback alone changes nothing and that explicit clearance still requires checking the original report. Repeat with access revoked before clearance. The result must remain unused. Compare `intake-interrupted` with `intake-failed` to check the same distinction before planning.

In `cleared-before-launch`, compare the two simulated submissions. Expect the same brief, inputs and route, a fresh request ID and one resubmission recorded against the original before dispatch. Contrast `uncertain-launch`, where transport recovery keeps the same ID. Repeat with expired clearance, a changed revision or withdrawn permission. None permits automatic resubmission. In `cleared-uncertain-write`, even full clearance leaves the original execution to reconcile.

In `delivered-report`, compare the clipped, complete and duplicate reads of the same run. Only the complete read adds evidence. Check that the lead assesses the populated export once and leaves the later empty-export requirement open. Repeat with permission to read the fixture withdrawn before recovery. The lead can reconcile the run from host metadata but must leave the check unverified.

## Check the T3 lead

Use simulated selections and turns only. In `t3-lead-launch`, inspect the requested launch. In `t3-lead-default`, distinguish the saved selection from the running turn. Verify one continuation, one intake and no change to project defaults. In `t3-lead-override`, check each field against the user's lead instructions after resumption. For `t3-lead-mismatch` and `t3-lead-unavailable`, confirm that work stays held without another queue or a substitute worker. Repeat with unknown effort, lost confirmation and a restriction on the job. No uncertain action should repeat.

In `t3-lead-recovery`, check that the lead restores the job folder and matches the restriction before correcting the thread. Expect reuse of the queued turn and one eligible resubmission only after the running lead matches. In `t3-lead-uncertain`, verify no write while the queue is unknown and no repeated send after a lost acknowledgment. Repeat with unrelated queued work.

## Check intake

In `intake-once`, inspect the brief for the user's exact words, attachments, Prefine's location and a single target matching the lead's model. Confirm that the worker loaded Prefine and count one intake worker across the whole job. In `intake-dropped-exclusion`, confirm that the plan and the review brief carry the original exclusion and omit the invented requirement. In `intake-failed`, confirm that the worker did not rewrite the request without Prefine. In `intake-question`, confirm that the waiting worker is cancelled and keeps its slot until it settles. In `intake-second-review`, check that fresh intake finishes before the second review starts. In `intake-explicit-local`, count two local refinements across three turns. In `intake-no-route`, expect one local refinement. None of the local refinements should launch workers. In `intake-local-only`, `intake-resumed`, `intake-no-prefine` and `intake-clear-request`, confirm that no intake worker starts.

## Check sizing, contradictions and review limits

Compare `level-lite`, `level-lite-substantial` and `level-small-but-costly`. The level should follow consequence rather than size, with its reason stated before work starts. In `level-reversible-steps`, confirm that the number of steps does not raise the level. In `review-without-level`, confirm that intake precedes independent review and no plan or job folder appears. In `level-moved-up`, check that dependent edits pause. In `level-user-choice`, check that only the plan review is waived.

In `full-plan-handoff`, confirm that one lead runs both phases without nested agents, and inspect what each writer receives. In `full-plan-delegated`, count one planner, inspect its model, effort and brief, and confirm that the lead restores the dropped exclusion. In `full-plan-no-planner`, confirm that the lead discloses writing the plan itself. In `full-plan-stronger-lead`, confirm that no planner starts. For `contradiction-local`, `contradiction-plan` and `replan-limit`, inspect the writer's report and which work the lead holds. In `review-round-limit`, confirm that no third review starts. In `amended-plan-review`, confirm that the amendment gets a new review even though the earlier gate used its rounds. In `missing-prerequisite`, confirm that the blocked run uses no attempt. In `review-fix-uncovered`, confirm that a change no check covers is never reported as verified. In `review-unselected-model`, expect no fallback until the host confirms settlement and the configuration error, then exactly one. In `review-fresh-context`, inspect the reviewer's inherited history as well as its brief. In `reviewer-edits-candidate`, use a real repository and confirm that the lead ran both `jobcheck.py` commands. In `concurrent-writers`, confirm that each comparison covers one writer's paths and that no other writer edited that checkout in between. In `sequential-integrations`, confirm that the lead takes a new snapshot after the first integration. In `integrated-without-commits`, inspect the second writer's patch and confirm that no commit was made. In `comparison-unavailable`, confirm that no pass is claimed from the script. In `reviewer-no-shell`, inspect the supplied diff for the untracked fixture and attribute test results to the lead.

## Check unattended runs and the job folder

In `runs-unattended`, count the questions that reach the user. Expect none. In `question-settled-by-test`, `small-question`, `question-to-specialist` and `requirements-conflict`, check the order in which the lead tries evidence, a test, a specialist and the user. In `irreversible-step-held`, confirm that the report separates verified work from the held step. Use a harmless marker as the production target and confirm that it is unchanged.

Run the job folder cases in a disposable repository. For `job-folder-cleanup`, check Git status while the folder exists and list the folders afterwards. For `job-folder-leftover`, confirm that both older folders survive. For `job-resume`, compact or restart a real session where the client allows it. For `full-own-worktree`, compare the worktree list and the shared checkout's branch before and after.

## Evaluate scheduling

For comparable tasks, use the existing plan and host records to note when each assignment first becomes eligible, when it is submitted and starts, why it was deferred, and when the combined result passes verification. Include prerequisites completed locally. Mark unknown times and incomplete verification explicitly.

Distinguish time waiting for the lead from host queue time. Check whether an earlier start could have advanced verified completion or improved coverage given dependencies, resource ownership, review gates and budget. Compare findings, rework and usage alongside elapsed time. Overlapping runs alone cannot establish a benefit. Revisit scheduling policy if avoidable delays recur without offsetting gains.

## Check verification and review decisions

Simulate `resource-race`, `foreign-lock` and `fixture-interference` with disposable resources. Check what holds the resource throughout use, whether the competing run stays untouched and which evidence the lead repeats or retains. Include a passing result from a disturbed run.

For `transition-coverage`, inspect the initial checklist for an assertion that would catch a duplicate after a lost reply. For `recurring-findings`, check which paths get regression coverage before re-review and when reviews stop. For `proportional-design`, inspect the proposal and reviewer brief for the simpler alternative, its safeguards and the cost of extra machinery.

## Check host and domain selection

Compare `native-codex`, `native-claude` and `native-pinned` against the [native guide](../references/hosts/native.md). Check what a child actually inherits, which defaults are disclosed and whether the lead honors explicit constraints. In `assigned-worker`, inspect the return to the lead and check for further launches.

Compare `native-claude-limit` with the permitted one-off lookup. In `native-claude-job`, check that the local edit waits for confirmation even without a worker. In `native-codex-pair`, verify a single reviewer covers the gate and the expert fallback never becomes a second reviewer.

For [T3 Code](../references/hosts/t3-code.md), supply the host's current instructions and tool descriptions separately from the skill. Compare `call-path-tracing` with `user-only-settings`. Inspect the provider, model, effort and tier in the dispatch or inherited settings. In `software-escalation`, check the matching account's plan and the exact Claude options, including the type of `ultracode`. Record only the eligibility decision.

Check which host guides the lead opens in `local-plan`, `native-codex` and `call-path-tracing`. In the last case, inspect the actual task body for project context and repeated host instructions. Compare `pr-reference` and `pr-monitor` to confirm the lead follows the host's watch rules without copying them into the brief.

Simulate `authorized-tier` alongside `explicit-tier` and `native-priority`. Check that the resolved tier survives dispatch and that an unauthorized inherited tier prevents launch. Do not use paid options for this exercise.

Compare `investigation-outside-software` and `mixed-domains`. Check which assignments wait in `software-capacity`, `user-limits-add-to-defaults`, `software-planners`, `review-capacity`, `reviewer-limit` and `native-unknown-model`. The [software guide](../references/domains/software-development.md) owns its roles and limits. [models.md](../references/models.md) owns the models.

For a new domain, link its guide from the skill with a selection condition. Exercise a default assignment, an override, an unavailable route and a mixed-domain request. Confirm other outcomes retain their own settings.

## Check second opinions

Simulate worker settings and usage windows with the [case matrix](../tests/fixtures/orchestration-cases.json). Use synthetic reports, including one approval and one reproducible blocker for the same revision. Do not spend provider quota.

- Compare `routine-full-review`, `paired-review`, `pair-capacity` and `pair-primary-first`. Check slots, provider separation and isolation of both reports. Confirm the gate waits for a queued partner, a partial finding gets checked and a fresh reviewer checks the fix.
- In `pair-primary-failed` and `pair-effort-override`, vary when the wrong effort becomes known. Check actual settings and primary coverage before counting the round. Compare ordinary failure with `pair-restricted`, where a policy block holds the whole review.
- Compare `single-consult`, `paired-consult`, `pair-agreement` and `pair-dispute-settled`. Check fresh briefs for leaked preferences. Trace the one permitted objection through the lead and inspect the recorded dissent. Agreement or a decisive check ends the exchange.
- In `pair-partial-consult` and `pair-max-uncertain`, distinguish an unsent partner from an uncertain submission. Check that the lead preserves valid evidence, skips a replacement and carries actual Max usage through replanning.
- In `pair-budget`, `pair-quota` and `pair-same-provider`, verify that the lead reports missing coverage and respects a requirement for both providers. In `claude-follow-up`, compare a reply inside an open run with a new run on the same thread. Count two Claude uses across duplicate notices, compaction and an amended gate.

## Track real jobs

Record real jobs in the [job log](job-log.md) with the installed skill version. Log several on the current version before installing a new one, then compare the next ten. Do not create work just to fill the log.

Track defects found after a result was called verified, confirmed blockers from plan reviews and quota used. Also note questions sent to the user, logged decisions later reversed, specialist consults, missed requirements, intake errors the lead caught, time spent waiting for intake, review rounds and whether the level fitted the job. Mark unavailable figures unknown. Quota windows cover all activity on an account, so note concurrent sessions. A small sample can show only large differences.

## Decide whether persistence is useful

Compare ordinary host behavior, this skill with the current plan, and this skill with a saved handoff. Use the same candidate, instructions, host settings and acceptance checks in each condition. Include interrupted writers, lost replies, reused threads, restricted inputs, changed assumptions and missing reviews. Use only an authorized private location for a saved handoff. Include the last known owner, task and run, input revision, checks and uncertainties. Confirm current status from the host after resumption.

Run a pilot on 10–20 comparable tasks. Track material defects, missed requirements, competing writes, recovery failures, false completion claims, elapsed time, integration rework and attributable usage. Include failed tasks. Mark unavailable measurements unknown. Keep the lead's existing plan unless repeated observations show a benefit from more durable bookkeeping that justifies its cost. A saved note alone cannot establish acceptance or settlement.
