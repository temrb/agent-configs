# Orchestration job log

Real jobs run with an installed copy of the skill. Follow [Track real jobs](evaluation.md#track-real-jobs). Keep private project names, prompts and identifiers out of this file.

The baseline version is 0.7.2. Editing this repository does not change installed copies, so jobs count toward the baseline until the skill is reinstalled.

## Baseline, version 0.7.2

| Date | Job | Lead | Workers | Elapsed | Findings | Defects after “verified” | Quota used |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-30 | Review and consultation on whether this skill should use formal methods. No edits | Codex `gpt-6.3-astra` high | One reviewer on `gpt-6.3-astra` high, one specialist on `claude-opus-5-6` high | 1 min 52 s | No blockers. Two medium coverage gaps, one reproduced by the lead | Not applicable. Nothing was delivered | Unknown. Codex weekly use read 44% beforehand, with no reading afterwards |

Both workers reached the same recommendation separately. The job had no plan review or delivered change, so it says nothing about blockers caught in planning or defects after delivery. Jobs that deliver a change are still needed for this baseline.

## Version 0.8.0

No jobs recorded.

## Version 0.9.0

For each job, also note whether the lead ran both `jobcheck.py` commands and whether they caught anything.

No jobs recorded.

## Version 0.16.0

The first three jobs concern one application. The consultation and implementation followed up on the same 15 audit findings. Count those findings once.

| Date | Job | Lead | Workers | Elapsed | Findings | Defects after “verified” | Quota used |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2027-01-01 | Read-only application audit with pending changes | Codex `gpt-6.3-astra` medium | Intake on `gpt-6-luna` high, two reviewers on `gpt-6.3-astra` high | 7 min 18 s | 15 open findings, including two high-priority issues | Not applicable. No code change delivered | Unknown |
| 2027-01-01 | Two-model consultation on the audit | Codex `gpt-6.3-astra`, effort unknown | Intake on `gpt-6-luna`, reviewers on `gpt-6.3-astra` and `claude-opus-5-6`, all high | 7 min 1 s | Both reviewers supported all 15 observations. The lead reproduced three more scenarios | Not applicable. No code change delivered | Unknown |
| 2027-01-01 | Full implementation of the reviewed fixes | Codex `gpt-6.3-astra`, effort unknown | Intake on `gpt-6-luna` high, two writers and three reviewers on `gpt-6.3-astra`, one specialist on `claude-opus-5-6` high | 38 min 50 s | All 15 addressed locally. Review caught two additional cases | Unknown. No follow-up yet | Unknown |
| 2027-01-01 | Review of a proposal to let both consultants reply to objections | Codex `gpt-6.3-astra`, high corrected to `xhigh` before intake | Intake on `gpt-6-luna` high, one reviewer on `gpt-6.3-astra` high | 4 min 36 s | Four findings on the proposal (one high, two medium, one low) | Not applicable. No change delivered | Unknown. Codex weekly usage read 47% before each worker started. No final reading |

### Audit

In one round, two reviewers independently examined the committed code. The lead checked their findings against pending changes. Five additional browser probes reproduced failures that the passing tests missed. The full browser suite was not rerun.

The lead ran `jobcheck.py snapshot` before delegation and `compare` twice afterwards. Both comparisons found the checkout unchanged. Ignored files were excluded.

This review needed no job level or plan review. The lead ran at medium effort instead of the prescribed `xhigh`. The job used two reviewers without a request for a pair. Both used the same model and provider, so the review did not meet the pairing rules.

Intake took about 24 seconds. The lead consulted no specialists.

### Consultation

In one requested round, two reviewers independently checked identical copies of the application with the pending changes. The five probes failed again and two existing controls passed. Of the two issues initially rated high priority, one received a lower rating because reloading recovered the saved data. The other would block retiring a feature until a cleanup process was in place.

Intake took about 23 seconds. This read-only job needed no level or plan review. The lead reused the audit's `jobcheck.py` snapshot. All four comparisons found the checkout unchanged.

### Implementation

Coordinating two writers and a database migration justified the Full level. Intake took about 33 seconds. After a host restart, the lead confirmed that intake had finished and the checkout still matched the baseline. Work resumed without repeating intake. Elapsed time includes the interruption.

One round of plan review added acceptance checks and found no blockers. The two writers ran at high and medium effort. All three reviewers ran at high effort. A compatibility check rejected the planned index. The lead confirmed the rollback and chose a narrower index.

The first candidate passed its browser suite. One reviewer found that a failed refresh could bring back a deleted row on the first page. A second reviewer found the same problem on a later page after the first fix. A specialist advised on the remaining blocker. The lead reproduced both failures and fixed them. Ten focused tests passed. Both findings preceded verification.

The lead ran both `jobcheck.py` commands. Baseline comparisons found changes only in allowed paths. Two comparisons against the final snapshot found no further changes.

All 159 browser tests passed on the final local changes. Unit, database, build, release and recovery checks also passed. Hosted CI and live provider behavior remained unverified.

### Across the three application jobs

The lead asked no user questions. No intake corrections or missed requirements were recorded. Concurrent account activity and quota attributable to each job are unknown.

### Review of the consultation policy

The lead and reviewer recommended keeping reviews independent and retaining the [current consultation policy](../references/domains/paired-opinions.md#architecture-consultations). It allows only the senior to reply after the lead tests a disputed claim.

The proposal left the effort for a second Claude run unspecified. An exceptional architecture consultation already uses the only Max run. A reply at High could use the last Claude run and prevent a later review requiring both providers.

The reviewer also flagged an overly broad trigger for replies, unclear handling of failed replies and unsupported numerical ratings. The lead suggested testing follow-ups only when an unanswered objection could change the decision. No specialist consultation or rebuttal took place, so this job provides no comparison of the policies.

Elapsed time includes the lead correction and ends at the first verdict. Intake took about 23 seconds. The job had one independent review round. As a read-only review, it needed no level or plan review. The lead asked no questions. Two later questions from the user clarified the verdict without reversing it. No intake corrections or missed requirements were recorded. Concurrent account activity is unknown.

`jobcheck.py snapshot` refused to overwrite an existing temporary file. The lead retried with a new path before delegation. All three `compare` runs found the checkout unchanged, excluding ignored files. The reviewer also checked a separate checkout. Repository checks passed.
