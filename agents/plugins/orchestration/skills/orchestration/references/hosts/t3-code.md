# T3 Code

Follow the current T3 instructions and tool descriptions. In the [brief](../coordination.md#assign-work), omit rules T3 already gives that worker.

## Prepare the assignment

- For delegates on the same provider, only the task or standing user instructions can request explicit settings.
- Name the workflow in the title when shareable. Put the [assignment context](../coordination.md#carry-context-across-handoffs) in `task` itself.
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

Record a fresh `clientRequestId` before each new submission where supported. Match the returned `taskId` to the worker and child run, including follow-ups in a reused thread.

A provider error after a completion notice on the lead's turn does not establish the child's outcome or the cause. [Confirm settlement](../coordination.md#track-work) and inspect the matching report before requesting another review.

## Recover a lost reply

If a local `delegate_task` reply was lost before you got a task ID, retry at most once with the **same `clientRequestId` and identical arguments in the same confirmed provider session**. The original may never have arrived. Retry only if it is still safe and authorized to start. The thread alone cannot confirm the session. If any detail is uncertain, do not replay.

Keep one slot and owner. Treat a recovered task as the original. If still uncertain, [retain ownership and report the gap](../coordination.md#track-work). Never recover with a new key or replay to bypass approval or repeat failed work.
