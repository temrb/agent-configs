# Models

Edit this file to change models. No other file in the skill names one.

Tiers set workers only. The lead keeps its session's model, so [Full plans](full-job.md#run-a-full-job) have their own rule. Workers run on Codex, except for expert consults on Claude. The `intake` tier [refines requests](coordination.md#refine-the-request) in every domain. A domain guide assigns the others.

Checked 2026-12-31 against Artificial Analysis Intelligence Index v5.1.1, except intake, which was chosen for cost.

| Tier | Model | Effort | Fallback |
| --- | --- | --- | --- |
| intake | gpt-6-luna | high | gpt-6.2-sol, low |
| batch | gpt-6.1-terra | low | gpt-6.2-sol, low |
| scout | gpt-6.2-sol | low | gpt-6.3-astra, low |
| builder | gpt-6.3-astra | medium | gpt-6.2-sol, high |
| senior | gpt-6.3-astra | high | gpt-6.2-sol, max |
| expert | claude-opus-5-6 | high | gpt-6.3-astra, xhigh |

If a tier's model is unavailable, use its fallback when the host permits substitution and the budget allows it.

Raise scout to medium effort for call-path and dependency tracing.

Use expert for one question at a time, at most twice per Full job. Use the fallback without asking in three cases: outside Full jobs, once both consults are used, or if Claude quota is low or unknown.
