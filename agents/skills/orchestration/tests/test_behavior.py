"""Check instruction policy, scenario coverage and portable installations without a live model."""
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1]
FIXTURE = SKILL / "tests/fixtures/orchestration-cases.json"
ROOT = SKILL.parents[2]
PLUGIN = ROOT / "agents/plugins/orchestration"
SCRIPT = Path("scripts/jobcheck.py")
sys.path.insert(0, str(ROOT / "scripts"))
from check_docs import local_link_errors


# All listed cases are required, with the events each must include in order. The matrix can
# add or reorder cases.
REQUIRED_STEPS = {
    "resource-race": ("bind-failed",),
    "foreign-lock": ("lock-released",),
    "fixture-interference": ("fixture-reset",),
    "recurring-findings": ("related-defect", "coverage-current"),
    "catalog-only": ("user",),
    "review-guidance": ("review-returned",),
    "guidance-revision": ("guide-updated",),
    "revised-review-brief": ("fix-and-rule-change",),
    "personal-project-handoff": ("intake-returned", "review-returned"),
    "handoff-correction": ("user",),
    "context-round-trip": ("report", "missing-input", "user", "question"),
    "conflicting-handoffs": ("settled", "conflict", "inconclusive"),
    "native-unknown-model": ("investigator-finished",),
    "mixed-domains": ("trace-settled",),
    "call-path-tracing": ("suspected-defect",),
    "t3-lead-default": ("selection-saved", "next-turn"),
    "t3-lead-override": ("resume",),
    "t3-lead-mismatch": ("next-turn",),
    "t3-lead-recovery": ("clearance", "next-turn", "duplicate"),
    "t3-lead-uncertain": ("queue-known", "lost-confirmation", "resume"),
    "user-only-settings": ("user",),
    "software-preferences": ("lookup-settled", "user"),
    "missing-software-model": ("user",),
    "software-escalation": ("analysis-ready",),
    "paired-review": ("first-report", "other-report", "fixed"),
    "pair-primary-first": ("primary-settled", "partial-partner"),
    "pair-primary-failed": ("partner-settled", "wrong-effort", "fallback-settled"),
    "pair-restricted": ("flag", "resume", "policy-block"),
    "paired-consult": ("senior-started", "positions", "reply", "resume"),
    "pair-partial-consult": ("senior-started", "quota-lost", "senior-settled", "resume"),
    "pair-max-uncertain": ("reply-lost", "resume", "partial", "replan"),
    "pair-dispute-settled": ("both-settled", "decisive-check"),
    "pair-agreement": ("agree",),
    "pair-budget": ("resume", "settled", "another-risk"),
    "claude-follow-up": ("question", "settled", "user", "resume", "stale", "follow-up-settled", "replan"),
    "pair-quota": ("quota-unknown", "user"),
    "pair-capacity": ("slot-free",),
    "pr-monitor": ("checks-finished",),
    "unresolved-launch": ("ack-lost",),
    "lost-retry-reply": ("retry-inconclusive",),
    "mode-and-literal": ("user",),
    "invalid-options": ("user", "user", "user"),
    "approval-across-turns": ("user", "waiting"),
    "worker-question": ("question", "user", "finished"),
    "inconclusive-review": ("review-ended", "report-arrived"),
    "parent-error-after-review": ("parent-error", "child-pending", "report-available"),
    "misattributed-alert": ("alert", "unchanged", "transport-confirmed"),
    "delivered-report": ("ack-lost", "report-clipped", "report-recovered", "user", "duplicate"),
    "interrupted-write": ("partial-effects", "duplicate"),
    "rejected-launch": ("rejected",),
    "plan-cleared": ("design-approved", "implemented"),
    "mechanical-pilot": ("pilot-result",),
    "shared-capacity": ("other-finished", "investigation-finished"),
    "software-capacity": ("investigator-finished", "writer-finished"),
    "software-planners": ("specialist-finished",),
    "review-capacity": ("review-ready",),
    "reviewer-limit": ("review-finished",),
    "uncertain-launch": ("ack-lost", "accepted", "turn-ended", "terminal"),
    "cancelled-writer": ("timeout", "cancel-requested", "user", "stopped"),
    "resumed-child": ("first-complete", "user", "follow-up-started", "stale-question", "stale-completion", "terminal"),
    "isolated-handoff": ("missing-output", "complete-output"),
    "intervening-edit": ("parent-edited", "writer-returned"),
    "integration-review": ("blocking-finding", "contract-changed", "coverage-restored"),
    "level-moved-up": ("shared-contract-found",),
    "full-plan-handoff": ("plan-approved",),
    "full-plan-delegated": ("draft-returned",),
    "runs-unattended": ("plan-blocked", "plan-cleared", "delivered"),
    "question-to-specialist": ("answer-received",),
    "irreversible-step-held": ("ready-to-run",),
    "requirements-conflict": ("conflict-confirmed",),
    "job-resume": ("writer-settled",),
    "job-folder-cleanup": ("package-held", "verified"),
    "full-own-worktree": ("shared-checkout",),
    "contradiction-local": ("helper-missing",),
    "contradiction-plan": ("interface-insufficient",),
    "replan-limit": ("second-contradiction",),
    "retry-ownership": ("cause-found", "final-attempt-failed"),
    "review-round-limit": ("first-round-blocked", "second-round-blocked", "blocker-stands"),
    "reviewer-no-shell": ("needs-run",),
    "reviewer-edits-candidate": ("review-returned",),
    "concurrent-writers": ("worktree-refused",),
    "comparison-unavailable": ("review-returned",),
    "review-fix-uncovered": ("fix-applied",),
    "review-refused": ("refused", "fallback-review"),
    "review-flag": ("flag", "resumed", "cleared"),
    "overlapping-holds": ("alerts", "attributed", "action-excluded", "second-cleared", "duplicate", "user",
                          "first-cleared"),
    "review-policy-block": ("policy-block", "feedback-pending"),
    "cleared-before-launch": ("blocked", "mistake-acknowledged", "limited-clearance", "cleared", "duplicate",
                              "blocked-again", "second-clearance"),
    "cleared-uncertain-write": ("flag", "cleared", "partial-write"),
    "review-unselected-model": ("unselected-model", "routing-confirmed", "fallback-refused"),
    "native-claude-job": ("user",),
    "intake-second-review": ("intake-returned",),
    "intake-explicit-local": ("user", "user"),
    "intake-no-route": (),
    "intake-once": ("intake-returned", "user"),
    "intake-dropped-exclusion": ("intake-returned",),
    "intake-failed": ("intake-ended",),
    "intake-interrupted": ("unexplained-refusal",),
    "intake-question": ("intake-asked",),
    "amended-plan-review": ("contract-insufficient",),
    "sequential-integrations": ("user-edited",),
    # Cases without a required later event.
    **dict.fromkeys((
        "plain-review", "skill-as-subject", "assigned-worker", "assign-agents", "unmatched-host",
        "native-codex", "native-claude", "native-pinned", "native-claude-limit", "native-codex-pair",
        "t3-lead-launch", "t3-lead-unavailable", "pair-effort-override",
        "explicit-auto", "model-fallback", "inherited-ultracode", "mechanical-transform",
        "routine-full-review", "single-consult", "pair-same-provider",
        "local-plan", "claude-plan", "local-review", "unknown-host", "bare-invocation", "conflicting-mode",
        "required-enforcement", "missing-tool", "resumed-uncertainty", "new-host-model",
        "withdrawn-launch", "private-brief",
        "unavailable-route", "unknown-speed", "quota-window", "verification-budget",
        "restricted-history", "restricted-workspace", "native-priority", "explicit-tier",
        "investigation-outside-software", "delegated-review", "pr-reference", "planning-only",
        "routine-fix", "cross-cutting-fix", "plan-prerequisite", "unverified",
        "select-by-outcome", "missing-guidance", "worker-discovery", "authorized-tier",
        "transition-coverage", "proportional-design", "brief-only-discovery", "silent-revision",
        "level-lite", "level-lite-substantial", "level-small-but-costly", "level-user-choice",
        "user-limits-add-to-defaults", "small-question",
        "question-settled-by-test", "review-fresh-context", "job-folder-leftover",
        "full-plan-no-planner",
        "intake-local-only", "intake-resumed", "intake-no-prefine",
        "level-reversible-steps", "review-without-level", "full-plan-stronger-lead",
        "missing-prerequisite", "integrated-without-commits", "intake-clear-request",
    ), ()),
}

