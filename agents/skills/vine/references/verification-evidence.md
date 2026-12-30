# Optional Foundation evidence

Projects without an adopted policy can finish with their normal checks and a
plain account of results and limitations. For a compatible project, start
with its reviewed `.vine/project.json`. See the [runnable example and runner
requirements](foundation.md) and [project schema](../schemas/project.schema.json).

## Run and review

Set `VINE` to the absolute path of the managed skill or the verified
Foundation source directory. Run from the project root
or pass `--root /path/to/project`. Use the project's actual suite IDs.

```sh
node "$VINE/scripts/run-check.mjs" --suite unit --task prices
node "$VINE/scripts/verify-evidence.mjs" --diagnostic true --scope task --base HEAD
node "$VINE/scripts/audit-test-diff.mjs" --base HEAD
```

Use the correct target revision for the proposal. `HEAD` above covers local
edits. Diagnostic mode defaults to `routine`. Direct `documentation`, `routine`
and `full` scopes inspect just those policy lists and any requested boundaries.

For the approved-policy comparison, a maintainer or protected CI must supply
the full base commit and a policy file and SHA-256 from an independently
reviewed revision. A policy change requires a newly approved digest. Local
JSON and CI identifiers cannot authenticate approval.

```sh
node "$VINE/scripts/verify-evidence.mjs" --scope task \
  --trusted-base "$APPROVED_COMMIT" --trusted-policy "$APPROVED_POLICY" \
  --trusted-policy-sha256 "$APPROVED_SHA256"
```

- **Capture** records the child outcome, logs, pre/post identities and native
  reports under one attempt ID. Exit zero means the child succeeded and the
  required capture was usable. Missing or malformed reports fail capture even
  after exit zero. The attempt retains the process outcome. Selection arguments
  follow `--` and must match the suite's allowed expressions. A targeted pass
  can support a case while its full suite remains missing.
- **Verification** reports `required`, `reasons`, `selected` attempt IDs,
  `conflicts`, `blocked` and `missing`. Check `complete` and the exit code.
  A later or overlapping failed full attempt on the same inputs needs a
  successful rerun. Targeted diagnostics stay separate. By default the latest
  qualifying full outcome can be reused across tasks. Use `--task ID` and
  `--setup LABEL` to require those capture labels on selected attempts. Labels
  do not validate external services or environment setup.
- **Scope** always derives from the supplied base for completion. Add
  `--boundaries db,browser` to include extra boundaries, or `--full true` to
  add the full policy list. The same additions apply to cases. Review
  `applicability` for exclusions, unmatched paths, staged differences and
  documentation routing. Resolve staged differences before relying on evidence
  for the staged proposal. See [coverage review](test-ownership.md).
- **Review** remains project-owned. Inspect failed attempts and limitations
  even after successful retries. `--history true` rechecks attachments for
  unrelated attempts too. `--reconcile true` marks records orphaned only when
  their wrapper process is gone. A diagnostic success grants no acceptance.

## Coverage exceptions

For quarantine, retirement or reductions in protected policy, obtain
independent maintainer review bound to the actual patch.

Use the diff auditor to inventory changes. Its syntax checks cannot prove
that coverage was preserved.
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

## Cases

Pass `--case ID` to each capture. Use `--draft FILE` with the
[case generator](../scripts/cases.mjs) to add revision identities and the
fixture digest to a human-supplied [case record](../schemas/case.schema.json).
Pass `--case FILE` to verification. See the [worked example](foundation.md).

List only ordinary assertions that actually failed red and passed green in
the same suite. Include the final test source and all required fixtures as
exact `fixturePaths`. Review the overlay independently. `inputs.implementation`
must select a changed implementation file outside that overlay and mandatory
controls. An unrelated edit or flake can still mislead. Record additional
`surroundingSuites` as an empty array if task routing already covers them.

For a post-fix replay, use a stable disposable checkout for both states, or
keep the red checkout and its evidence intact. With two checkouts, use
`chronology: "replay"` and pass `--replay-root PATH` to generation and
verification. Use the same physical helper installation for both captures.
The defective commit must be available in both histories. Do not copy or
edit an attempt to change its recorded working directory.

## Inputs and privacy

Use project-relative paths with forward slashes. Globs support `*`, `**` and
`?`, including dotfiles. Declare nonempty `inputs.relevant` globs and review
coverage of unchanged dependencies. Include source, tests, fixtures,
dependencies' lockfiles, commands and CI settings. Exclude generated outputs
and installed dependencies. `inputs.extra` names required ignored files.
Package metadata, project policy and `authority` are mandatory. Symlink
identities cover the link itself. Pre/post equality cannot detect intermediate
edits restored during a run.

Use `inputs.sensitive` for confidential paths beyond the built-in exclusions.
Source exclusions do not redact command output, arguments, native reports,
build artifacts or supplied JSON. Keep credentials out of all of them.
Git-ignore local evidence, local case drafts, installation transactions and
the installation inventory. Reserve `.cloudflare/vine-evidence/`,
`.cloudflare/vine-local/` and `.cloudflare/vine-install/` for VINE. Untracked
runtime state stays out of routing and patch identity. Tracked edits still
appear for review.
