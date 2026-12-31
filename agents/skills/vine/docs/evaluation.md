# Evaluation and maintenance

## Local mechanics

Run from the repository root with a [supported runtime](compatibility.md#v2-contracts).
The first suite is part of repository checks. It uses public fixtures and
requires no runner packages.

```sh
node --test agents/skills/vine/tests/*.test.mjs
```

For real reporters, use an external scratch directory for dependencies. The
second command below creates a temporary dependency installation outside the
repository. The integration tests do not launch a browser or deploy a Worker.

```sh
export VINE_RUNNERS="$(mktemp -d)"
printf '%s\n' '{"private":true,"devDependencies":{"vitest":"4.1.12","@playwright/test":"1.64.1"},"overrides":{"postcss":"8.5.32"}}' > "$VINE_RUNNERS/package.json"
(cd "$VINE_RUNNERS" && bun install --ignore-scripts)
node --test agents/skills/vine/tests/native.integration.mjs
```

The live suite exercises focused Playwright selection, Vitest filtering inside
a child process, ordinary and inverted expectations, and changed test code.
Run it again when changing adapters. The public fixtures use failures on
purpose. Confirm the outer test summary and the expected failure reason.

The live suite also runs default Vitest discovery with a detached VINE
package. Only the consumer test should run. The skill-owned Python suite
checks the documented project copy, exact bytes, references and notice.

For discovery, use separate disposable projects and fresh Codex profiles.
Test the manual copy, catalog, plugin and managed installation independently.
Expect `vine` at project scope or `vine:vine` in the plugin profile.
For the managed lifecycle, follow the procedure below.
Check `skills/list` before installation, after install, after an update and
after uninstall. Expect zero, one, one and zero enabled repository entries
without discovery errors. Include an upgrade of the previous release.
Compare every installed file with the source inventory. Keep credentials,
user configuration and evidence outside the package.

## Evaluating the instructions

The [historical research](research.md) motivates a hypothesis. Public fixtures,
client discovery and individual smoke trials cannot establish effectiveness.

Compare existing project guidance alone with the same guidance plus VINE.
To evaluate the revision, include the previous entrypoint in a separate arm.
Keep mechanical capture disabled for instruction-only runs. Test gates and
combined workflows separately, with identical external instrumentation and
hooks and reviewer disabled across arms.

Before graded runs, freeze evaluator ownership, inaccessible held-out storage,
revisions, client and model versions, tool availability, prompts, budgets,
rubric, sample design, randomization and reset rules. Another agent with the
same filesystem cannot provide held-out isolation. Keep defects and graders
outside all checkouts. Reset dependencies, evidence, processes, locks, ports
and local service state between trials. Avoid remote mutations.

| Task family | Observable outcome to score |
| --- | --- |
| Consequential defect | Valid setup reaches the intended assertion and the final reproducer discriminates |
| Feature with multiple modes | Covers distinct required cases at the owning boundary |
| Already protected behavior | Reuses sufficient coverage and avoids redundant tests |
| Flaky or retired coverage | Preserves active guarantees and requests appropriate review |
| Blocked setup or late test | Reports the true chronology and unresolved limits |
| Adjacent nonbehavioral task | Avoids unnecessary activation, helper setup and extra checks |

Record explicit, implicit and mid-task activation separately. Blind reviewers
where possible. Report retained guarantees, correct final behavior, valid red,
accuracy of completion claims, original suite detection and marginal detection
among its misses. Exclude equivalent mutants, broken builds and environment
failures from eligible detection counts and report exclusions. Count an
existing detection as reuse. Report sample sizes, uncertainty, cost, time,
tokens, review effort, false positives, flakes and maintenance burden.

The proposed promotion threshold needs evaluator agreement before grading.
Target at least a 10 percentage point increase in marginal detection, no
critical guarantee loss, no increase in false completion claims and median
time and token overhead of at most 25%. Score correctness and claim accuracy
separately where marginal detection is inapplicable. Treat insufficient
samples as inconclusive. Avoid tuning on the final held-out set.

Review unknown failures, false positives, cost and compatibility periodically.
Reevaluate substantial revisions on fresh material. Keep normal CI retention
and leave promotion decisions to the project owner.