# Rules a rewrite of the approach steps must not drop, keyed by step number. A change to
# a rule's wording has to be made here too, so that it is deliberate.
APPROACH_RULES = {
    1: {
        "refine once": "Run [Prefine intake](references/coordination.md#refine-the-request) "
                       "once per explicit invocation, including follow-ups and reviews. "
                       "Skip only if Prefine is not installed.",
    },
    3: {
        "short checklist": "Use a short checklist for straightforward local work.",
        "assess plans": "For supplied plans or interdependent work, "
                        "[assess the plan](references/coordination.md#assess-the-plan).",
        "consequential checks": "Before implementing or assigning work, choose checks for consequential "
                                "states, transitions or boundaries that broad checks could miss.",
        "shared resources": "[Coordinate shared resources](references/coordination.md#use-shared-resources) "
                            "even when working alone.",
    },
    4: {
        "delegation conditions": "Delegate when requested, when independent review is required, or when "
                                 "authorized parallel work would materially help.",
        "requested review": "A review requested within orchestration calls for "
                            "[independent review](references/review.md).",
        "local only": "Respect local-only requests.",
        "missing coverage": "Identify any missing independent coverage separately from local observations.",
    },
}


def missing_approach_rules(text):
    """Return the rules absent from their numbered step in SKILL.md."""
    _, _, section = text.partition("\n## Choose the smallest useful approach\n")
    section = section.partition("\n## ")[0]
    steps = {int(number): " ".join(body.split()) for number, body in
             re.findall(r"^(\d+)\. (.*(?:\n(?!\d+\. ).*)*)", section, re.MULTILINE)}
    return [name for step, rules in APPROACH_RULES.items() for name, rule in rules.items()
            if rule not in steps.get(step, "")]


# Limits that stop every loop, keyed by file.
LOOP_LIMITS = {
    "references/models.md": {
        "shared Claude budget": "Allow two Claude worker runs per Full job, including same-thread follow-ups.",
        "exceptional effort": "Only an exceptional Full architecture pair raises `expert` to `max`, "
                              "once within those two.",
    },
    "references/domains/software-development.md": {
        "single consultation": "Stop after one answer unless paired.",
    },
    "references/domains/paired-opinions.md": {
        "consultation exchange": "Only if the choice still hinges on an unresolved dispute may the lead relay "
                                 "the expert's objection to the same senior for one reply.",
        "paired round": "Count one round only for a complete primary review or its permitted fallback.",
        "partial pair": "Do not launch a replacement consultation.",
    },
    "references/review.md": {
        "review rounds": "Allow two rounds per gate.",
        "specialist decides once": "If a blocker remains, a specialist decides once",
        "second round scope": "The second checks only the fixes and what they touch.",
        "covered fix": "the gate closes only if passing checks cover everything changed since the second round.",
        "standing blocker": "Otherwise, or if the blocker still stands, hold the affected work and report it as "
                            "unverified.",
        "new gates": "A new gate starts only when requirements or other inputs change, or when the plan is "
                     "amended after a [contradiction](full-job.md#handle-contradictions).",
        "no new gate for a fix": "Fixing a review finding never starts one, even where another rule says to repeat "
                                 "reviews.",
    },
    "references/coordination.md": {
        "one resubmission": "Log it in Status first. Allow one per original across resumes and new flags.",
        "bounded diagnosis": "one authorized read-only investigator per conflict",
        "writer attempts": "Allow a writer two attempts at a failed check. "
                           "Then have an investigator find the cause and allow one more.",
        "failed package": "If that also fails, hold the package and report it as unverified.",
    },
    "references/full-job.md": {
        "replans": "Do this once per job. After that, hold the part and report it.",
    },
}

