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
