# Compatibility and migration

The [instruction workflow](../SKILL.md) works with project-owned checks.
The [portable package](../../../plugins/vine/README.md) contains only
instructions and the MIT notice. A full Git commit identifies the standalone
copy. The plugin version tracks its package independently of the helper.
Neither installation enables hooks, a hosted service or a merge gate.

Foundation is an optional Linux profile. Its [installation method](installation.md)
determines who verifies and maintains the source. The helper digest includes
runtime scripts and schemas, including the installer. Editorial changes alone
leave that digest unchanged. Verification also checks project inputs, policy,
revision, working directory and execution arguments. In particular, Vitest
records an absolute reporter path. Changing helper locations can invalidate
attempts even with identical bytes. Preserve historical attempts and rerun
affected checks after an incompatible change. Never rewrite captured paths
or digests to reuse a record.

## V2 contracts

| Component | Supported contract |
| --- | --- |
| Helper and project | 2.0.0 with project, attempt and case schema 2 |
| Capture | Adapter version 2, Node 24.19.0 or later, Bun 1.4.2 or later |
| Local installer | Inventory schema 1, checked separately from helper version |
| Native reports | [Runner contracts](../references/foundation.md#native-runner-requirements), including workerd format 1 and sealed manifest format 1 |
| Trust | Advisory local evidence with independent input policy and base for completion |
| CI and client | CI IDs are labels. Project acceptance and model activation require separate evidence. |

The policy's `runtime` values are minimums. A project can raise them but not
go below the versions above. Each attempt records the versions it used, and
evidence from an older runtime than the policy allows is rejected. Upgrading
Node or Bun does not by itself make evidence stale. Raise the minimum when a
result depends on the newer version. Existing policies stay valid.

The dependency-free validator implements only the keywords used here,
including types, enum, const, properties, required, additional properties,
arrays, patterns and minimum lengths. Keep the pre/post manifest definitions
aligned. Unsupported schema versions and unknown fields are rejected. Revisit
these contracts after changes to the execution environment or client.

## Upgrading a project from v1

1. Keep task evidence, the old runtime, its ownership inventory and the
   independently approved policy available for rollback. Update from a
   reviewed source using the [installer](installation.md). Inventory version
   1 remains readable. The installer never rewrites project policy.
2. Start with the existing policy and compare it with the
   [v2 example](../references/project.example.json). Set `schemaVersion` to
   `2` and `helperVersion` to `"2.0.0"`. Remove `scopes.targeted`. Keep
   nonempty `routine` and `full` lists. The latter can be requested in addition
   to task routing using `--full true`. Declare passive documentation narrowly.
   Use `instructionPaths` for additional instruction names or trees.
3. Review every required input, sensitive glob and authority path. Use one
   canonical spelling without `./`, repeated slashes or parent traversal.
   For cases, add `inputs.implementation` globs for production code, excluding
   test code and fixtures. Include test sources in the case overlay.
4. For each Vitest or Playwright report, review the full project's scenario
   inventory and declare `expectedTests`. Old unqualified IDs may change.
   Install the matching helper before collecting Vitest evidence. For a built
   suite, declare the [build producer and seal link](../references/foundation.md#built-artifacts).
   Coordinate the seal field with the project build owner. The previous
   artifact-only format cannot prove a current-source build.
5. Obtain a fresh independently approved policy digest. Re-run the checks
   and regenerate cases with [the case generator](../scripts/cases.mjs).
   Keep v1 records for review only. Do not edit old versions or digests to
   make attempts current. Use `--diagnostic true` while preparing a migration.

## Local evidence

On 2026-12-31 the lifecycle suite passed on Linux with Node 24.24.0 and Bun
1.4.5 after exact runtime pins became minimums. The optional integration suite
was not rerun.

The 2026-12-29 verification used Node 24.19.0 and Bun 1.4.2 on Linux. The lifecycle
suite exercises real Git and Bun, installed execution from a foreign working
directory, nested Git roots, linked entrypoints, staged and untracked files,
rollback, concurrent installation, and a replay from a second checkout.
The installed guide's example is executed from its fenced shell commands.

The optional integration suite uses Vitest 4.1.12 and Playwright Test 1.64.1
with real JSON reporters and no browser. Projects containing a literal `#`
in their root name failed Vitest collection in this environment. VINE treated
that as incomplete. The live runner fixtures use paths containing spaces.
The core lifecycle tests also cover paths containing `#`.

Codex CLI 0.180.0 returned one enabled repository entry after a clean
install and after both v2 replacement and v1-to-v2 upgrade. Two disposable
projects and fresh profiles returned no VINE entry before install or after
removal. All 22 runtime files matched the local v2 candidate. These
`skills/list` checks cover repository discovery only. A production Foundation
deployment, other operating systems, independent behavior grading, and
cross-client discovery remain unverified. See [evaluation](evaluation.md)
for repeatable checks and promotion criteria.
