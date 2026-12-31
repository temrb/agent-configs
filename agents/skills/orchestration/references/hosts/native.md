# Native workers

Use this guide in standalone Codex or Claude Code. Follow the session's rules for its built-in worker tool, such as Codex `spawn_agent` or Claude Code `Agent`. Check that the requested work, number of workers, inherited context and workspace access are allowed. Give each worker a [bounded brief](../coordination.md#assign-work). Use a fresh context when needed for independence or privacy.

Pass the model and effort on each call where the client supports it. An environment or client setting can override them, so check what takes effect. When the client cannot select the tier's model, effort or fallback, use its configured native defaults and tell the user what will be inherited. Identify unknowns explicitly. Keep user choices, account and cost restrictions, isolation requirements and worker limits intact. If a required setting or guarantee cannot be met, skip that assignment and report the gap.

Standalone Codex cannot reach Claude, so use the fallback for the expert tier. Standalone Claude Code cannot reach the Codex tiers, so use it for consults and one-off questions only. If the user starts a Lite or Full job there, recommend Codex or T3 Code before any edit and continue only if the user confirms.

A worktree made by the client may start from the default branch instead of the current commit, and it omits uncommitted work. Confirm its base and supply the exact inputs.

Track each returned handle and use the client's own waiting, follow-up and cancellation mechanisms. [Keep the slot and ownership](../coordination.md#track-work) while a question, interruption or lost reply leaves completion uncertain. Never replay an uncertain launch.