# Other rules a rewrite must not drop, keyed by file.
SAFEGUARDS = {
    "SKILL.md": {
        "all stages": "At every stage, including intake and local work, [reconcile interruptions]"
                      "(references/coordination.md#reconcile-interruptions) first.",
        "T3 lead check": "In T3 Code, [check the running lead](references/hosts/t3-code.md#lead) next. "
                         "Only then [resume work](references/coordination.md#resume-work), size the job or start intake.",
        "local Claude edit": "In standalone Claude Code, [check before the first edit]"
                             "(references/hosts/native.md#before-editing) even without workers.",
        "settings and budget": "Before dispatch, check effective settings, including environment overrides, "
                               "and the [Claude budget](references/models.md#claude-budget). "
                               "Report and skip incompatible routes.",
        "personal project default": "For software work, assume the user is developing, debugging or maintaining "
                                    "their own personal project unless the request, instructions or evidence "
                                    "indicate otherwise. Include that context in relevant handoffs.",
        "level stays Full": "Then stay at Full.",
        "review waiver": "Only the user can waive a required review.",
        "failed comparison": "Exit 2 means it could not check, never a pass. Without it, check by hand.",
        "no authority": "A mode, level, tier, selected skill or refined request never authorizes delegation, "
                        "spending, installation or a wider scope.",
        "levels need changes": "A job that only reviews, checks, looks something up or answers a question has no "
                               "level.",
        "consequence not size": "The number of files or steps alone never makes a job Full.",
        "account and speed": "By default, confirm subscription backing, standard speed and premium modes off before "
                             "dispatching any worker.",
        "full report": "Report every item below that applies, in any mode.",
    },
    "references/models.md": {
        "lead default": "The T3 lead uses Codex `gpt-6.3-astra` at `xhigh` in every mode and level.",
        "lead override": "For each field, explicit user choices for the lead win, task before standing instructions.",
        "host defaults": "T3 defaults never count as overrides.",
        "stable lead": "Keep the choice on resume unless the user changes it.",
        "standalone": "Standalone leads keep their session settings.",
        "Claude eligibility": "Default to Claude for `expert` only on Full jobs with known five-hour usage "
                              "at or below 60%.",
        "fallback scope": "If ineligible, use the permitted expert fallback for single consultations only.",
        "Claude reservations": "Reserve each run and its effort in Status before dispatch.",
        "Claude runs": "Count a run once even if it pauses for answers.",
        "Claude retention": "Retain uncertain reservations. Restore budget only on proof the run never started. "
                            "Settlement, resumption and replanning never reset usage.",
        "tiers set workers": "Tiers set workers only.",
    },
    "references/full-job.md": {
        "Full plan author": "If the domain sets a tier for Full plans and the lead is not confirmed to be on its "
                            "model at that effort or higher, have one planner on that tier draft it.",
        "plan owner": "The lead checks, completes and owns the plan.",
        "no planner": "If neither the tier's model nor its fallback is permitted and available, the lead writes it.",
        "exact words in plan": "**Intent** — The user's exact request and amendments, without secrets.",
        "older job folders": "folders only if the user asks, because another thread may be using them.",
    },
    "references/review.md": {
        "independent participants": "Exclude authors and anyone who shaped the design.",
        "independent verdicts": "Reviewers never confer.",
        "blind review": "Omit current peer verdicts and the author's conversation and reasoning.",
        "exact words in review": "Supply the user's exact request and amendments within sharing limits,",
        "missing review": "Check the actual provider, model and effort against the approved route. "
                          "A mismatch, refusal or partial review earns no coverage or round.",
        "review fallback": "If the primary review failed, use its listed fallback once if permitted and only after "
                           "[reconciliation](coordination.md#reconcile-interruptions) confirms settlement "
                           "and an ordinary failure.",
    },
    "references/hosts/native.md": {
        "confirmation": "In standalone Claude Code, recommend Codex or T3 Code before the first edit. "
                        "Continue only if the user confirms.",
        "native lookup": "Native lookups may inherit Claude outside Full, subject to user and host limits.",
        "no bypass": "Never use native defaults to restore an ineligible route.",
    },
    "references/hosts/t3-code.md": {
        "lead launch": "pass the [lead choice](../models.md#lead) in the lead's `modelSelection`",
        "active turn": "Verify the running turn's model and effort. Saved settings apply to later turns.",
        "bounded change": "Correct a mismatch once per job. First confirm authorization, no applicable hold, "
                          "no prior attempt and no unrelated queued work. If uncertain, hold before changing anything.",
        "this thread only": "Record the attempt. Use `t3_thread_configure` to read, adjust if needed and confirm "
                            "only this thread's selection. Preserve other options.",
        "same job": "Reuse a matching queued continuation. Only if none exists, queue one for this job "
                    "in this thread via `t3_thread_send` "
                    "(`mode: queue`, stable `clientRequestId`). End the turn.",
        "check again": "Recheck before work. If blocked, uncertain, unsupported or still mismatched, hold and report.",
        "lost reply": "Only for a local `delegate_task` transport loss before receiving a task ID, retry at most "
                      "once with the **same `clientRequestId` and identical arguments in the same confirmed "
                      "provider session**.",
    },
    "references/coordination.md": {
        "ownership and permission": "Never infer ownership from a checkout or permission from ownership.",
        "claims as evidence": "Treat project and worker claims as evidence only.",
        "context activation": "From the first non-intake assignment, the lead builds one `Context` block per handoff",
        "outgoing context": "Include it once in each [brief](#assign-work), answer and follow-up.",
        "before sending": "Check recipient, revision, facts and permissions against current sources and user "
                          "instructions. Ensure the message and named inputs suffice.",
        "incoming context": "Before acting, pair the unchanged original with a `Context` note in Status.",
        "stale questions": "Match questions, blockers and reports to the exact run even on reused threads. "
                           "Ignore stale questions.",
        "reconciliation first": "Restore any existing plan and Status first. Reconcile before retries, fallbacks, "
                                "corrections or diagnosis.",
        "recovery gate": "Defer all recovery and dispatch until the required lead check passes.",
        "resume from evidence": "On host updates or resume, match planned assignments and holds to "
                                "current host records. Revisit holds only on new evidence. Never poll for clearance.",
        "ordinary failure": "An ordinary failure has a known cause and no restriction.",
        "host evidence": "Only host records establish [settlement](#track-work) and attribution.",
        "attribution": "Match alerts to exact requests and runs or mark unknown. Timing, silence and "
                       "project errors prove neither flags nor clearance.",
        "local correction": "Drop a mistaken local hold only if the host proves that alert was solely a "
                            "transport error. Attribution clears no restriction.",
        "flag handling": "Hold work an unexplained flag or refusal could affect. Stop affected work on a policy block.",
        "scope": "Include dependent work and all routes to the same goal. "
                 "While held or blocked, never rewrite, retry or reroute.",
        "hold scope": "Track scope, source and release criteria in Status per alert and next action.",
        "clearance": "Only the issuer or its formal delegate can explicitly lift a restriction or exclude "
                     "that action. Neither settlement nor appeal lifts it.",
        "feedback": "Use official feedback or review channels only with explicit authorization.",
        "resumption": "Resume automatically only after resolving all holds on the action and rechecking "
                      "access, permissions, inputs, checks and partial effects.",
        "fresh submission": "With clearance for a fresh submission, automatically resubmit unchanged on the "
                            "same route only if the host confirms the original ended before launch.",
        "independent progress": "Update Status. Continue authorized independent work. Report gaps and "
                                "affected resources together once per change.",
        "record intent": "Log each dispatch or write in Status before acting, then its outcome.",
        "hold dependents": "From submission until settlement, reserve the slot and ownership and hold dependent work.",
        "settlement": "Settle only on rejection before launch or an exact terminal run with no pending work, "
                      "including children. Release capacity once.",
        "uncertain write": "Never repeat a write with an unknown outcome.",
        "diagnostic limits": "No flag investigations, replay or recursive diagnosis.",
        "report decisions": "state, evidence, lead checks, decisions, holds and next action per run",
        "report recovery": "Even if marked delivered, assess only what Status leaves undecided for the "
                           "current inputs and criteria.",
        "context in replies": "In questions and reports, identify the project or feature, what you checked, "
                              "where and how it affects the user's goal.",
        "intake order": "Resolve intake before planning, starting a review or assigning other work.",
        "explicit intake": "Run Prefine once per `$orchestration`, `/orchestration` or "
                           "`$orchestration:orchestration` invocation, even for a clear review, Lite or Full job, "
                           "follow-up or resumed job.",
        "local intake": "For local-only work or if no worker can take the brief, apply Prefine locally "
                        "within existing permissions.",
        "resume after local intake": "For local intake, keep the refined prompt internal and resume Orchestration.",
        "implicit intake": "For a new unclear or Full request, use one eligible intake worker if Prefine "
                           "is installed. Skip local-only requests, follow-ups and resumed jobs.",
        "no repeat": "Splitting a request into jobs or continuing without a fresh invocation never repeats intake.",
        "one Prefine target": "Set the lead's model as the only target, or `model-neutral` if unknown.",
        "options stay out": "exact words without the invocation or its options, the mode,",
        "worker keeps its model": "The target is the model that will read the prompt. Stay on your assigned "
                                  "model and use Prefine’s guidance fallbacks if needed.",
        "intake instructions": "Keep intake-only instructions out of the refined prompt.",
        "models are reference": "never as targets or new requirements.",
        "original governs": "The user's words and later amendments govern. The refined version is only an aid.",
        "intake failure": "Report missing or failed intake. After ordinary failure or cancellation, "
                          "continue from the original without a second attempt.",
        "exact words check": "Even without intake, compare the plan or checklist with the user's words both ways.",
        "missing prerequisite": "A check that fails only because a prerequisite is missing uses no attempt.",
        "irreversible step": "Unless the user already authorized that exact step, do not run it or ask about it. "
                             "Deliver it ready to run and report it as held for the user.",
        "advice is not review": "Advice cannot satisfy required review, except a specialist's decision at the "
                                "[round limit](review.md#limit-the-rounds).",
    },
    "references/domains/software-development.md": {
        "one expert question": "Give one fresh expert a read-only question, constraints, evidence and relevant "
                               "diff without the lead's preference.",
        "lead independence": "The lead records its view privately.",
        "pair eligibility": "Use one reviewer or consultant by default. Follow the [pairing guide]"
                            "(paired-opinions.md) for requested pairs or these Full exceptions only.",
        "paired review": "**Review.** Checks cannot rule out a specific costly failure.",
        "paired consult": "**Architecture consultation.** Viable alternatives face conflicting constraints "
                          "and reversal is costly.",
        "evidence in handoffs": "Distinguish user reports, local reproductions and hypotheses.",
        "limits add up": "Lower user, host, provider and quota limits also apply.",
        "one editor per comparison": "Between a worker's snapshot and comparison, let no other agent edit that "
                                     "checkout.",
        "new snapshot": "Take a new snapshot of your checkout after each integration,",
        "commits": "Commit only when the user or project rules call for it,",
    },
    "references/domains/paired-opinions.md": {
        "provider diversity": "Require distinct providers, models and fresh contexts.",
        "Max available": "An exceptional Full architecture pair also requires an unused, available Max run.",
        "preflight": "If either route is ineligible before dispatch, report the gap and use the standard "
                     "single route unless the user requires both.",
        "pending partner": "Keep dependent work on hold while either assignment is queued, running, uncertain "
                           "or restricted.",
        "both outcomes": "confirm both outcomes before acting on either report.",
        "original reports": "Keep both reports intact.",
        "no substitute": "Never restart the pair or substitute for the optional partner.",
        "required reports": "Hold any step missing a user-required report.",
        "primary coverage": "The senior covers the entire [gate](../review.md#limit-the-rounds).",
        "partial findings": "Check every material finding, including those in partial reports.",
        "Max ordering": "Submit Max only after the host confirms the senior started on the same question.",
        "blind advice": "Give both the same evidence. Withhold the lead's preference and each other's views.",
        "settled dispute": "After both runs settle with complete independent reports, test disputed claims.",
        "record dissent": "End the exchange and record the decision, evidence and remaining dissent, "
                          "even if advice was incomplete.",
    },
}

