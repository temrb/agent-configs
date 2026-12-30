# Skill collection

Each immediate entry `agents/skills/<name>/` contains the canonical `SKILL.md` and optional resources. The directory listing is the index; `SKILL.md` is the authoritative instruction contract. Skills follow the [Agent Skills specification](https://agentskills.io/specification).

Frontmatter needs a matching lowercase hyphenated `name` (1–64 characters), a nonempty `description` (up to 1024 characters), and a body. The current standard-library validator intentionally supports a **single-line frontmatter subset**, not arbitrary YAML mappings or block scalars; `compatibility` is capped at 500 characters. Markdown resource links must resolve. See [standards](../../docs/standards.md) for the distinction between this supported subset and full upstream conformance.

Optional `docs/` holds skill-specific guides; `tests/` holds feature-specific
tests, evaluation fixtures, and supporting test resources. These resources are
maintained beside the canonical `SKILL.md`. Shared tooling and cross-feature
integration tests belong in root `tests/`.

Root tests discover skill-owned `tests/test_*.py` suites and run each in an
isolated Python process. Other runtimes use explicit CI jobs with requirements
documented beside the skill. These mechanics checks do not establish model
effectiveness. Standalone skills with runtime resources should provide a
skill-local installation guide and keep installer ownership separate from
repository-generated plugin ownership; see VINE's
[installation guide](vine/docs/installation.md) for that lifecycle.

Plugins may bundle committed copies of these sources through declarative
generation recipes. Edit only the canonical skill and run
`python3 scripts/repo.py sync`, then `sync --check` and `validate` before committing;
generated bundles install without a repository build step. For licensed
portable skills, use separate `copy-tree` steps for `SKILL.md`, the license
and required resources. Reserve `copy-skill` for a contract-only directory.
Keep development docs, tests and fixtures in the canonical source. Links must
resolve inside the detached skill.

Standalone skills use a Git commit as their release identity. Generated bundles use the consuming plugin's version and tag. See the skill or plugin documentation for client-specific installation paths and discovery behavior.

## Installing portable skills

For a pinned catalog use a reviewed Git commit and the exact entrypoint
below. Copy its containing directory, including the license. Avoid a bare
repository search since source and generated entries share a skill name.
The canonical directories include development tests that a consumer may run.

| Guide | Portable entrypoint |
| --- | --- |
| [Prefine](prefine/docs/installation.md) | [agents/plugins/prefine/skills/prefine/SKILL.md](../plugins/prefine/skills/prefine/SKILL.md) |
| [Orchestration](orchestration/docs/installation.md) | [agents/plugins/orchestration/skills/orchestration/SKILL.md](../plugins/orchestration/skills/orchestration/SKILL.md) |
| [VINE](vine/README.md) | [agents/plugins/vine/skills/vine/SKILL.md](../plugins/vine/skills/vine/SKILL.md) |

Keep one installation per discovery scope. Before changing a managed VINE
installation follow its [migration procedure](vine/docs/installation.md#changing-owners).
