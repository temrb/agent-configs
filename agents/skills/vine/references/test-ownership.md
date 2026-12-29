# Owning coverage and retained guarantees

Locate the existing unit, integration, application or artifact suite that
observes the behavior. A probe using production helpers still leaves application
routing, cookies and serialization untested.

Review the complete base-to-proposal diff, including staged, unstaged, renamed,
deleted and nonignored untracked files. Check test expectations, fixtures, skips,
mocks, discovery/dispatch, dependencies, runner configuration and CI. Removing a
scenario's registration can weaken protection while leaving its assertions.

Distinguish expected failures such as `test.fails` from skipped tests. Check
focused selection and inverted expectations even when the suite passes.

For quarantine, record the retained protection, repair plan, owner and expiry.
For retirement, identify the old guarantee, requirement authority, replacement
or intentional gap and the reason. Obtain independent maintainer review bound
to the actual patch for quarantine, retirement or reductions in protected
policy. An agent can request that review and cannot grant it.

## Optional Foundation review

With the [helper policy](verification-evidence.md), use the diff auditor to
inventory changes. Its syntax checks cannot prove that coverage was preserved.
The auditor compares the merge base, index and working files. Resolve divergent
staged edits before claiming completion. Keep requests outside the proposal,
for example in the ignored `.cloudflare/vine-local/` directory.

To check an exception request, pass `--exception REQUEST.json` to the diff auditor.
The strict request fields are `invariant`, `reason`, `replacementEvidence`,
`scope`, `owner`, `expiry` (future timestamp or `permanent`),
`retirementRationale`, `patchDigest` and `approvalReference`. Every field is a
nonempty string. A request for a different patch or expired scope is rejected.
The maintainer must independently authenticate `approvalReference`. A request
never waives an obligation.