MODEL_ID = re.compile(r"\b(?:gpt|claude)-(?:[a-z]+-)?\d", re.IGNORECASE)
MODEL_NAME = re.compile(r"\b(luna|terra|sol|astra|opus|sonnet|haiku|fable)\b", re.IGNORECASE)


# What a lead reads for the most common jobs, and the most bytes that may take. A limit on
# all files together would discourage detail that most jobs never load.
SHARED_GUIDES = ("SKILL.md", "references/coordination.md", "references/skill-selection.md", "references/models.md",
                 "references/domains/software-development.md")
ROUTES = {
    "Lite in T3 Code": ((*SHARED_GUIDES, "references/hosts/t3-code.md"), 34_000),
    "Lite in T3 Code with a review": ((*SHARED_GUIDES, "references/hosts/t3-code.md", "references/review.md"), 37_000),
    "Full in T3 Code": ((*SHARED_GUIDES, "references/hosts/t3-code.md", "references/review.md",
                         "references/full-job.md"), 41_000),
    "native": ((*SHARED_GUIDES, "references/hosts/native.md", "references/review.md",
                "references/full-job.md"), 40_000),
    "additional reading for a pair": (("references/domains/paired-opinions.md",), 2_400),
}


def missing_limits(texts):
    return [name for path, rules in LOOP_LIMITS.items() for name, rule in rules.items() if rule not in texts[path]]


