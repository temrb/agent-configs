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
    accDescr: Set up leads to the lead, who runs the job as Full or Lite, delegates to workers and ends with a finish check that reports each part as verified, unverified or held for the user.

    subgraph setup["Set up"]
        direction LR
        invoke["Invoke"] --> mode["Mode<br/>auto, plan, review<br/>or delivery"] --> size["Size<br/>Lite or Full"] --> refine["Check Prefine<br/>intake"] --> skills["Select<br/>skills"]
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

Green steps are review gates. Plan and review modes stop early and make no edits. A job that only reviews or looks something up has no level. A Lite job moves up to Full if a Full condition appears.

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

- **Level.** The lead picks [Lite or Full](SKILL.md#size-the-job) by what a mistake would cost and says why. Say “keep it lite” or “run it as Full” to choose.
- **Questions.** A job runs from request to report without waiting for you. The lead asks only when [it cannot settle something itself](references/coordination.md#settle-questions), and the report lists each choice it made and how to reverse it.
- **Intake.** With Prefine installed, each explicit invocation [refines the request once](references/coordination.md#refine-the-request), including a follow-up or review. The lead handles intake locally when delegation is restricted. Ordinary continuations do not repeat it. Your exact words always win.
- **Handoffs.** The lead puts one `Context` block in each assignment, answer and follow-up. On receipt, the lead pairs the original reply with a note about what it establishes for your goal. See a [debugging round trip](docs/installation.md#give-workers-project-context).
- **[Reconciliation](references/coordination.md#reconcile-interruptions).** On a host update or the next resume, the lead checks each affected action separately. It can correct a mistaken hold when the host confirms a local transport error. An unexplained flag holds affected work and a policy block stops it. Once clearance covers a new submission, the lead can automatically send the unchanged request once on the same route if the host confirms it never started and all other checks pass. Independent work continues. The skill cannot restart an offline lead.
- **Reviews.** **Review mode launches an independent reviewer by default** when authorized and available, which uses worker capacity and quota. Say “use only the lead” for a local review.
- **Full plans.** For a Full software job, the `senior` tier drafts the plan unless your session already runs that tier's model at that effort or higher. The lead checks and owns it.
- **Worktrees.** Start each Full job in its own worktree where the host supports it, for example with **New worktree** in T3 Code. It starts from committed code, so commit any edits the job needs first. The lead does not commit unless you or the project rules ask for it.
- **Job folder.** A Full job keeps its plan in an ignored [`.orchestration/` folder](references/full-job.md#keep-a-job-folder) and deletes it after a verified result. Before you settle a paused job's thread in T3 Code, check the worktree cleanup setting, because removing the worktree also deletes the plan.
- **Models.** Software roles name a tier, and [one file](references/models.md) maps tiers to models. Your own instructions come first, so **a model table there overrides that file**. T3 Code may also need [a standing instruction](docs/installation.md#allow-the-model-tiers-in-t3-code) before it allows the tiers.
- **Hosts.** [T3 Code](references/hosts/t3-code.md) controls dispatch in its sessions. Standalone Codex and Claude Code use [native workers](references/hosts/native.md). Standalone Claude Code suits consults and one-off questions, so the lead asks you to confirm before it edits there.
- **Limits.** The skill cannot override host restrictions, isolate workers or approve spending.

The skill is instructions plus one optional script, [jobcheck.py](scripts/jobcheck.py), which needs Python 3.11 or later. It records a Git checkout and later names what changed. It never changes the checkout, does not check ignored files and cannot say who made a change. Run it with `--help` for its limits. No database, local runtime or provider hooks are required.

## Change a model

Edit the tier's row and the checked date in [models.md](references/models.md). Run `python3 scripts/repo.py sync` and `python3 -B scripts/check.py` from the repository root, then try the change on one Lite job.

See the [skill contract](SKILL.md), [coordination guide](references/coordination.md), [Full job guide](references/full-job.md), [review guide](references/review.md), [software safeguards](references/domains/software-development.md), [evaluation procedure](docs/evaluation.md) and [job log](docs/job-log.md).
