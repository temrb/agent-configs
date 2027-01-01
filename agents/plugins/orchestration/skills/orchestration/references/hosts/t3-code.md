# T3 Code

Follow current T3 instructions and tool descriptions.

## Lead

On requested launches, pass the [lead choice](../models.md#lead) in the lead's `modelSelection` with the effort key below. Verify the running turn's model and effort. Saved settings apply to later turns.

Correct a mismatch once per job. First confirm authorization, no applicable hold, no prior attempt and no unrelated queued work. If uncertain, hold before changing anything.

1. Record the attempt. Use `t3_thread_configure` to read, adjust if needed and confirm only this thread's selection. Preserve other options.
2. Reuse a matching queued continuation. Only if none exists, queue one for this job in this thread via `t3_thread_send` (`mode: queue`, stable `clientRequestId`). End the turn.

Recheck before work. If blocked, uncertain, unsupported or still mismatched, hold and report. Never restart the job or delegate leadership.

## Prepare the assignment

- Only the task or standing user instructions can specify settings for same-provider delegates.
- If shareable, name the workflow in the title. Put [context](../coordination.md#carry-context-across-handoffs) in `task`. Omit rules T3 supplies.
- Map planning to `design`, investigation or consultation to `research`, writes to `implementation`, independent review to `review` and mechanical work or deep analysis to `general`.

## Apply the selected settings

For delegates use `target.providerInstanceId`, `target.model` and these `target.options`. Honor authorized overrides. Check inherited options and actual native settings.

| Provider | Effort key | Additional options for standard speed |
| --- | --- | --- |
| Codex | `reasoningEffort` | `{"serviceTier":"default"}` |
| Claude | `effort` | `{"ultracode":false}` |

For Claude omit `serviceTier`. Without a separate speed control, `ultracode: false` sets standard speed even if the lead has it on.

Skip routes with unknown speed settings or a risk of unauthorized premium modes.

Verify required subscriptions for the active account and instance via `plan` in `t3 usage limits` or equivalent evidence. Never redeem credits.

Before optional expansion, check notices and budget the batch plus remaining verification in each quota window. Defer if evidence is missing or predates a reset or substantial use. Shrink or defer batches that exceed a window.

## Track submissions

Record a fresh `clientRequestId` before each new submission where supported. Match each run to its worker, thread and any `taskId`, including follow-ups.

A lead error after a completion notice proves neither cause nor child outcome. [Reconcile](../coordination.md#reconcile-interruptions) before using reports or recovering replies.

## Recover a lost reply

Only for a local `delegate_task` transport loss before receiving a task ID, retry at most once with the **same `clientRequestId` and identical arguments in the same confirmed provider session**. The original may never have arrived. Starting must still be safe and authorized. A thread cannot confirm the session. If uncertain, do not replay.

Keep the original task, slot and owner. Never change the key, bypass approval or repeat failed work.
