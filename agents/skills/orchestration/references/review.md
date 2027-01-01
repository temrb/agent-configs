# Independent review

Read this guide before requesting a review or acting on one.

## Brief the reviewer

Choose a reviewer who did not produce the item. Use a fresh context and the reviewer tier from the selected domain. Supply the user's exact request and amendments within sharing limits, the exact candidate, acceptance criteria and recorded decisions. Ask whether the plan or result drops or adds a requirement. Leave out the author's conversation and reasoning. Ask for independent failure cases, severity, location, impact, supporting evidence and coverage gaps.

Reviewers do not edit. If a reviewer has no shell, supply the full diff and run the tests it asks for. If it could edit, state the limit, snapshot the candidate first and confirm afterwards that it is unchanged. Treat a refused or partial review, or one the provider answered with a model you did not select, as missing coverage that uses no round. A [policy block](coordination.md#track-work) never triggers fallback. Otherwise ask the tier's listed fallback once where permitted. Its complete review counts.

## Act on findings

Validate material findings with a reproducer or decisive evidence. Record how each blocker was fixed or why it was dismissed. An unmet requirement or credible regression that makes delivery unsafe blocks verification. Note weaknesses that are cheap to fix later without blocking. Discard style and speculation without a failure case. A finished job alone provides no verdict.

When related findings recur, revisit the shared assumption, design or verification method. Inspect comparable cases and, where authorized, add focused regression coverage before requesting another review.

After consequential fixes, obtain targeted re-review from a fresh reviewer. Supply the updated candidate, prior findings, objections and original brief within current sharing limits. Mark superseded instructions as history and state which requirements, permitted inputs and acceptance checks now govern. A requested clarification from the same reviewer adds context without providing fresh coverage.

## Limit the rounds

A gate is one required review stage of one candidate, such as the plan or the integrated change. Allow two rounds per gate. The first reviews everything. The second checks only the fixes and what they touch. If a blocker remains, a specialist decides once and a test confirms the decision where one can exist. Applying the decision to a plan closes its gate. For any other candidate, the gate closes only if passing checks cover everything changed since the second round. Otherwise, or if the blocker still stands, hold the affected work and report it as unverified.

A new gate starts only when requirements or other inputs change, or when the plan is amended after a [contradiction](full-job.md#handle-contradictions). Fixing a review finding never starts one, even where another rule says to repeat reviews. The first round for an amended plan covers the amendment and what it touches.

Stop once required coverage is current and material findings are resolved, or at the round limit, unless the user requests more.
