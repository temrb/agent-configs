# Independent review

Read this guide before requesting a review or acting on one.

## Brief the reviewer

Use the domain's reviewer tier and a fresh context. Exclude authors and anyone who shaped the design. Supply the user's exact request and amendments within sharing limits, the exact candidate, acceptance criteria and recorded decisions. Ask whether the plan or result drops or adds a requirement. Omit current peer verdicts and the author's conversation and reasoning. Ask for failure cases, severity, location, impact, evidence, assumptions across boundaries and coverage gaps.

Reviewers do not edit. Without shell access, give them the full diff and run requested tests. If they could edit, state the limit, snapshot first and confirm the candidate stayed unchanged.

Check the actual provider, model and effort against the approved route. A mismatch, refusal or partial review earns no coverage or round. If the primary review failed, use its listed fallback once if permitted and only after [reconciliation](coordination.md#reconcile-interruptions) confirms settlement and an ordinary failure. Its complete review counts.

## Act on findings

Reviewers never confer. Validate each material finding with a reproducer or decisive evidence. Record each fix or reason for dismissal. Block verification if an unmet requirement or credible regression makes delivery unsafe. Note minor weaknesses. Ignore style or speculation without a failure case. Completion alone proves nothing.

For recurring findings, revisit shared assumptions, design and checks. Inspect similar cases and add authorized regression tests before re-review.

After consequential fixes, obtain targeted re-review from a fresh reviewer. Share the updated candidate, original brief, findings and objections within current limits. Separate history from current requirements, allowed inputs and acceptance checks. Clarification by the same reviewer adds no fresh coverage.

## Limit the rounds

A gate covers one review stage of one candidate. Allow two rounds per gate. The first reviews everything. The second checks only the fixes and what they touch. If a blocker remains, a specialist decides once and a test confirms the decision where one can exist. Applying the decision to a plan closes its gate. For any other candidate, the gate closes only if passing checks cover everything changed since the second round. Otherwise, or if the blocker still stands, hold the affected work and report it as unverified.

A new gate starts only when requirements or other inputs change, or when the plan is amended after a [contradiction](full-job.md#handle-contradictions). Fixing a review finding never starts one, even where another rule says to repeat reviews. The first round for an amended plan covers the amendment and what it touches.

Stop at the limit or once coverage is current and material findings resolved, unless the user requests more.
