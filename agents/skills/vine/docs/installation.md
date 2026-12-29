# Standalone installation and lifecycle

The [runtime inventory](../scripts/common.mjs) defines the installed skill,
references, example policy, schemas and ESM helpers. Development docs, tests
and evaluation data stay in source. The installer checks the inventory's
bytes and executable bits against the source Git commit. Use a reviewed,
pinned checkout and Node 24.19.0.

```sh
node /source/agents/skills/vine/scripts/install.mjs --root /consumer
```

This installs the skill at `.agents/skills/vine/` and records its ownership at
`.vine/install.json`. Project policy remains optional. The installation owns
no hooks. For uncommitted development sources, `--development true` labels the
result provisional. `npx skills add` bypasses ownership, locking, staging and
source checks and is unsupported for this installation.

Before collecting evidence, add the appropriate local exclusions to the
consumer's Git ignore rules. Keep `.vine/project.json` under project review.

```gitignore
/.vine/install.json
/.cloudflare/vine-install/
/.cloudflare/vine-evidence/
/.cloudflare/vine-local/
```

## Updating and removing

Run the same install command to update. The installer accepts earlier helpers
using the same supported inventory schema. It checks the exact previously
owned files, including executable bits, and retires obsolete files during
replacement. Edited, missing or unowned files stop the update. Unknown
inventory schemas and owned hooks require the corresponding installer or
hook adapter. Follow [the policy migration](compatibility.md#upgrading-a-project-from-v1)
when changing versions.

Installation and update check local skill and plugin trees under `.agents`,
`.codex` and `.claude` for duplicate VINE copies. They report unrelated
symlinks under `unresolvedDiscovery` without following them. Review those
paths and effective user/global discovery in the actual client. Owned paths
must be free of symlinks.

Remove with the canonical installer or the installed copy.

```sh
node /source/agents/skills/vine/scripts/install.mjs --root /consumer --remove true
```

Removal verifies ownership and preserves evidence and unrelated configuration.
It skips discovery of siblings, so a linked or duplicate skill cannot prevent
safe removal of the owned copy.

## Recovery

Install, update and removal take an exclusive per-consumer lock at
`.cloudflare/vine-install/lock` before reading ownership. Contenders fail.
The lock records a PID and start time. A normal exit releases it. The previous
runtime and inventory mapping stay under
`.cloudflare/vine-install/transactions/`. Synchronous commit failures attempt
to restore both. Preserve the transaction if recovery is unresolved.

After a crash, confirm no installer is running. Inspect `lock/owner.json`,
the transaction's `recovery.json`, backups, destination and ownership state
before removing a stale lock. Never infer safety from PID or age alone.

For rollback, preserve task evidence, restore the reviewed runtime and its
matching inventory and approved policy, then rerun project checks. Installation
leaves application CI and publication decisions with the operator.