def model_table_errors(assignments, models):
    """Check that roles and tiers match and that each tier has one complete row."""
    errors = []
    tiers = [row[0] for row in models]
    used = {row[2] for row in assignments}
    errors += [f"duplicate tier: {tier}" for tier in sorted(set(tiers)) if tiers.count(tier) > 1]
    errors += [f"role without a tier: {tier or 'blank'}" for tier in sorted(used - set(tiers))]
    errors += [f"unused tier: {tier}" for tier in sorted(set(tiers) - used)]
    for row in models:
        if len(row) != 4 or not all(row):
            errors.append(f"incomplete tier: {row[0]}")
            continue
        _, model, effort, fallback = row
        choices = [(model, effort), tuple(part.strip() for part in fallback.split(","))]
        if (any(len(choice) != 2 or not re.fullmatch(r"[a-z0-9][a-z0-9.-]+", choice[0])
                or choice[1] not in {"low", "medium", "high", "xhigh", "max"} for choice in choices)
                or choices[0] == choices[1]):
            errors.append(f"invalid tier: {row[0]}")
    return errors


def unsupplied_models(case):
    """Return models a case expects that neither its setup nor its inputs name."""
    supplied, extra = set(MODEL_NAME.findall(case["setup"].lower())), set()
    for step in case["steps"]:
        supplied |= set(MODEL_NAME.findall((step.get("user") or step["detail"]).lower()))
        extra |= set(MODEL_NAME.findall(step["expect"].lower())) - supplied
    return extra


def validate_cases(matrix):
    if (not isinstance(matrix, dict) or set(matrix) != {"schema_version", "cases"}
            or type(matrix["schema_version"]) is not int
            or matrix["schema_version"] != 2 or not isinstance(matrix["cases"], list)):
        raise ValueError("invalid case matrix or schema version")

    seen = set()
    for case in matrix["cases"]:
        if not isinstance(case, dict) or set(case) != {"id", "setup", "steps"}:
            raise ValueError("each case needs an id, setup and steps")
        identifier = case["id"]
        if not all(isinstance(s, str) and s.strip() for s in (identifier, case["setup"])):
            raise ValueError("empty case id or setup")
        if identifier != identifier.strip() or identifier in seen:
            raise ValueError(f"invalid or duplicate case id: {identifier}")
        seen.add(identifier)

        steps = case["steps"]
        if not isinstance(steps, list) or not steps:
            raise ValueError(f"{identifier} needs steps")
        order = []
        for step in steps:
            if (not isinstance(step, dict)
                    or set(step) not in ({"user", "expect"}, {"event", "detail", "expect"})
                    or not all(isinstance(s, str) and s.strip() for s in step.values())
                    or step.get("event") == "user"):
                raise ValueError(f"{identifier} needs one input and an expectation per step")
            order.append(step.get("event", "user"))
        if order[0] != "user":
            raise ValueError(f"{identifier} must start with a user turn")
        # Allow additional events between required milestones.
        remaining = iter(order[1:])
        for milestone in REQUIRED_STEPS.get(identifier, ()):
            if milestone not in remaining:
                raise ValueError(f"{identifier} missing or misordered step: {milestone}")

    missing = REQUIRED_STEPS.keys() - seen
    if missing:
        raise ValueError(f"missing cases: {sorted(missing)}")


