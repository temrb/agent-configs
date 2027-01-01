# Orchestration

Use Orchestration to plan a task, get an independent review or coordinate work through delivery. The lead keeps the plan, protects shared changes and checks the combined result. Simple tasks can stay with the lead.

## Get started

Choose one [standalone installation](docs/installation.md) or the [Codex plugin](../../plugins/orchestration/README.md).

Start a new session. Ask in plain language or use `$orchestration` in standalone Codex, `$orchestration:orchestration` with the Codex plugin or `/orchestration` in Claude Code.

```text
Orchestrate a workshop agenda for the attached brief. Keep it local.
/orchestration --mode plan Fill the rollout gaps in my migration plan.
$orchestration --mode review Review this patch for regressions.
$orchestration --mode delivery Fix the parser and verify the integrated change.
```

All three forms accept the same optional `--mode`. Omit it or use `--mode auto` to infer where to stop. With no task after the invocation, the lead uses the previous task or attached plan. A plain review request or discussion of this skill alone leaves Orchestration inactive.

## How it works

```mermaid
flowchart TB
    accTitle: How Orchestration runs a job
    accDescr: The lead sizes plans and changes, handles reviews and checks without a level, coordinates workers and checks the result before reporting.

    subgraph setup["Set up"]
        direction LR
        invoke["Invoke"] --> mode["Mode<br/>auto, plan, review<br/>or delivery"] --> restore["Reconcile<br/>interruptions"] --> checkLead["Check lead<br/>in T3"] --> size["Size plans<br/>and changes"] --> refine["Check Prefine<br/>intake"] --> skills["Select<br/>skills"]
    end

    subgraph full["Full"]
        direction TB
        plan["Plan"] --> planReview{{"Plan review"}} --> implement["Implement"] --> finalReview{{"Final review"}}
    end

    subgraph lite["Lite"]
        direction TB
        checklist["Checklist or<br/>short plan"] --> work["Do the work"] --> liteReview{{"Review,<br/>if substantial"}}
    end

    subgraph delegation["Delegate"]
        direction TB
        host["Host route<br/>T3 Code or native"] --> brief["Worker brief"] --> worker["Worker"]
    end

    setup --> lead(("<b>Orchestration</b><br/>run by the lead"))
    lead --> full & lite
    lead --> unsized["Review, check<br/>or answer"] --> finish
    lead <-->|"brief out, report back"| delegation
    full & lite --> finish["Finish check"]
    finish --> verified["Verified"]
    finish --> unverified["Unverified"]
    finish --> held["Held for<br/>the user"]

    classDef zone fill:transparent,stroke:#8b949e
    classDef hub fill:#4338b8,stroke:#4338b8,color:#ffffff
    classDef gate fill:#0f766e,stroke:#0f766e,color:#ffffff
    class setup,full,lite,delegation zone
    class lead hub
    class planReview,finalReview,liteReview gate
```

Green steps are review gates. Plan and review modes stop early and make no edits. A job that only reviews, checks, looks something up or answers a question has no level. A Lite job moves up to Full if a Full condition appears.

