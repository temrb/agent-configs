# Standards and compatibility

## Source of truth

Each asset has exactly one canonical location.

- **Canonical sources** are the manually maintained inputs to skills and plugins.
- **Generated outputs** live under roots declared in `build.json` and owned by `.generated.json`. Never edit them directly.
- **Installed copies** live in a user's or project's skill or plugin directory.
- **Compatibility artifacts** adapt portable sources for a specific client. For example, the build renders `.codex-plugin/plugin.json` from `plugin.json`.

Check the skill or plugin documentation for installation scope and supported clients. A portable package layout alone cannot establish runtime compatibility.

## External specifications and local policies

| Asset | Upstream reference | Repository contract |
| --- | --- | --- |
| Portable plugin | [Agent Plugins v1.0.0](https://agent-plugins.org/specification) | The portable `plugin.json` uses the canonical v1.0.0 `$schema` when declared (required for this repository's published plugin). This repository additionally requires `version` (semantic version), `description`, and `author.name` for releases. Core manifest fields cannot be replaced by client-specific ones. |
| Skill | [Agent Skills](https://agentskills.io/specification) | `SKILL.md` requires matching name, description, and body. The standard-library validator currently accepts a documented **single-line YAML frontmatter subset**, not arbitrary YAML; name and description length limits are enforced. |

Keep client-specific plugin extensions in their platform namespaces. This repository validates the supported local subset and cannot claim exhaustive upstream schema coverage without an explicit conformance test suite.

## Naming and metadata

- Collection entry names are the directory names; portable plugin names and skills must match their entry directories.
- Portable plugin names follow Agent Plugins v1.0.0, including valid periods; skill names follow Agent Skills (lowercase alphanumeric and internal hyphens).
- Package version bumps are required for user-visible behavior or metadata changes. A Git tag (`<plugin-name>/v<version>`) identifies an immutable plugin release. A standalone skill's Git commit identifies its release.
- User-facing defaults belong in the canonical skill contract; examples and client metadata must agree with it. Avoid independently maintaining a model catalog or copying the same default into multiple documents.
- Extension-specific metadata may be validated locally, but unknown extensions are not assumed to have a portable meaning.

## Portable skill distribution

- Keep one canonical instruction source. A plugin can expose its committed
  `skills/<name>/` subdirectory as a standalone package. Document the exact
  source path and copy the complete package from a single reviewed commit.
- Select required resources explicitly. Include the [repository notice](../LICENSE)
  in MIT distributions. Keep development tests, fixtures and optional tooling
  outside the portable package. Declare any runtime requirements separately.
- Check a detached copy for missing resources, escaping links, incorrect bytes
  and extra files. An advisory install must leave application test discovery,
  dependencies, hooks and acceptance rules unchanged.
- Give every installed directory one owner. Preserve local edits and recovery
  records. Remove through the current owner before switching methods. Review
  both project and profile discovery to avoid duplicate activation.

## Documentation responsibilities

| Document | Owns |
| --- | --- |
| [Root README](../README.md) | Purpose, shared principles, collection navigation, quick commands |
| [Build and maintenance](build-system.md) | Recipe format, generated ownership, recovery, and release mechanics |
| Collection README | Canonical input and entry structure for one asset type |
| Entry README | Concrete installation, consumption, and supported-client behavior |
| This document | Cross-cutting terminology, policy, and upstream compatibility boundaries |

Feature-specific documentation belongs beside the canonical feature that owns it:

| Location | Responsibility |
| --- | --- |
| Root `docs/` | Shared architecture, build processes, standards, and policies only |
| `agents/skills/<name>/docs/` | Documentation specific to a canonical skill |
| `agents/skills/<name>/tests/` | Feature-specific tests, evaluation fixtures, and supporting test resources |
| `agents/plugins/<name>/docs/` | Documentation owned by a plugin rather than an individual bundled skill |
| Root `tests/` | Shared tooling, cross-feature tests, and repository-wide integration tests |

Collection and entry `README.md` files retain their navigation, installation, and
contract responsibilities. Do not move them just to fit this layout or create a
central feature-documentation hierarchy under root `docs/`.

Maintain each guide and fixture in one canonical location. For example,
[Prefine behavioral evaluation](../agents/skills/prefine/docs/evaluation.md) and
its case matrix are canonical skill resources. Copies under a plugin's declared
generated output are derived distribution assets, never separately maintained
sources. Edit canonical files and synchronize; links in copied resources must
remain valid within the distributed tree.

Use relative repository links. Document command prerequisites and destructive behavior. When changing a contract, update the canonical documentation, the relevant validator, and positive/negative tests together. CI checks local links and build drift, but does not substitute for manual client smoke tests.

## Skill frontmatter scalars

The local validator supports unique single-line fields with plain text,
JSON-compatible double-quoted strings (including escapes), or single-quoted
strings with doubled apostrophes. Values are trimmed after decoding; name and
description must remain nonempty. Multiline YAML, tags, collections, and anchors
are outside this bounded contract.