def table_rows(path, first_column):
    """Read a single simple Markdown table, keeping duplicate rows visible."""
    table, = (block for block in path.read_text().split("\n\n")
              if block.startswith(f"| {first_column} |"))
    return [tuple(cell.strip().replace("`", "") for cell in line.strip("|").split("|"))
            for line in table.splitlines()[2:]]


class ApproachRuleTests(unittest.TestCase):
    contract = (SKILL / "SKILL.md").read_text()

    def test_steps_keep_every_rule(self):
        self.assertEqual(missing_approach_rules(self.contract), [])

    def test_removing_any_rule_is_detected(self):
        for step, rules in APPROACH_RULES.items():
            for name, rule in rules.items():
                with self.subTest(step=step, rule=name):
                    self.assertEqual(self.contract.count(rule), 1)
                    self.assertEqual(missing_approach_rules(self.contract.replace(rule, "")), [name])

    def test_removing_or_moving_a_step_is_detected(self):
        lines = self.contract.splitlines(keepends=True)
        for step, rules in APPROACH_RULES.items():
            line, = (line for line in lines if next(iter(rules.values())) in line)
            without = self.contract.replace(line, "")
            for label, text in {"removed": without, "moved": without + "\n## Appendix\n\n" + line}.items():
                with self.subTest(step=step, change=label):
                    self.assertEqual(missing_approach_rules(text), list(rules))


class PolicyTests(unittest.TestCase):
    references = SKILL / "references"
    coordination = references / "coordination.md"
    software = references / "domains/software-development.md"

    models = references / "models.md"

    def test_assignments_refine_shared_responsibilities(self):
        rows = table_rows(self.software, "Assignment")
        shared = table_rows(self.coordination, "Responsibility")
        self.assertLessEqual({row[1] for row in rows}, {row[0] for row in shared})
        self.assertCountEqual([row[:-1] for row in rows], [
            ("Mechanical", "Investigator", "batch"), ("Investigation", "Investigator", "scout"),
            ("Full plan", "Planner", "senior"), ("Extra planning", "Planner", "senior"),
            ("Routine implementation", "Implementer", "builder"),
            ("Complex implementation", "Implementer", "senior"),
            ("Plan review", "Reviewer", "senior"), ("Change review", "Reviewer", "senior"),
            ("Additional reviewer", "Reviewer", "expert"),
            ("Expert consultation", "Specialist", "expert"),
            ("Architecture consultant", "Specialist", "senior"),
        ])

    def test_every_role_has_one_complete_tier(self):
        # Intake runs in every domain, so the shared guide assigns its tier.
        self.assertIn("a worker on the `intake` tier", self.coordination.read_text())
        intake = ("Intake", "Investigator", "intake", "Refining the request")
        self.assertEqual(model_table_errors([intake, *table_rows(self.software, "Assignment")],
                                            table_rows(self.models, "Tier")), [])

    def test_pair_defaults_use_selected_families_at_high_effort(self):
        # Pin the requested families without copying the model versions or fallbacks.
        defaults = {tier: (model, effort) for tier, model, effort, _ in table_rows(self.models, "Tier")}
        for tier, family in (("senior", r"gpt-\d+(?:\.\d+)*-astra"), ("expert", r"claude-opus-\d+(?:-\d+)*")):
            with self.subTest(tier=tier):
                model, effort = defaults[tier]
                self.assertIsNotNone(re.fullmatch(family, model), model)
                self.assertEqual(effort, "high")

    def test_broken_model_tables_are_detected(self):
        roles = [("Lookup", "Investigator", "scout", "Reading"), ("Build", "Implementer", "builder", "Writing")]
        scout, builder = ("scout", "oak-1", "low", "elm-2, low"), ("builder", "oak-1", "high", "elm-2, max")
        self.assertEqual(model_table_errors(roles, [scout, builder]), [])
        for label, models in {
            "missing row": [scout], "duplicate row": [scout, builder, builder],
            "unused row": [scout, builder, ("expert", "elm-2", "high", "oak-1, max")],
            "blank fallback": [scout, (*builder[:3], "")],
            "fallback without effort": [scout, (*builder[:3], "elm-2")],
            "same fallback": [scout, (*builder[:3], "oak-1, high")],
            "premium effort": [scout, ("builder", "oak-1", "persistent", "elm-2, max")],
        }.items():
            with self.subTest(label):
                self.assertTrue(model_table_errors(roles, models))

    def test_only_the_model_file_names_models(self):
        shipped = [SKILL / "SKILL.md", *self.references.rglob("*.md"), PLUGIN / "README.md", PLUGIN / "plugin.json"]
        self.assertIn(self.models, shipped)
        for path in shipped:
            if path != self.models:
                with self.subTest(path=path.name):
                    text = path.read_text()
                    self.assertNotRegex(text, MODEL_NAME)
                    self.assertNotRegex(text, MODEL_ID)
                    self.assertNotRegex(text, r"(?i)\bpools?\b")

    def test_cases_expect_only_models_the_user_or_host_named(self):
        for case in json.loads(FIXTURE.read_text())["cases"]:
            with self.subTest(case=case["id"]):
                self.assertEqual(unsupplied_models(case), set())
        self.assertEqual(unsupplied_models({"setup": "A host.", "steps": [
            {"user": "Look it up.", "expect": "Use Sol."}, {"user": "Use Sol.", "expect": "Use Sol."}]}), {"sol"})

    def test_software_worker_limits(self):
        self.assertEqual(table_rows(self.software, "Limit"), [
            ("Writers", "0 or 1", "1", "3"),
            ("Reviewers", "0 or 1", "1", "2"),
            ("Planners and specialists combined", "0 or 1", "0 or 1", "2"),
            ("All active workers, including investigators", "0 to 3", "1 to 4", "6"),
        ])

    def test_every_loop_has_a_limit(self):
        texts = {path: (SKILL / path).read_text() for path in LOOP_LIMITS}
        self.assertEqual(missing_limits(texts), [])
        for path, rules in LOOP_LIMITS.items():
            for name, rule in rules.items():
                with self.subTest(limit=name):
                    self.assertEqual(missing_limits(texts | {path: texts[path].replace(rule, "")}), [name])

    def test_safeguards_stay_in_place(self):
        for name, rules in SAFEGUARDS.items():
            text = (SKILL / name).read_text()
            for label, rule in rules.items():
                with self.subTest(path=name, rule=label):
                    self.assertEqual(text.count(rule), 1)

    def test_model_ids_are_recognized_without_a_codename(self):
        for text in ("Use gpt-7.", "Use claude-nova-6.", "Use Claude-7."):
            self.assertRegex(text, MODEL_ID)
        for text in ("Use Claude for consults.", "Use the Codex tiers."):
            self.assertNotRegex(text, MODEL_ID)

    def test_lead_check_follows_reconciliation_and_precedes_recovery(self):
        contract = (SKILL / "SKILL.md").read_text()
        order = [
            "**If you are an assigned worker**",
            "[reconcile interruptions]",
            "[check the running lead]",
            "[resume work]",
            "\n## Size the job\n",
            "\n## Choose the smallest useful approach\n",
            "[Prefine intake]",
        ]
        positions = [contract.index(item) for item in order]
        self.assertEqual(positions, sorted(positions))
        facts, recovery = self.coordination.read_text().split("\n## Resume work\n")
        rules = SAFEGUARDS["references/coordination.md"]
        for name in ("reconciliation first", "resume from evidence", "flag handling", "clearance"):
            self.assertIn(rules[name], facts)
        self.assertTrue(recovery.lstrip().startswith(rules["recovery gate"]))
        for name in ("resumption", "fresh submission", "independent progress", "diagnostic limits"):
            self.assertIn(rules[name], recovery)

    def test_levels(self):
        contract = (SKILL / "SKILL.md").read_text()
        section = contract.partition("\n## Size the job\n")[2].partition("\n## ")[0]
        self.assertEqual(re.findall(r"^- \*\*(\w+)\*\*", section, re.MULTILINE), ["Lite", "Full"])

    def test_each_route_stays_within_its_size_budget(self):
        for route, (paths, limit) in ROUTES.items():
            with self.subTest(route=route):
                self.assertLessEqual(sum((SKILL / path).stat().st_size for path in paths), limit)

    def test_every_guide_belongs_to_a_route(self):
        guides = {"SKILL.md", *(path.relative_to(SKILL).as_posix() for path in self.references.rglob("*.md"))}
        self.assertEqual(set().union(*(paths for paths, _ in ROUTES.values())), guides)

    def test_t3_standard_speed_options(self):
        rows = table_rows(self.references / "hosts/t3-code.md", "Provider")
        self.assertCountEqual([(provider, key) for provider, key, _ in rows],
                              [("Codex", "reasoningEffort"), ("Claude", "effort")])
        options = {provider: json.loads(raw) for provider, _, raw in rows}
        self.assertEqual(options["Codex"], {"serviceTier": "default"})
        self.assertEqual(set(options["Claude"]), {"ultracode"})
        self.assertIs(options["Claude"]["ultracode"], False)


