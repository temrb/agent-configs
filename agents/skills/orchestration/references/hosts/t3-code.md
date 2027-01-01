# T3 Code

Follow current T3 instructions and tool descriptions. In the [brief](../coordination.md#assign-work), omit rules T3 gives the worker.

## Prepare the assignment

- Only the task or standing user instructions can specify settings for same-provider delegates.
- If shareable, name the workflow in the title. Put [context](../coordination.md#carry-context-across-handoffs) in `task`.
- Map planning to `design`, investigation or consultation to `research`, writes to `implementation`, independent review to `review` and mechanical work or deep analysis to `general`.

## Apply the selected settings

Use `target.providerInstanceId`, `target.model` and these `target.options` for delegates. Preserve explicitly authorized overrides. Check inherited settings for omitted options and effective settings for native children.

| Provider | Effort key | Additional options for standard speed |
| --- | --- | --- |
| Codex | `reasoningEffort` | `{"serviceTier":"default"}` |
| Claude | `effort` | `{"ultracode":false}` |

For Claude, omit `serviceTier`. Without a separate speed control, explicit `ultracode: false` establishes standard speed even if the lead has it on.

Skip routes with unknown speed settings or a risk of unauthorized premium modes.

Verify any required subscription against the active account and provider instance using `plan` in `t3 usage limits` or equivalent account evidence. Never redeem credits.

Before optional expansion, check notices and budget the batch plus remaining verification in each quota window. Defer if evidence is missing or predates a reset or substantial use. Shrink or defer batches that exceed a window.

## Track submissions

Record a fresh `clientRequestId` before each new submission where supported. Match `taskId` to worker and run even on reused threads.

A lead error after a completion notice proves neither cause nor child outcome. [Reconcile](../coordination.md#reconcile-interruptions) before using reports or recovering replies.

## Recover a lost reply

Only for a local `delegate_task` transport loss before receiving a task ID, retry at most once with the **same `clientRequestId` and identical arguments in the same confirmed provider session**. The original may never have arrived. Starting must still be safe and authorized. A thread cannot confirm the session. If uncertain, do not replay.

Keep the original task, slot and owner. Never change the key, bypass approval or repeat failed work.