| Loop | Limit | If it is still blocked |
| --- | --- | --- |
| [Review gate](references/review.md#limit-the-rounds) | Two rounds | A specialist decides once |
| [Failed check](references/coordination.md#correct-failed-checks) | Three attempts, the last after an investigator finds the cause | The package is held |
| [Contradicted plan](references/full-job.md#handle-contradictions) | One replan per job | The affected part is held |

Work stopped by one of these limits is reported as **unverified**. Work that only you can unblock, such as a production migration, is reported as **held for the user**.

The rules behind each part:

- **Set up:** [scope and modes](SKILL.md#establish-scope), [sizing](SKILL.md#size-the-job), [Prefine intake](references/coordination.md#refine-the-request) and [skill selection](references/skill-selection.md)
- **Delegate:** [worker briefs](references/coordination.md#assign-work), [T3 Code](references/hosts/t3-code.md) and [native workers](references/hosts/native.md)
- **Full:** [planning, the job folder and contradictions](references/full-job.md)
- **Review:** [briefs, findings and rounds](references/review.md)
- **Finish check:** [statuses and the final report](SKILL.md#finish)

## What to expect

The linked guides hold the rules. This section covers what you will notice and can control.

- **Lead.** In T3 Code the [lead model and effort](references/models.md#lead) take precedence over T3 defaults. You can override either for a job. For example, “use high effort for the lead” changes only effort. Choosing a reviewer or moving from Lite to Full leaves both lead settings alone. See [how the running turn is checked](docs/installation.md#t3-lead-selection).
- **Level.** For plans and changes, the lead picks [Lite or Full](SKILL.md#size-the-job) by what a mistake would cost and says why. Say “keep it lite” or “run it as Full” to choose.
- **Questions.** A job runs from request to report without waiting for you. The lead asks only when [it cannot settle something itself](references/coordination.md#settle-questions), and the report lists each choice it made and how to reverse it.
- **Intake.** With Prefine installed, each explicit invocation [refines the request once](references/coordination.md#refine-the-request), including a follow-up or review. The lead handles intake locally when delegation is restricted. Ordinary continuations do not repeat it. Your exact words always win.
- **Handoffs.** The lead puts one `Context` block in each assignment, answer and follow-up. On receipt, the lead pairs the original reply with a note about what it establishes for your goal. See a [debugging round trip](docs/installation.md#give-workers-project-context).
- **[Reconciliation](references/coordination.md#reconcile-interruptions).** On a host update or the next resume, the lead checks each affected action separately. It can correct a mistaken hold when the host confirms a local transport error. An unexplained flag holds affected work and a policy block stops it. Once clearance covers a new submission, the lead can automatically send the unchanged request once on the same route if the host confirms it never started and all other checks pass. Independent work continues. The skill cannot restart an offline lead.
- **Reviews.** **Review mode launches an independent reviewer by default** when authorized and available, which uses worker capacity and quota. Say “use only the lead” for a local review.
- **Full plans.** For a Full software job, the `senior` tier drafts the plan unless your session already runs that tier's model at that effort or higher. The lead checks and owns it.
- **Worktrees.** Start each Full job in its own worktree where the host supports it, for example with **New worktree** in T3 Code. It starts from committed code, so commit any edits the job needs first. The lead does not commit unless you or the project rules ask for it.
- **Job folder.** A Full job that edits files keeps its plan in an ignored [`.orchestration/` folder](references/full-job.md#keep-a-job-folder) when possible. The lead deletes it only after verification with nothing held. Plan-only and review-only jobs create no folder. Check T3's cleanup setting before settling a paused thread because removing the worktree also deletes the plan.
- **Workers.** [Worker tiers](references/models.md#workers) set models and efforts for delegated assignments. Your own instructions take precedence. T3 Code may need [a standing instruction](docs/installation.md#allow-the-model-tiers-in-t3-code) before it allows the tiers.
- **Hosts.** [T3 Code](references/hosts/t3-code.md) controls dispatch in its sessions. Standalone Codex and Claude Code use [native workers](references/hosts/native.md). Standalone Claude Code supports consultations and one-off questions. Its lead asks you to confirm before the first edit, even for local work.
- **Limits.** The skill cannot override host restrictions, isolate workers or approve spending.

The skill is instructions plus one optional script, [jobcheck.py](scripts/jobcheck.py), which needs Python 3.11 or later. It records a Git checkout and later names what changed. It never changes the checkout, does not check ignored files and cannot say who made a change. Run it with `--help` for its limits. No database, local runtime or provider hooks are required.

## Who gives a second opinion?

The current parent remains the lead. Lite, review-only and routine Full jobs use one reviewer when review is required. Full software jobs can [pair workers from different providers](references/domains/software-development.md#second-opinions). The lead does not count as a worker.

| Full software job | Workers | How the lead decides |
| --- | --- | --- |
| Checks cannot rule out a specific costly failure | Two independent reviewers | Wait for both outcomes, preserve the reports and verify findings. Complete primary coverage counts once. |
| A design question needs an expert | One consultant | Record a tentative choice privately, then compare it with the independent recommendation. |
| Viable architectures face conflicting constraints and costly reversal | Two independent consultants | Test disputed claims after both reports settle. Relay one objection for one reply only if the choice still hinges on it. Record the decision and dissent. |

The [Claude budget](references/models.md#claude-budget) covers all worker runs on that provider, including same-thread follow-ups. It carries across resumes and replans. If a [pair](references/domains/paired-opinions.md) falls short, the lead reports the gap. You can require both reports explicitly. Consultation advice gives no independent review credit.

## Change a model

Edit the lead choice or the relevant worker tier in [models.md](references/models.md). Update the checked date when reevaluating worker tiers. Run `python3 scripts/repo.py sync` and `python3 -B scripts/check.py` from the repository root, then try the change on one Lite job.

See the [skill contract](SKILL.md), [coordination guide](references/coordination.md), [Full job guide](references/full-job.md), [review guide](references/review.md), [software safeguards](references/domains/software-development.md), [evaluation procedure](docs/evaluation.md) and [job log](docs/job-log.md).
