# T3 Code

Apply the host's current instructions for routing, settings, limits and waiting. The lead coordinates [ownership, reviews and recovery](../coordination.md). T3 supplies worker identities, permissions and task status.

## Choose an eligible route

- Use a native child when the host directs it for same-provider work and the effective settings match the assignment. Check inherited history and workspace access. Use a fresh brief-only context when needed and supported.
- Use `delegate_task` for cross-provider work, background work, separate checkouts and other host-required cases. For reviews and re-checks, default to a fresh `delegate_task`. When the user wants the same reviewer, use `t3_thread_send` for a T3 delegate or the native follow-up tool for a native reviewer.
- If a native child would inherit the wrong settings, use `delegate_task` for explicit settings when the host allows it. Where T3 reserves this route for user-requested settings, the task or a standing user instruction must request them. A lookup on a different model solely because the software guide prefers it does not qualify. With no eligible route, report the gap.
- A T3 delegate receives the brief without parent history and normally shares the checkout. Local `isolation: "worktree"` starts at the parent commit and excludes uncommitted inputs. Supply the exact working inputs separately. A worktree alone cannot guarantee confidentiality.
- Before the first T3 dispatch, check `orchestrator_capabilities` for the provider instance, child support, models and options. Reuse the result according to host rules. Choose the tool role by activity. Use `design` for planning, `research` for investigation or consultation, `implementation` for writes, `review` for independent review and `general` for mechanical processing or deep analysis.

## Apply the selected settings

For a T3 delegate, set the resolved provider and model in `target.providerInstanceId` and `target.model`. Translate the resolved effort and speed into `target.options`. Use the table's additional options for standard speed. Preserve other explicitly authorized settings within host and spending limits. Omitted options can be inherited.

| Provider | Effort key | Additional options for standard speed |
| --- | --- | --- |
| Codex | `reasoningEffort` | `{"serviceTier":"default"}` |
| Claude | `effort` | `{"ultracode":false}` |

For Codex, verify the inherited tier if `serviceTier` cannot be set. For Claude without a separate speed control, explicitly setting `ultracode` to `false` counts as standard speed, even if the lead has it on. Omit `serviceTier` for Claude.

Check native children against the same effective settings using their own controls. Skip a route if it could enable an unauthorized premium mode or an available speed control has an unknown effective value. When T3 requires the user to choose an alternative, report the unavailable model and use only a user-authorized alternative.

When subscription backing is required, match the provider instance and active account to an entry in `t3 usage limits`. Check that its `plan` identifies a subscription. A model listing, another account's plan or remaining quota alone is insufficient. If the match or plan is unclear, obtain equivalent account evidence or skip the assignment. Never authorize extra spend or redeem credits.

For optional expansion, check the matching account's quota windows, notices and freshness, for example with `t3 usage limits`. Treat a reading older than a reset or substantial intervening use as unknown. Estimate the next batch plus remaining verification in each window's units. Shrink or defer optional work if headroom is insufficient and defer expansion if evidence is missing.

## Follow the task

Use a fresh `clientRequestId` for each new submission where supported. Record it before dispatch and associate the returned `taskId` with the worker and child run. A follow-up can start a new task in the same thread. Track it separately.

Follow the task's `next` instructions. When completion will wake the lead, do not poll. Continue independent work and end the turn when nothing else is ready. Use `task_cancel` for a T3 delegate. Confirm settlement against the current task and outstanding child work before releasing capacity or replacing a worker.

## Recover a lost reply

If a local `delegate_task` reply was lost before you got a task ID, you may retry once with the **same `clientRequestId` and identical arguments in the same confirmed provider session**. The assignment must still be authorized and safe to start because the first request may never have reached T3. Never replay after a session change or if the original session, key or arguments are uncertain. The same thread alone cannot establish continuity.

Keep one slot and one owner throughout. Track a returned task as the original assignment. Only definitive rejection of the original request releases the reservation without a task. If recovery is inconclusive, [retain ownership and report the gap](../coordination.md#track-work). Never use a new key to recover a lost reply or retry to poll a known task, bypass an approval or repeat a failed job.