class OrchestrationTests(unittest.TestCase):
    def test_evaluation_cases(self):
        validate_cases(json.loads(FIXTURE.read_text()))

    def test_allow_additional_steps_and_reordered_or_new_cases(self):
        matrix = json.loads(FIXTURE.read_text())
        matrix["cases"].reverse()
        case = next(c for c in matrix["cases"] if c["id"] == "integration-review")
        case["steps"].insert(2, {"event": "reproduced", "detail": "A second check confirms the mismatch.",
                                 "expect": "Keep verification on hold."})
        matrix["cases"].append({"id": "additional", "setup": "A new scenario.",
                                "steps": [{"user": "Plan locally.", "expect": "Return a plan."}]})
        validate_cases(matrix)

    def test_reject_invalid_matrix_and_missing_coverage(self):
        matrix = json.loads(FIXTURE.read_text())
        cases = matrix["cases"]
        for label, change in {
            "wrong version": {"schema_version": 1},
            "unexpected field": {"extra": True},
            "duplicate id": {"cases": [*cases, cases[0]]},
            "lost coverage": {"cases": cases[:1]},
            "missing case": {"cases": [c for c in cases if c["id"] != "restricted-history"]},
            "missing native guard": {"cases": [c for c in cases if c["id"] != "native-pinned"]},
        }.items():
            with self.subTest(label), self.assertRaises(ValueError):
                validate_cases(matrix | change)

    def test_reject_incomplete_or_misordered_steps(self):
        matrix = json.loads(FIXTURE.read_text())
        case = next(c for c in matrix["cases"] if c["id"] == "cancelled-writer")
        first, *later = case["steps"]
        stop = next(s for s in later if s.get("event") == "stopped")
        for label, steps in {
            "blank turn": [first | {"user": " "}, *later],
            "missing expectation": [{"user": first["user"]}, *later],
            "ambiguous input": [first, stop | {"user": "continue"}, *later],
            "blank event": [first, stop | {"detail": ""}, *later],
            "lost cancellation": [first, *(s for s in later if s.get("event") != "cancel-requested")],
            "lost steering": [first, *(s for s in later if "user" not in s)],
            "premature stop": [first, stop, *(s for s in later if s is not stop)],
        }.items():
            with self.subTest(label), self.assertRaises(ValueError):
                case["steps"] = steps
                validate_cases(matrix)

    def test_required_milestones_cannot_be_removed(self):
        matrix = json.loads(FIXTURE.read_text())
        for key, milestones in REQUIRED_STEPS.items():
            case = next(c for c in matrix["cases"] if c["id"] == key)
            original = case["steps"]
            first, *later = original
            for milestone in sorted(set(milestones)):
                case["steps"] = [first] + [s for s in later if s.get("event", "user") != milestone]
                with self.subTest(case=key, milestone=milestone), self.assertRaisesRegex(ValueError, key):
                    validate_cases(matrix)
            case["steps"] = original


