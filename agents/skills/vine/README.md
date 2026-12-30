# VINE

[Choose and verify regression coverage](SKILL.md) with the project's own
commands. Start with the requirement and the observable mistake a test should
catch. Keep the actual failure, fix and verification sequence clear.

## Choose one installation

- **Project or catalog** — use the [portable skill](../../plugins/vine/skills/vine/)
  from a reviewed commit. Follow the [copy instructions](../../plugins/vine/README.md#project-skill).
- **Codex profile** — install the [complete plugin](../../plugins/vine/README.md#codex-plugin)
  for reuse across projects.
- **Foundation** — projects adopting [local evidence capture](references/verification-evidence.md)
  can use a verified checkout alongside a portable skill or a
  [managed installation](docs/installation.md#managed-foundation) that includes the skill.

This directory is the canonical development source. Copying it wholesale can
add VINE's own tests to the consumer's test run. Read the
[ownership and migration guide](docs/installation.md) before switching methods.

## Maintenance

Edit the instructions here. The [recipe](../../plugins/vine/build.json) selects
each portable file explicitly. Run `python3 -B scripts/repo.py sync` and
`python3 -B scripts/check.py` at the repository root. Review plugin version
changes separately from [Foundation compatibility](docs/compatibility.md).
See [evaluation](docs/evaluation.md) for discovery, live reporters and behavior checks.
