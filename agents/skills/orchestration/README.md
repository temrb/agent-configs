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
    accDescr: Set up leads to the lead, who runs the job as Full or Lite, delegates to workers and ends with a finish check that reports done or unverified.

    subgraph setup["Set up"]
        direction LR
        invoke["Invoke"] --> mode["Mode<br/>auto, plan, review<br/>or delivery"] --> size["Size<br/>Lite or Full"] --> refine["Refine<br/>with Prefine"] --> skills["Select<br/>skills"]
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
    finish --> done["Done"]
    finish --> unverified["Unverified"]

    classDef zone fill:transparent,stroke:#8b949e
    classDef hub fill:#4338b8,stroke:#4338b8,color:#ffffff
    classDef gate fill:#0f766e,stroke:#0f766e,color:#ffffff
    class setup,full,lite,delegation zone
    class lead hub
    class planReview,finalReview,liteReview gate
```

Green steps are review gates. Plan and review modes stop early and make no edits. A Lite job moves up to Full if a Full condition appears.

| Loop | Limit | If it is still blocked |
| --- | --- | --- |
| [Review gate](references/coordination.md#review-independently) | Two rounds | A specialist decides once |
| [Failed check](references/coordination.md#track-work) | Three attempts, the last after an investigator finds the cause | The package is held |
| [Contradicted plan](references/coordination.md#handle-contradictions) | One replan per job | The affected part is held |

Held work is reported as **unverified**.

The rules behind each part:

- **Set up:** [scope and modes](SKILL.md#establish-scope), [sizing](SKILL.md#size-the-job), [Prefine intake](references/coordination.md#refine-the-request) and [skill selection](references/skill-selection.md)
- **Delegate:** [worker briefs](references/coordination.md#assign-work), [T3 Code](references/hosts/t3-code.md) and [native workers](references/hosts/native.md)
- **Full:** [planning and implementation](references/coordination.md#run-a-full-job)
- **Finish check:** [done or unverified](SKILL.md#finish)

## What to expect

- If the separate Prefine skill is available, each new job starts with one [intake worker](references/coordination.md#refine-the-request) that applies it to your request. Prefine writes for the lead's model and sees the worker models as reference. The lead plans with both versions, but your exact words and later amendments always win. Follow-ups, resumed jobs and local-only requests skip intake. If Prefine is missing or intake fails, the lead says so and continues from your original.
- The lead [selects relevant skills](references/skill-selection.md) for each outcome using your instructions, project guidance and available descriptions. No registry or extra installation is needed. For example, when reviewing a report, the lead can use a style guide for terminology and a separate checklist for missing sections without rewriting the report.
- Workers receive the rules, references and checks they need. If a worker cannot access required guidance, the lead supplies permitted content or identifies which work must wait.
- The lead sizes each job by consequence and says why. **Lite** covers contained work that is easy to undo. **Full** covers work with several phases or coordinated writers, or that would be costly to undo. A Full job has [one plan, a plan review, implementation and a final review](references/coordination.md#run-a-full-job), all led by the same agent. Say “keep it lite” or “run it as Full” to choose.
- A job runs from request to report without waiting for you. [Questions](references/coordination.md#settle-questions) go to the evidence, then a test, then a specialist. The lead asks you only when requirements conflict or when it needs permission, access or spending you have not given. A step that cannot be undone and reaches beyond the working branch, such as a production migration, is delivered ready for you to run. The report lists each choice made without you and how to reverse it.
- Start each Full job in its own worktree where the host supports it, for example with **New worktree** in T3 Code. A new worktree starts from committed code, so commit any edits the job needs first. The plan and decision log sit in an ignored `.orchestration/` folder in that checkout. The lead deletes the job's folder after a verified result and otherwise reports its path. Before you settle a paused job's thread in T3 Code, check the worktree cleanup setting, because removing the worktree also deletes the plan and decision log.
- Every loop has a limit. Each review gate gets two rounds, a failed check gets three attempts and a job gets one replan. Work that is still blocked is held and reported as **unverified**. Reviewers never edit the candidate.
- Planning returns a plan and open decisions. Review reports findings and coverage gaps. Neither mode edits the target. **Review launches an independent reviewer by default** when authorized and available, consuming worker capacity and quota. Say “use only the lead” for a local review.
- Software roles name a tier, and [one model file](references/models.md) maps each tier to a model, effort and fallback. The [software guide](references/domains/software-development.md#choose-software-workers) lists the roles and allows up to three writers, two reviewers and six workers in total. Your explicit instructions and standing preferences take precedence within host, privacy and budget limits. **A model table in your own instructions overrides the model file.** To use the file, replace that table with an instruction such as “Use the models and efforts in this file for delegated work” and its path.
- [T3 Code](references/hosts/t3-code.md) controls dispatch in its sessions. Standalone Codex and Claude Code can use [native workers](references/hosts/native.md), with their configured defaults when preferred settings are unavailable. Standalone Claude Code suits consults and one-off questions. Run Lite and Full jobs from Codex or T3 Code. If you start one in Claude Code, the lead asks you to confirm before it edits. The lead discloses substitutions and missing coverage. Invoking the skill cannot override host restrictions or approve extra spending.
- For delivery, the lead checks the actual result. Missing required evidence means **unverified**, even when every worker has finished.

The skill is instructions plus one optional script, [jobcheck.py](scripts/jobcheck.py). It uses the plan, the job folder and host task records, with no required database, local runtime or provider hooks. The script records a Git checkout and later names what changed, so the lead can confirm that a reviewer edited nothing, that a writer stayed inside its paths and that test results are current. It never changes the checkout and saves only names and hashes, to a file the lead chooses. It needs Python 3.11 or later. Without that, the lead makes the same checks by hand and says so. It does not check ignored files and cannot say who made a change. Run `python3 scripts/jobcheck.py --help` from the skill's folder for its limits. The host controls permissions and isolation. A resumed session may need a handoff and fresh host evidence.

## Change a model

Edit the tier's row and the checked date in [models.md](references/models.md). Run `python3 scripts/repo.py sync` and `python3 -B scripts/check.py` from the repository root, then try the change on one Lite job.

See the [skill contract](SKILL.md), [coordination guide](references/coordination.md), [software safeguards](references/domains/software-development.md), [evaluation procedure](docs/evaluation.md) and [job log](docs/job-log.md).
