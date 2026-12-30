# Triage unexpected failures

Establish who defines the requirement, expected and observed behavior, impact
and owning boundary. Distinguish baseline failures from regressions introduced
by this change. Collection errors, compilation failures, missing bindings and
unrelated failures leave behavioral reproduction unconfirmed.

If reproduction is unsafe or blocked, record the attempts, missing prerequisites
and any alternative evidence. Use the [oracle guide](test-oracles.md) when a
post-fix replay could resolve the uncertainty.

For flakes, retain protection while identifying the invariant and the source of
instability. Use the [coverage review rules](test-ownership.md) before
quarantining a check or changing the guarantee.

For valuable unrelated discoveries, save the location, expected and observed
behavior, consequence, evidence and reproduction status in the project's
deferral record or local task notes. Continue the original task. Avoid filing
external issues or adding incidental tests without authorization.
