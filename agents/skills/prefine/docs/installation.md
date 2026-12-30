# Prefine Skills CLI installation

This guide is the sole authoritative documentation for installing Prefine with the Skills CLI. The [skill contract](../SKILL.md) remains the authoritative behavior contract.

## Source and discovery

For the licensed, instruction-only package, scope the source to the exact [bundled directory](../../../plugins/prefine/skills/prefine/). Start with an empty destination.

```sh
npx skills add temrb/agent-configs/agents/plugins/prefine/skills/prefine --skill prefine
npx skills add temrb/agent-configs/agents/plugins/prefine/skills/prefine --skill prefine --list
```

`--list` only discovers available skills without installing them.

## Installation options

- Project-local installation is the default; add `-g` for a global installation.
- Target an agent with `-a codex` or `-a <agent>`.
- Use `-y` for non-interactive installation.
- Installations link by default; use `--copy` to copy files explicitly.
- The CLI requires Node.js `>=22.20.0`, per its engines declaration.

## Reproducibility

`skills add` follows `main`/HEAD and does not provide reliable commit-SHA pinning. For reproducible, pinned bytes, copy `agents/plugins/prefine/skills/prefine/` from a selected repository commit following the manual-copy [usage](../../../plugins/prefine/README.md#usage).

## Installed contents and lifecycle

Expect `SKILL.md` and `LICENSE`. The development directory includes tests and guides. Preserve local edits and use the original installation tool when switching sources.

Inspect installed skills with `npx skills list`, refresh them with `npx skills update`, and remove them with `npx skills remove`. Restart the client session after installation or changes.
