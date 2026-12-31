# Install and maintain VINE

## Portable instructions

Use the [project copy or Codex plugin](../../../plugins/vine/README.md) for
everyday regression work. The project chooses commands, toolchains and
acceptance. For a catalog, pin a reviewed commit of `temrb/agent-configs`
and select `agents/plugins/vine/skills/vine/SKILL.md`. Keep the whole
containing directory and verify the MIT notice against the same revision.
A catalog can rename the notice and add its own source record.

Avoid installing this development directory through a whole-directory
installer. Its nine Node test files are discoverable by default Vitest even
when Git ignores the destination. A noninteractive skill update can overwrite
local changes and leave the managed ownership record stale.

### Skills CLI

For a fresh project with no VINE ownership record, pending transaction,
existing skill or plugin, use the exact local path from a reviewed checkout.
From the **consumer** directory, with Skills CLI 1.11.0 available, run

```sh
skills add /source/agents/plugins/vine/skills/vine --skill vine -a codex --copy
skills list
```

Replace `/source` with the checkout root. The CLI has its own runtime
requirements. Verify the selected path and license. Preserve edits before
updates. For a different pin, use `skills remove vine -a codex` for this
CLI-owned copy, then install from the newly reviewed checkout. Stop if an
overwrite is proposed. Never let the CLI overwrite a project-owned
`skills-lock.json`. Use the project catalog directly in that case.

## Changing owners

1. Check the destination, `.vine/install.json`, the installer lock, other
   project and profile copies and any links. Stop competing installers.
   Resolve edited, unknown, linked or partially removed installations with
   their owner. Do not create, delete or rewrite inventory to claim a copy.
2. Stage and review the replacement outside discovery. Preserve the previous
   files, modes, matching ownership record, source revision, reviewed policy,
   evidence, drafts and transactions. For active Foundation work retain the
   original helper and checkout paths until verification is settled.
3. Use [verified removal](#updating-and-removing) for managed installs.
   For a catalog, manual or plugin installation, use that owner's removal
   procedure. Install only into a clean destination. Never merge the two
   file sets. Generic installers do not participate in the Foundation lock.
4. Verify a single enabled skill, the expected files and unchanged project
   checks. On failure, preserve the failed copy outside discovery and use
   [recovery](#recovery) to restore the prior installation. A portable copy
   alone cannot resume automated evidence capture.

## Foundation from a checkout

Only use Foundation when the project has adopted its
[policy and runner contracts](compatibility.md). A portable installation can
coexist with a **separate**, verified source checkout outside project and
profile discovery. Verify its commit against an independently reviewed pin,
check the working tree for edited or extra files and keep that checkout
stable. Direct invocation skips the installer's Git and ownership checks.
Set `VINE` to the absolute path of `agents/skills/vine` in that checkout.
Use the [evidence commands](../references/verification-evidence.md) with
the consumer as the working directory or pass `--root` explicitly.

## Managed Foundation

The [runtime inventory](../scripts/common.mjs) defines the installed skill,
references, example policy, schemas and ESM helpers. Development docs, tests
and evaluation data stay in source. The installer checks the inventory's
bytes and executable bits against the source Git commit. Use a reviewed,
pinned checkout and Node 24.19.0 or later.

```sh
node /source/agents/skills/vine/scripts/install.mjs --root /consumer
```

This installs the skill at `.agents/skills/vine/` and records its ownership at
`.vine/install.json`. Project policy remains optional. The installation owns
no hooks. For uncommitted development sources, `--development true` labels the
result provisional. `npx skills add` bypasses ownership, locking, staging and
source checks and is unsupported for this installation.

Keep the [MIT notice](../../../../LICENSE) with any redistributed managed copy.
The v2 inventory does not own a separate license file. Do not add files to its
managed directory.

For both Foundation methods, exclude local state from Git before capture.
Keep `.vine/project.json` under project review.

```gitignore
/.agents/skills/vine/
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

For rollback, preserve task evidence. Verify the transaction’s `previous/`
files against the digests and modes in the `previous` record in `recovery.json`.
Restore that runtime and matching inventory together at their original paths,
restore the approved policy, then rerun project checks. Installation
leaves application CI and publication decisions with the operator.
