# Native workers

Use this guide in standalone Codex or Claude Code. Follow the session's rules for its built-in worker tool, such as Codex `spawn_agent` or Claude Code `Agent`. Check that the requested work, number of workers, inherited context and workspace access are allowed. Give each worker a [bounded brief](../coordination.md#assign-work). Use a fresh context when needed for independence or privacy.

Use supported settings when possible. When the client cannot select the domain's preferred provider, model or effort, use its configured native defaults for those preferences and tell the user what will be inherited. Identify unknowns explicitly. Keep user choices, account and cost restrictions, isolation requirements and worker limits intact. If a required setting or guarantee cannot be met, skip that assignment and report the gap.

Track each returned handle and use the client's own waiting, follow-up and cancellation mechanisms. A synchronous call can return the result directly. [Keep the slot and ownership](../coordination.md#track-work) while a question, interruption or lost reply leaves completion uncertain. Never replay an uncertain launch.
