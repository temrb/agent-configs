# Models

## Lead

The T3 lead uses Codex `gpt-6.3-astra` at `xhigh` in every mode and level. For each field, explicit user choices for the lead win, task before standing instructions. T3 defaults never count as overrides. Keep the choice on resume unless the user changes it. Standalone leads keep their session settings.

## Workers

Tiers set workers only. The primary `expert` uses Claude. All other routes use Codex.

Checked 2027-01-01 against Artificial Analysis Intelligence Index v5.1.1. Intake favors cost.

| Tier | Model | Effort | Fallback |
| --- | --- | --- | --- |
| intake | gpt-6-luna | high | gpt-6.2-sol, low |
| batch | gpt-6.1-terra | low | gpt-6.2-sol, low |
| scout | gpt-6.2-sol | low | gpt-6.3-astra, low |
| builder | gpt-6.3-astra | medium | gpt-6.2-sol, high |
| senior | gpt-6.3-astra | high | gpt-6.2-sol, max |
| expert | claude-opus-5-6 | high | gpt-6.3-astra, xhigh |

Use permitted fallbacks for unavailable models. Raise scout to medium for call-path and dependency tracing.

## Claude budget

Check each batch. Default to Claude for `expert` only on Full jobs with known five-hour usage at or below 60%. If ineligible, use the permitted expert fallback for single consultations only.

Allow two Claude worker runs per Full job, including same-thread follow-ups. Only an exceptional Full architecture pair raises `expert` to `max`, once within those two.

Reserve each run and its effort in Status before dispatch. Count a run once even if it pauses for answers. Retain uncertain reservations. Restore budget only on proof the run never started. Settlement, resumption and replanning never reset usage.
