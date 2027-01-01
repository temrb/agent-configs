# Orchestration

Ask for orchestration or delegation to plan work, coordinate assignments and verify the combined result. The current parent leads the work. You can limit a request to planning or review.

The package contains [portable metadata](plugin.json), a [Codex compatibility manifest](.codex-plugin/plugin.json) and the [Orchestration skill](skills/orchestration/SKILL.md) with its [runtime references](skills/orchestration/references/), optional [checkout comparison script](skills/orchestration/scripts/jobcheck.py) and [MIT notice](skills/orchestration/LICENSE).

## Client requirements

The lead [selects skills](skills/orchestration/references/skill-selection.md) by outcome and role, then includes applicable guidance and checks in worker briefs. Project rules govern optional advice. No additional skills are required to use Orchestration.

The [personal-project default](skills/orchestration/SKILL.md#establish-scope) works without extra configuration. The lead checks [context](skills/orchestration/references/coordination.md#carry-context-across-handoffs) before sending each assignment or follow-up and pairs incoming replies with the applicable context in its plan. Original reports stay intact. Ownership never expands permissions.

The plugin targets Codex clients with local plugin support. [Shared coordination](skills/orchestration/references/coordination.md) applies across tasks. Separate guides cover [Full jobs](skills/orchestration/references/full-job.md), [independent review](skills/orchestration/references/review.md) and [software work](skills/orchestration/references/domains/software-development.md). With Prefine installed, each explicit invocation runs intake once, including reviews and follow-ups. The lead refines locally when delegation is restricted.

The [model file](skills/orchestration/references/models.md) separates the T3 lead from worker tiers. Your explicit lead choices override the skill's defaults, which take precedence over T3 defaults. [T3 checks the running lead](skills/orchestration/references/hosts/t3-code.md#lead) before work or recovery. An authorized correction reuses a matching queued turn or queues one continuation in the same thread. If the choice cannot be confirmed, the job pauses. Standalone leads keep their session settings.

A Full job that edits files keeps its plan and decision log in an ignored [job folder](skills/orchestration/references/full-job.md#keep-a-job-folder) when possible. The lead deletes that folder only after verification with nothing held. Plan-only and review-only jobs create no folder.

[T3 Code](skills/orchestration/references/hosts/t3-code.md) controls dispatch in its sessions. It allows explicit settings on the lead's own provider only when you request them, so add a standing instruction to use the models and efforts in the model file, with its path, for delegated work. Without it, required reviews may be unavailable. Standalone Codex can use [native workers](skills/orchestration/references/hosts/native.md) and their configured defaults when preferred settings are unavailable. The lead discloses substitutions and missing coverage. Installing the plugin cannot enable providers, change billing or enforce limits across threads. Client discovery and live dispatch require separate verification.

On a host update or the next resume, the lead [reconciles interruptions](skills/orchestration/references/coordination.md#reconcile-interruptions) against the plan and current task records. Each action can resume once all its holds are resolved and its prerequisites still pass. If provider clearance covers a fresh submission and the host confirms the original ended before launch, the lead can resubmit it once, unchanged. The plugin cannot restart an offline lead or clear a provider restriction.

No database or provider hooks are required. The one script compares a Git checkout before and after delegated work. It needs Python 3.11 or later, and without that the lead checks by hand and says so. If the user requires technical enforcement, use an authorized host that provides it.

## Install from a local marketplace

The marketplace source lives in a project. Codex CLI installs the plugin **for the user profile**, so other projects under that profile can discover it too. For project-only use, copy the [bundled skill directory](skills/orchestration/) to the project's `.agents/skills/orchestration/` and skip plugin installation. Keep one copy in scope.

1. Copy this entire directory, including hidden files, to `plugins/orchestration/` in the target project. The package is ready to use from a checkout.
2. Run `codex plugin marketplace list` and compare names and root paths. For a new marketplace choose a name unique to this profile, such as `workshop-tools`. If another project has that name, choose a different one. Running commands from a different directory does not change a registered name's source.
3. In the project's `.agents/plugins/marketplace.json`, add the following entry to the `plugins` array. For a new marketplace, give the containing object the chosen `name` and a `plugins` array. For an existing marketplace, preserve its name and other entries.

   ```json
   {
     "name": "orchestration",
     "source": {
       "source": "local",
       "path": "./plugins/orchestration"
     },
     "policy": {
       "installation": "AVAILABLE",
       "authentication": "ON_INSTALL"
     },
     "category": "Productivity"
   }
   ```

4. From the project root, run `codex plugin marketplace add .` unless the name is already registered **at this root**. Run `codex plugin marketplace list` again. Proceed only when the name resolves to the intended root. Substitute your marketplace name for `workshop-tools` throughout.

   ```sh
   codex plugin add orchestration@workshop-tools
   codex plugin list --marketplace workshop-tools
   ```

5. Confirm the source path, installed version and enabled status, then start a new session.

## Update or remove

If you tested an earlier build with hooks, settle outstanding work and preserve private state before removing its registrations separately. Marketplace updates leave profile hooks in place.

For a local update, verify the registered root, replace the complete package there with the new release and repeat the two plugin commands in step 4. Check the new version and start a fresh session. The marketplace upgrade command applies to Git sources.

Run `codex plugin remove orchestration@workshop-tools` to remove the plugin from the profile. Leave the marketplace registered if other plugins use it. Start a fresh session and check discovery.

## Use and smoke check

In a disposable project, confirm one enabled `orchestration:orchestration` skill. Invoke it with `$orchestration:orchestration` and optionally `--mode auto` (the default), `--mode plan`, `--mode review` or `--mode delivery`. Alternatively try these requests in separate sessions.

- “Orchestrate planning for a workshop. Use only the current lead. Stop after the plan and open decisions.” Expect a plan without software checks, edits or child launches.
- “Review this proposal.” A review request alone should leave orchestration inactive.

### Independent review

**Review mode launches an independent reviewer by default** when authorized and available. This uses worker capacity and quota. Say “use only the lead” to keep review local.

Review-only jobs have no level. One reviewer is the default. Full software jobs can [pair workers from different providers](skills/orchestration/references/domains/software-development.md#second-opinions) for an unchecked costly risk or a hard-to-reverse architecture choice with conflicting constraints. Reviewers never confer. In a [paired consultation](skills/orchestration/references/domains/paired-opinions.md#architecture-consultations), the lead may relay one objection if a test leaves the decision unresolved. The [Claude budget](skills/orchestration/references/models.md#claude-budget) includes follow-up runs.

With an authorized route, ask “Delegate a read-only review of the current code changes. Report findings, evidence and coverage gaps.” Check the trace for independent review of the correct revision and no edits. If the required route is unavailable, expect the lead to identify the gap.

## Maintain

Edit the canonical skill under `agents/skills/orchestration/` and the plugin's [metadata](plugin.json) and [recipe](build.json) in the repository. Run `python3 scripts/repo.py sync` from the repository root to regenerate the bundled skill, Codex manifest and ownership inventory.
