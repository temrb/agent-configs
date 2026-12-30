# VINE

Use the [regression workflow](skills/vine/SKILL.md) to choose a test, reproduce
a failure and verify the final change. The skill uses the project's commands
and acceptance rules. It requires no Node, Bun, hooks or evidence service.

Choose **one** installation in the client. Check project and personal skills,
plugins and any existing Foundation installation first. A managed copy owns
`.agents/skills/vine` and `.vine/install.json`. Never overlay it with a generic
installer. Preserve local edits, policy, evidence and recovery transactions.
Use the owning installer for removal before switching.

## Project skill

For a pinned catalog, use the full reviewed Git commit and
`agents/plugins/vine/skills/vine/SKILL.md` in `temrb/agent-configs`.
Copy the [entire skill directory](skills/vine/) including the three guides
and [MIT notice](skills/vine/LICENSE). The source development directory
contains tests that some project runners discover automatically.

For a manual Codex copy, set `project` to an existing absolute project path.
Run this from the directory containing this README. Use a trusted destination
and keep other installers stopped during the copy.

```sh
(
  set -eu
  : "${project:?Set project to an existing absolute directory}"
  case "$project" in /*) ;; *) exit 1 ;; esac
  test -d "$project"
  for dir in .agents .agents/skills .vine .cloudflare .cloudflare/vine-install; do
    test ! -L "$project/$dir" || exit 1
  done
  for path in .vine/install.json .cloudflare/vine-install/lock; do
    test ! -e "$project/$path" && test ! -L "$project/$path" || exit 1
  done
  mkdir -p "$project/.agents/skills" || exit 1
  mkdir "$project/.agents/skills/vine" || exit 1
  cp -R skills/vine/. "$project/.agents/skills/vine/"
)
```

The exclusive final `mkdir` refuses an existing destination. If copying fails,
inspect the partial directory before retrying. Start a fresh session and check
for one enabled `$vine`. To update a manual copy, move it outside discovery,
install from the next reviewed commit and verify discovery before retiring the
backup. For removal, move only that copy out of scope. Use the catalog's
lifecycle for catalog copies.

## Codex plugin

The [plugin metadata](plugin.json) and [Codex manifest](.codex-plugin/plugin.json)
describe the same skill. Plugin installation applies to the **user profile**,
including other projects. For a local marketplace, copy this entire package,
including hidden files, to `plugins/vine/` under a trusted marketplace root.

For a new marketplace, choose a unique name after checking
`codex plugin marketplace list`. Create `.agents/plugins/marketplace.json`
at that root. For an existing marketplace, add just the plugin entry to its
array and use its registered name instead of `regression-tools`.

```json
{
  "name": "regression-tools",
  "plugins": [
    {
      "name": "vine",
      "source": { "source": "local", "path": "./plugins/vine" },
      "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
      "category": "Productivity"
    }
  ]
}
```

From the marketplace root, register it once and install the plugin.

```sh
codex plugin marketplace add .
codex plugin add vine@regression-tools
codex plugin list --marketplace regression-tools
```

Check the version and enabled status. In a fresh session, try
`$vine:vine Identify a test that would catch this regression.`
Expect a project-specific check and an accurate account of any untested behavior.

To update, replace the complete local package with the reviewed release,
repeat the plugin add and list commands, and restart the session. To remove,
run `codex plugin remove vine@regression-tools` and confirm the skill disappears
in a new session. Other plugins may still use the marketplace.
