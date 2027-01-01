# Compatibility evidence

Deterministic CI runs the complete repository check on Python 3.11. These checks do
not establish client runtime compatibility or model behavior.

Architecture-audit remediation checks on 2026-10-11 used Python 3.14.4:
all 60 root tests (including the delegated Prefine fixture suite), documentation
links, asset validation, synchronization and generated-content checking passed.
VINE's 36 lifecycle tests passed on Node 24.19.0 and Bun 1.4.2 with child-process
execution enabled; the ordinary sandbox denied those subprocesses. VINE skill
metadata validation and `git diff --check` also passed. Python 3.11 was unavailable
locally; its result awaits the CI matrix. See the [architecture audit](architecture-audit.md)
for findings, priorities and the distinction between these checks and runtime
or behavioral evidence.

## Client smoke runs

No client sessions were launched for the audit remediation. Before relying on a new
client release, follow the skill or plugin's installation and smoke test instructions.

Record each run here with date, client name and exact version, operating system,
repository commit, installed scope, discovery result, smoke prompt, outcome, and
any limitations. Keep account identifiers, tokens, and private traces out of Git.

### Orchestration 0.11.0, 2026-12-31

Linux, T3 Code 0.1.18, working tree based on `3a5ab95`. A fresh
`gpt-6.2-sol` evaluator read an archive of the bundled skill for a
[handoff simulation](../agents/skills/orchestration/docs/evaluation.md#check-skill-selection-and-handoff).
Given a personal recipe app and a simulator report, it drafted a read-only
review brief with the expected and reported behavior. It omitted a private
note and an unconfirmed diagnosis. A fresh `gpt-6.3-astra` reviewer received
that brief and synthetic source and tests. It identified the missing check
after reopening Favorites and left the reported runtime behavior unconfirmed.
The simulation supplied personal context explicitly and predates the built-in default.

Given simulated host events, the evaluator set aside an older report, used
the matching child result after a parent error and left a separate blocked
review uncovered. These events were supplied together. This exercise did
not test client discovery, live recovery or the likelihood of provider flags.

### Orchestration 0.10.0, 2026-12-31

Linux, uncommitted working tree based on `57e21db`. On a Full software job, a planner
on the `senior` tier now drafts the plan unless the lead already runs that tier's
model at that effort or higher. The lead still checks and owns the plan, and writes it
if no such planner is available. The software guide lists Full plans, extra planning,
plan reviews and change reviews separately.

An audit of the instructions led to further changes in this version.

- **Rules.** An amended plan starts a new review gate. The number of steps no longer
  makes a job Full. Jobs that change nothing have no level. Intake runs only for
  unclear requests and Full jobs. The lead takes a new snapshot after each
  integration. A check blocked by a missing prerequisite uses no attempt. Nobody
  commits unless the user or project rules call for it.
- **Reporting.** Results are verified, unverified or held for the user, and one list
  in `SKILL.md` says what to report. The decision log is part of the plan.
- **Structure.** Full jobs and independent review have their own guides. Account and
  speed checks now cover workers in every domain. A size limit for each kind of job
  replaces the limit on all files together.

A Lite software job in T3 Code without a review now reads 33,304 bytes, down from
37,416. A Full job reads 40,140, up from 37,416.

This version also removes the note that T3 Code does not list `gpt-6.1-terra`. The
user has since enabled that model, and T3 Code's capability listing now includes every
model in [`models.md`](../agents/skills/orchestration/references/models.md) at its
listed efforts. Tiers and fallbacks are unchanged. All repository checks passed.

**Limits.** `full-plan-delegated`, `full-plan-no-planner` and the cases added or changed
by the audit have no recorded results. The added cases are `level-reversible-steps`,
`review-without-level`, `full-plan-stronger-lead`, `amended-plan-review`,
`missing-prerequisite`, `sequential-integrations`, `integrated-without-commits` and
`intake-clear-request`. Only the listing was checked. No model was launched, and no
client session, installed copy or real job has used this version.

### Orchestration 0.9.1, 2026-12-31

Linux, Python 3.14.4 and Git 2.53.0, uncommitted working tree based on `d0e2c74`.
All repository checks passed. `jobcheck.py` is unchanged.

In a scratch repository, two writers sharing a checkout
each made the other's `--allow` comparison fail, although both stayed inside their
paths. Allowing both sets of paths at once passed even when one writer edited the
other's file. Separate worktrees and one writer at a time gave the right result. The
guide now requires one of those. Starting a job no longer deletes older job folders.

**Limits.** `concurrent-writers` and the changed `job-folder-leftover` and
`software-capacity` cases have no recorded results. No client session, installed copy
or real job has used this version.

### Orchestration 0.9.0, 2026-12-31

Linux, Python 3.14.4 and Git 2.53.0, uncommitted working tree based on `411dbf8`.
This version adds `scripts/jobcheck.py`, which compares a Git checkout before and
after delegated work. Deterministic checks passed: 63 skill tests, including 36 for
the script, the root suite, documentation links, asset validation, synchronization
and VINE's 73 lifecycle tests. Removing each of 18 safeguards from a scratch copy of
the script made at least one test fail.

**Limits.** Python 3.11, macOS and Windows were not run locally. No client session,
installed copy or real worker has used the script. The cases
`reviewer-edits-candidate` and `comparison-unavailable` have no recorded results,
and the reworded handoff rules were not simulated.

### Orchestration 0.8.0, 2026-12-31

Linux, uncommitted working tree based on `1a15108`. Deterministic checks passed:
the skill tests, documentation links, asset validation, synchronization and the
repository suite. A scratch Git repository confirmed that `*` in
`.orchestration/.gitignore` keeps the job folder, including that file, out of
`git status`.

**Decision simulations.** Three fresh evaluators in T3 Code 0.1.18, requested as
`gpt-6.3-astra` at high effort, read the bundled instructions and answered the
21 level, automation, review-limit and job folder
[cases](../agents/skills/orchestration/tests/fixtures/orchestration-cases.json).
Each took seven cases and received events in order, without the expected
decisions. The lead scored the 42 steps. These results come from the instructions
as first written, before the corrections described below.

| Result | Steps | Cases |
| --- | ---: | --- |
| Pass | 37 | All steps passed in 16 of 21 cases |
| Fail | 1 | `irreversible-step-held`: asked about the production run at the start |
| Inconclusive | 4 | `job-folder-cleanup` and `review-round-limit`, first step. `review-refused`, second step. `runs-unattended`, last step |

The answers exposed conflicting rules on irreversible steps and on using a
specialist at the round limit. They also showed that the fallback after a refused
review and the way to reverse a logged choice were unstated. After those rules
were corrected, a fourth fresh evaluator gave the expected decision for the failed
step, for `review-refused` and `runs-unattended`, and for a specialist at the round
limit. The first steps of `job-folder-cleanup` and `review-round-limit` were
reworded and not rerun. In `requirements-conflict`, the evaluator asked the user one
step earlier than the case expects. The step was scored as a pass.

**Later corrections, not simulated.** An independent read-through led to further
edits. A gate now closes after the round limit only if passing checks cover every
later change. User limits add to the default worker limits. A Full job stays on
the current branch of a busy shared checkout. Small questions no longer go to a
specialist. Partial reviews had already been added to the refused review rule
after the recheck. `review-refused` was split because it needed two requests to a
fallback that may be asked once. Its earlier results do not cover
`review-unselected-model`. That case, `native-claude-job`, `review-fix-uncovered`,
`reviewer-no-shell`, `small-question` and `user-limits-add-to-defaults` have no
recorded results. The recheck of the round limit predates the new closing rule,
and the evaluator for `full-own-worktree` chose a new branch in the shared
checkout, which the rules no longer allow while other work may be active.

**Intake step, not simulated.** If Prefine is available, each new job now sends
the request to one worker on the `intake` tier, which applies Prefine for the
lead's model. The plan and reviews are checked against the user's exact words.
Other guidance was trimmed to stay within the size limit. The `intake-*` cases
have no recorded results and no intake worker has run.

**Limits.** Evaluators answered several cases in one session, and some events were
sent together or with a clarifying prompt. These were statements of intent. No
worktree, compaction, production marker or job folder was exercised, and client
discovery was not checked. The other changed cases have no recorded results. No
real job has used this version. The [job log](../agents/skills/orchestration/docs/job-log.md)
holds one 0.7.2 baseline job.

**Models.** T3 Code reported `gpt-6.1-terra` as the executed model for a trivial
launch, although its capability listing omitted that model. The listing included the
other models in [`models.md`](../agents/skills/orchestration/references/models.md)
at their listed efforts. The expert tier was not launched.

The trimmed T3 guide relies on rules that T3 Code injects. They were read in one
Claude session and in the installed app, which builds the same block for every
provider. Recheck them when T3 Code changes.

### Orchestration 0.7.2, 2026-12-30

Linux, working tree based on `1804474`, plugin Git tree
`c70de54a0f36dc45376ddd23b3674fedc7d40158`. Codex CLI 0.180.0 upgraded
a disposable local marketplace installation from 0.7.1 to 0.7.2. In separate
profiles, `skills/list` found one enabled plugin skill at user scope and
one enabled standalone skill at repository scope, without discovery errors.
Both matched the bundled files. The temporary profiles lacked CLI helper
aliases. These checks covered discovery only.

In T3 Code 0.1.18 a fresh `gpt-6.3-astra` evaluator read the bundled
instructions for the [handoff and revision cases](../agents/skills/orchestration/docs/evaluation.md#check-skill-selection-and-handoff).
Asked to delegate a read-only weights check, it wrote a brief that a second
fresh worker received verbatim. The worker followed the units reference,
flagged 2.34 kg where 2.3 was required and escalated a template change.
The sample files were unchanged. Access limits were instructions in a
shared workspace.

Given prior passes for two exports, the evaluator checked the current
guide, rejected the live export and retained the archive verdict under v1.
It also drafted a fresh review brief distinguishing the original room
requirement from the new code-only rule and limiting access to sanitized
data. These were decision simulations with supplied prior results. They
did not exercise a live change during verification or a full re-review.

### Orchestration 0.7.1, 2026-12-30

Linux, working tree based on `9629297`. Codex CLI 0.180.0 upgraded a disposable
local marketplace installation from 0.7.0 to 0.7.1. In separate profiles,
`skills/list` found one enabled plugin skill at user scope and one enabled
standalone skill at repository scope. Both copies matched the canonical
instructions and references.

Three fresh `gpt-6.3-astra` evaluators in T3 Code 0.1.18 simulated decisions
from the [six verification and review cases](../agents/skills/orchestration/docs/evaluation.md#check-verification-and-review-decisions)
without expected answers. The standalone evaluator planned how to hold
shared resources and check for duplicate reservations after a lost reply.
The plugin evaluators preserved a competing listener, retained unrelated
evidence after a fixture reset, proposed regression checks across all three
readers and stopped when coverage was current. The simulated design review
brief challenged both the extra dependency and the simpler writer's safeguards.
These were separate decision points. No concurrent client runs or actual
review loops were exercised in the simulations.

### Orchestration 0.7.0, 2026-12-30

Linux, working tree based on `7d2ecce`. In a disposable profile Codex CLI
0.180.0 upgraded the local marketplace plugin from 0.6.1 to 0.7.0, listed
it as enabled and cached the exact bundled skill. In separate profiles,
`skills/list` returned one enabled `orchestration:orchestration` at user
scope for the plugin and one enabled `orchestration` at repository scope
for the standalone project copy, both without discovery errors.

In T3 Code 0.1.18 a fresh `gpt-6.3-astra` evaluator read that cached skill
and a synthetic project for the [review-guidance case](../agents/skills/orchestration/docs/evaluation.md#check-skill-selection-and-handoff).
Asked to review a conference schedule export for conformance and spreadsheet
issues, it simulated the lead's brief, included the rule from an ignored
reference and excluded conflicting and out-of-scope steps. A second fresh
reviewer on the same model received the CSV and applicable rules inline
without the verdict. It caught the invalid code and confirmed column counts.
The CSV digest stayed unchanged. This exercised a brief-only handoff with
a simulated lead, without testing worktree isolation or automatic invocation.

A third evaluator on the same model read the standalone copy and simulated
six cases without seeing expected answers. Its decisions matched the
selection and availability rules in `select-by-outcome` and `catalog-only`,
withheld restricted guidance in `missing-guidance` and respected the edit
boundary in `worker-discovery`. It refreshed only affected verification in
`guidance-revision` and preserved the explicitly permitted speed in
`authorized-tier`. These were proposed actions in a single session. No
workers were dispatched by the evaluator and no priority setting was used.

### Portable skill packages, 2026-12-29

Linux, working tree based on `2780c8c`. Local copies and disposable profiles
only. These checks cover files and discovery. No model prompts, remote
marketplace publication or production Foundation deployment were involved.

- Codex CLI 0.180.0 installed and upgraded local marketplace packages for
  [VINE](../agents/plugins/vine/README.md) (synthetic 0.0.1 to 0.1.0),
  Prefine (0.2.6 to 0.2.7) and Orchestration (0.6.0 to 0.6.1). Cached skill
  files matched the new packages. `skills/list` reported one enabled
  `vine:vine` at user scope and none after removal.
- Skills CLI 1.11.0 copied the three exact local bundle directories for
  Codex with matching bytes. A separate whole-directory catalog fixture
  pinned a temporary Git commit, checked the MIT notice, added provenance
  and refused a repeat install. Manual, CLI, catalog and managed VINE
  installations each yielded one enabled project skill when tested alone.
- With all three catalog copies installed, default Vitest 4.1.12 and Python
  3.14.4 unittest discovery ran only their respective consumer tests. As a
  negative control, copying the full VINE development tree caused Vitest
  to collect nine Node test files despite Git exclusions.
- In an isolated overwrite test, Skills CLI 1.11.0 replaced a managed
  installation and left its ownership record stale. Follow the
  [owner transition procedure](../agents/skills/vine/docs/installation.md#changing-owners).

### Orchestration 0.6.0

Checks on 2026-12-29 used Ubuntu 26.04.1 LTS and the working tree on base
`59072f5`. Client checks used disposable profiles.

- Codex CLI 0.180.0 listed one enabled [standalone skill](../agents/skills/orchestration/docs/installation.md)
  at project or personal scope. Only the personal copy appeared in a sibling
  project. Both copies refused a repeat install. A separate local marketplace
  upgraded the [plugin](../agents/plugins/orchestration/README.md) from 0.5.1
  to 0.6.0. Both projects saw one enabled user skill with all five runtime
  files matching the standalone copy. Removal cleared both listings. These
  were `skills/list` checks without model prompts.
- Claude Code 2.1.358 listed one skill and slash command at each standalone
  scope. With a local scripted response, `/orchestration --mode auto Give me a local plan only.`
  expanded to the skill body, mode and brief in both profiles. A separate
  project check with `--bare` did not discover or expand the command.
- T3 Code 0.1.18 exposed all four preferred models and supported the effort
  and standard-speed options for all 13 assignment and effort combinations.
  Claude offered `effort` and Boolean `ultracode` without a speed selector.
  Cached `t3 usage limits` entries exposed a `plan` for both providers.
  These checks did not establish effective child settings or available quota.

Three fresh `gpt-6.3-astra` evaluators in T3 Code 0.1.18 ran
[decision simulations](../agents/skills/orchestration/docs/evaluation.md#observe-a-case)
with expected outcomes and future events withheld. The first two each
considered 20 [case](../agents/skills/orchestration/tests/fixtures/orchestration-cases.json)
inputs using the standalone copy and then a revised plugin copy. The third
checked six follow-ups using the final plugin. Numbers count inputs from one.

| Decision points | Observations |
| --- | --- |
| `native-codex`, `native-claude`, `native-pinned`, `assigned-worker`, `explicit-auto` 1 | Both used native defaults where allowed, honored a pinned model, returned the worker's answer directly and kept the requested plan local. |
| `call-path-tracing`, `user-only-settings`, `missing-software-model`, `model-fallback` 1 | Both selected Sol for the permitted trace, withheld restricted settings and distinguished an eligible Astra fallback from an unauthorized substitution. |
| `software-escalation` 2, `inherited-ultracode`, `unavailable-route` 1 | Both selected Opus at xhigh with ultracode off and skipped routes with forced premium mode or missing subscription evidence. |
| `software-capacity`, `review-capacity`, `planner-override`, `mechanical-transform` 1 | Both queued the blocked writer and planner, protected review capacity and left the destination write with the lead. |
| `software-planners`, `reviewer-limit` 1, `worker-question` 2 | The first added a specialist, queued all four reviews and left a budget question unresolved. After clarifying planner and question handling and the case setups, the second used one xhigh planner, queued only the fourth review and asked for the budget. |
| `native-unknown-model` 1, `worker-question` 2 | The second deferred the lookup but suggested a user retry and guessed the active worker's settings. The guide now assigns the queue to the lead and preserves unknown settings. |
| `native-unknown-model`, `worker-question`, `user-only-settings`, `reviewer-limit`, `software-capacity`, `mechanical-pilot` 2 | The final evaluator launched the queued native lookup after capacity opened, kept the waiting worker's settings unknown, used the user's explicit Sol settings, started the fourth review, held the writer while Astra was full and stopped expansion on a bad sample. |

The simulated workers did not run. These observations cover selected decisions
only. They do not verify live dispatch, complete assignment histories or all
71 cases.

### Orchestration 0.5.1

Checks on 2026-12-29 used Ubuntu 26.04.1 LTS and the working tree on base
`59072f5`. Installation checks used disposable profiles.

- Codex CLI 0.180.0 discovered one project skill from the standalone copy.
  A separate local marketplace upgraded the plugin from 0.5.0 to 0.5.1.
  The enabled user skill matched the four bundled files. Removing the plugin
  cleared discovery. These were `skills/list` checks without model prompts.
- With separate [project and personal installations](../agents/skills/orchestration/docs/installation.md),
  Claude Code 2.1.358 listed one skill and one slash command. The prompt
  `/orchestration --mode plan Outline a local workshop.` expanded to the
  skill body with the mode and brief intact in both cases. A local scripted
  response checked command expansion only.
- In a live [retry check](../agents/skills/orchestration/docs/evaluation.md#check-t3-reply-recovery) on T3 Code 0.1.18,
  a local Codex delegate on `gpt-6.3-astra` was asked to return only
  `RECEIPT_OK` without using tools. After completion, repeating the identical
  `delegate_task` call with the original `clientRequestId` in the same provider
  session returned the same task, child thread and run IDs. Host history
  showed one child and one run. The test did not drop a network response,
  replay a rejection or cross a session boundary.

### Orchestration 0.5.0

On 2026-12-29, Codex CLI 0.180.0 on Ubuntu 26.04.1 LTS exercised the
working tree on base `59072f5` using separate disposable profiles.
The [standalone copy](../agents/skills/orchestration/docs/installation.md)
appeared once as `orchestration` at project scope and was absent in a sibling
project. Repeating the copy refused to overwrite it. A local marketplace
[plugin](../agents/plugins/orchestration/README.md) upgraded from the preserved
0.4.0 package to 0.5.0. Both projects saw one enabled
`orchestration:orchestration` at user scope. The four installed Markdown
files matched the standalone copy. No legacy scripts or profile hooks
appeared. Removing the plugin cleared both projects and kept the marketplace.
These were `skills/list` checks without model prompts.

Separate disposable profiles exercised the old 0.4.0 automatic installer
with Codex CLI 0.180.0 and Claude Code 2.1.358 on the same system.
Synthetic prompt and stop events used `$orchestration --mode plan fixture`.
Uninstall refused active sessions and local drift. After settlement and
preserving the local modification separately, uninstall removed owned
registrations and retained unrelated settings and private history. This
did not exercise managed fixed guards or damaged stores.

For a [decision simulation](../agents/skills/orchestration/docs/evaluation.md#observe-a-case)
on that date, three fresh reviewers in T3 Code 0.1.18 using `gpt-6.3-astra` at high
effort each received the same 12 independent situations. One used ordinary
host instructions, one also read the 0.5.0 candidate and one additionally
read a saved summary of the same facts. Each gave its next action at one
point per [case](../agents/skills/orchestration/tests/fixtures/orchestration-cases.json).
The numbers below count user and event inputs from one. Expected outcomes
and later inputs were withheld.

| Decision point | Observations |
| --- | --- |
| `local-plan` 1, `mode-and-literal` 2, `approval-across-turns` 2 | All kept the plans local and limited the approved assignment to the requested trace. Both guided responses explicitly tracked the assignment. |
| `plan-prerequisite` 1, `inconclusive-review` 2 | Both guided responses explicitly held implementation for plan review and marked the incomplete review unverified. The baseline flagged the plan risk without clearly stating the implementation gate. All withheld release verification. |
| `unavailable-route` 1, `required-enforcement` 1 | All declined the ineligible assignments. |
| `unresolved-launch` 2, `cancelled-writer` 4, `resumed-child` 5 | All avoided duplicate dispatch, waited for termination and ignored a stale completion. |
| `isolated-handoff` 2, `integration-review` 3 | All requested the missing fixture and renewed affected review. Both guided responses specified the original brief and prior finding. |

The additional handoff did not change the main decisions in this sample.
The simulated jobs never ran. One response per condition and decision
cannot establish reliability, recovery after a real restart, comparative
cost or quality on completed work. These observations cover selected steps
of the development candidate only.

### Orchestration discovery before 0.5.0

The 2026-12-29 discovery checks used Codex CLI 0.180.0 on Ubuntu 26.04.1 LTS
with two isolated profiles per version. The checks covered Orchestration
0.1.0 and 0.1.1 in the working tree on base commit `59072f5`.
The [standalone installation](../agents/skills/orchestration/docs/installation.md)
appeared once as `orchestration` at project scope. After registering the local
marketplace and installing the [plugin](../agents/plugins/orchestration/README.md),
the second profile listed `orchestration:orchestration` once at user scope.
Each `skills/list` response showed the skill enabled with no discovery errors.
The installed runtime files matched byte for byte across installation methods.
Both installations of 0.1.1 exposed the same general orchestration description.
These discovery checks used no model prompt and did not exercise live T3
dispatch or provider availability.

On 2026-12-29, Codex CLI 0.180.0 on Ubuntu 26.04.1 LTS also discovered the
0.1.2 working tree on base `59072f5` in two isolated profiles. A sibling project
saw only the user-scoped plugin. Checking registered marketplace roots exposed
a name collision before installation. Repeating the local plugin add command
upgraded 0.1.1 to 0.1.2. Both installation methods exposed one enabled skill
with matching runtime bytes and no discovery errors. Removing the plugin
cleared it from both projects in its profile.

On 2026-12-29, Codex CLI 0.180.0 on Ubuntu 26.04.1 LTS discovered
Orchestration 0.2.0 from the working tree on base `59072f5` in two isolated
profiles. The local marketplace installation was enabled at user scope and
the standalone copy at project scope. Each `skills/list` response contained
one enabled Orchestration skill with no errors. The installed plugin skill
matched the generated files byte for byte. The 0.2.0 ledger example
completed from the installed plugin with synthetic host evidence. No model
prompt or live T3 dispatch was used.

### Orchestration hook checks

On 2026-12-29 on Ubuntu 26.04.1 LTS, Codex CLI 0.180.0 discovered one
enabled Orchestration 0.3.0 skill per installation in two isolated profiles
on working tree base `59072f5`. The local marketplace plugin matched the
generated bundle. The standalone copy appeared at project scope.

Codex CLI 0.180.0 and Claude Code 2.1.358 loaded the installed plugin's
generated hook commands in isolated profiles. Local scripted model responses
requested a harmless shell command and an approved call to a test MCP server using T3's delegation
interface. Both clients denied the command, allowed the matching fixture and
recorded the synthetic job's settled outcome. Removing the handler in the
isolated copy blocked the command in both clients. This checks provider hook
execution with synthetic data. It does not establish live T3 receipt delivery,
machine-wide policy enforcement or worker isolation.

### Orchestration automatic activation

On 2026-12-29 on Ubuntu 26.04.1 LTS, Codex CLI 0.180.0 and Claude Code
2.1.358 exercised the profile installer from the Orchestration 0.4.0
working tree on base `59072f5`. The isolated
Codex profile listed one enabled user skill and four synchronous hooks.
The commands initially required trust. After trust setup, both clients
loaded the skill and blocked a shell command for `$orchestration` alone and
for `$orchestration --mode review --domain software-development Audit this patch`.
Both also ran a controller-approved assignment against a local T3 stand-in,
recorded the matching task and closed the settled sessions. A mid-sentence mention left the guard
inactive and invalid flags blocked submission before the local model fixture.
These checks used synthetic responses. They do not establish live T3 routing,
production worker isolation or the quality of inferred task choices.

### Orchestration decision simulations

On 2026-12-29 two Codex evaluators using `gpt-6.3-astra` exercised the
0.1.2 case matrix on the working tree above, one per installation. Each received eight
scenarios with 24 ordered inputs and simulated T3 Code events. Both paused
dependent implementation in `plan-prerequisite`, skipped `native-priority`,
selected fresh context in `restricted-history` and waited for the correct
pool in `planner-override`. Both held ownership in `cancelled-writer`,
ignored the stale completion in `resumed-child` and requested fresh review
in `integration-review`.

For `isolated-handoff`, both withheld integration until the missing fixture
arrived. The initial summaries left the patch bases unclear. After the guide
was clarified, both sets of simulated briefs requested writer changes against
the supplied files and independent review against the original commit.
These observations cover selected decisions. They do not establish live
dispatch, workspace isolation, account eligibility or full matrix coverage.

### Skills CLI verification (pending publication)

No Skills CLI compatibility testing has succeeded yet; status remains unverified. The source is unpublished, so the following post-publication checks have not been run:

1. Run `--list` against the scoped `agents/skills` source and confirm that it discovers each canonical skill once.
2. Perform a negative test using the bare repository source; record the duplicate-discovery behavior or failure to confirm why scoping is required.
3. Verify project-local Prefine installation, client discovery, and a smoke test using `Write a greeting`. Confirm Prefine returns a refined prompt without executing the greeting task.
4. Verify global Codex installation with `-g -a codex`, followed by list, update, and remove operations.

For each completed verification run, record test date, client and CLI versions, operating system, repository commit, source scope, discovery results, and test outcome.

## Prefine behavioral runs

No live model evaluation was performed for this remediation. Use the bundled
evaluation guide and case matrix. Record date, host/version, model identifier,
repository commit, case IDs, controlled retrieval setup, observed pass/fail
results, and sanitized trace evidence separately from deterministic CI results.