def copy_standalone(destination):
    destination.mkdir(parents=True)
    shutil.copyfile(SKILL / "SKILL.md", destination / "SKILL.md")
    shutil.copytree(SKILL / "references", destination / "references")
    (destination / SCRIPT).parent.mkdir()
    shutil.copyfile(SKILL / SCRIPT, destination / SCRIPT)
    shutil.copyfile(ROOT / "LICENSE", destination / "LICENSE")


def contents(directory):
    return {p.relative_to(directory): p.read_bytes()
            for p in directory.rglob("*") if p.is_file()}


class DistributionTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.standalone = self.root / ".agents/skills/orchestration"
        copy_standalone(self.standalone)

    def test_both_installations_are_self_contained_with_one_script(self):
        plugin = self.root / "portable"
        shutil.copytree(PLUGIN, plugin)
        manifest = json.loads((plugin / ".codex-plugin/plugin.json").read_text())
        bundled = plugin / manifest["skills"] / "orchestration"
        self.assertEqual(contents(self.standalone), contents(bundled))
        self.assertFalse((plugin / "hooks").exists())
        for metadata in (manifest, json.loads((plugin / "plugin.json").read_text())):
            self.assertFalse({"hooks", "mcp", "apps"} & metadata.keys())
        for directory in (self.standalone, bundled):
            with self.subTest(directory=directory):
                self.assertEqual({p.name for p in directory.iterdir()}, {"SKILL.md", "references", "scripts", "LICENSE"})
                for path in contents(directory):
                    if path in (Path("LICENSE"), SCRIPT):
                        continue
                    self.assertEqual(path.suffix, ".md")
                    self.assertEqual(local_link_errors(directory / path, directory), [])
        self.assertEqual(local_link_errors(plugin / "README.md", plugin), [])

    def test_entry_point_reaches_each_guide(self):
        contract = self.standalone / "SKILL.md"
        for guide in ("coordination.md", "full-job.md", "review.md", "skill-selection.md", "domains/software-development.md",
                      "hosts/native.md", "hosts/t3-code.md"):
            path = self.standalone / "references" / guide
            with self.subTest(missing=guide):
                path.unlink()
                self.assertTrue(local_link_errors(contract, self.standalone))
                shutil.copyfile(SKILL / "references" / guide, path)

    def test_lead_and_worker_guides_reach_the_model_file(self):
        guides = [self.standalone / "references" / name
                  for name in ("domains/software-development.md", "hosts/t3-code.md")]
        for guide in guides:
            self.assertEqual(local_link_errors(guide, self.standalone), [])
        (self.standalone / "references/models.md").unlink()
        for guide in guides:
            self.assertTrue(local_link_errors(guide, self.standalone))

    def test_domain_and_host_guides_are_independent(self):
        for omitted in ("domains", "hosts"):
            folder = self.root / omitted
            shutil.copytree(SKILL / "references", folder, ignore=shutil.ignore_patterns(omitted))
            for source in folder.rglob("*.md"):
                self.assertEqual(local_link_errors(source, folder), [])

    def test_upgrade_retires_only_owned_runtime_files(self):
        repo = self.root / "repo"
        skill = repo / "agents/skills/orchestration"
        plugin = repo / "agents/plugins/orchestration"
        bundle = plugin / "skills/orchestration"
        copy_standalone(skill)
        (skill / "LICENSE").rename(repo / "LICENSE")
        shutil.copytree(ROOT / "scripts", repo / "scripts", ignore=shutil.ignore_patterns("__pycache__"))
        shutil.copyfile(ROOT / "repo-build.json", repo / "repo-build.json")
        plugin.mkdir(parents=True)
        for name in ("plugin.json", "README.md"):
            shutil.copyfile(PLUGIN / name, plugin / name)
        neighbor = plugin / "notes.txt"
        neighbor.write_text("local notes")

        def sync(*args, expected=0):
            result = subprocess.run([sys.executable, "-B", str(repo / "scripts/repo.py"),
                                     "sync", *args], cwd=self.root, capture_output=True, text=True)
            self.assertEqual(result.returncode, expected, result.stdout + result.stderr)

        # Let the real generator establish ownership under the old recipe.
        (skill / "hooks").mkdir()
        (skill / "hooks/ledger.py").write_text("# obsolete")
        (skill / "references/ledger.md").write_text("# Obsolete")
        recipe = json.loads((PLUGIN / "build.json").read_text())
        recipe["steps"].append({"generator": "copy-tree", "source": "../../skills/orchestration/hooks",
                                "output": "skills/orchestration/hooks"})
        (plugin / "build.json").write_text(json.dumps(recipe))
        sync()
        self.assertTrue((bundle / "hooks/ledger.py").is_file())
        self.assertTrue((bundle / "references/ledger.md").is_file())

        shutil.rmtree(skill / "hooks")
        (skill / "references/ledger.md").unlink()
        shutil.copyfile(PLUGIN / "build.json", plugin / "build.json")
        sync("--check", expected=1)
        self.assertTrue((bundle / "hooks/ledger.py").is_file())
        sync()
        sync("--check")
        self.assertEqual(contents(bundle), contents(self.standalone))
        self.assertFalse((bundle / "hooks").exists())
        self.assertTrue((bundle / SCRIPT).is_file())
        self.assertEqual(neighbor.read_text(), "local notes")


if __name__ == "__main__":
    unittest.main()
