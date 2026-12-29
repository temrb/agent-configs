# Choosing a discriminating check

Derive the expected result from a requirement, established invariant or
independent example. Name the incorrect behavior the test would reject.
An assertion count or snapshot can stay unchanged while that behavior breaks.

For example, a permission helper correctly rejects a second tenant. The route
might still omit the helper. Exercise the real HTTP route with an existing
record. Verify that its owner can read the record and that another tenant
cannot. This positive control catches a route that denies everyone. Reuse an
existing route test if it already exposes the defect. A server startup error
leaves the defect unconfirmed. An output-only failure needs a check on the
actual packaged artifact.

## When the test or fixture changes

Use the same final test and fixture for the defective and fixed states. If
necessary, replay the final reproducer on a disposable defective checkout.
Apply only compatible test and fixture setup. Keep the fix out of the replay.
Incompatible setup is inconclusive. Replay demonstrates discrimination and
cannot establish that the test was originally written first.

Preserve the actual source states, observed assertion, setup, result and
surrounding checks in the project's usual record. If using VINE helpers, see
[case evidence](verification-evidence.md#cases).
