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

| Date | Job | Lead | Workers | Elapsed | Findings | Defects after “verified” | Quota used |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2027-01-01 | Read-only application audit with pending changes | Codex `gpt-6.3-astra` medium | Intake on `gpt-6-luna` high, two reviewers on `gpt-6.3-astra` high | 7 min 18 s | 15 open findings, including two high-priority issues | Not applicable. No code change delivered | Unknown |

In one round, two reviewers independently examined the committed code. The lead checked their findings against pending changes. Five additional browser probes reproduced failures that the passing tests missed. The full browser suite was not rerun.

The lead ran `jobcheck.py snapshot` before delegation and `compare` twice afterwards. Both comparisons found the checkout unchanged. Ignored files were excluded.

This review needed no job level or plan review. The lead ran at medium effort instead of the prescribed `xhigh`. The job used two reviewers without a request for a pair. Both used the same model and provider, so the review did not meet the pairing rules.

Intake took about 24 seconds from request to completion. The lead asked no user questions and consulted no specialists. No intake corrections, reversed decisions or missed requirements were recorded. Concurrent account activity is unknown.
