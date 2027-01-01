# Standalone Codex and Claude Code

## Before editing

In standalone Claude Code, recommend Codex or T3 Code before the first edit. Continue only if the user confirms.

## Native workers

Use this guide in standalone Codex or Claude Code. Follow the session's rules for its built-in worker tool, such as Codex `spawn_agent` or Claude Code `Agent`. Check that the requested work, number of workers, inherited context and workspace access are allowed. Give each worker a [bounded brief](../coordination.md#assign-work). Use a fresh context when needed for independence or privacy.

Pass the model and effort on each call where the client supports it. An environment or client setting can override them, so check what takes effect. When the client cannot select the tier's model, effort or fallback, use its configured native defaults and tell the user what will be inherited. Identify unknowns explicitly. If a required setting or guarantee cannot be met, skip that assignment and report the gap.

Standalone Codex cannot reach Claude. Apply the [expert fallback rule](../models.md#claude-budget). Standalone Claude Code cannot reach Codex. Use it only for consultations and one-off questions. Native lookups may inherit Claude outside Full, subject to user and host limits. Never use native defaults to restore an ineligible route.

A worktree made by the client may start from the default branch instead of the current commit, and it omits uncommitted work. Confirm its base and supply the exact inputs.

Track each returned handle and use the client's own waiting, follow-up and cancellation mechanisms. [Keep the slot and ownership](../coordination.md#track-work) while a question, interruption or lost reply leaves completion uncertain. Never replay an uncertain launch.
