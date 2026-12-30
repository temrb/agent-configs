"""Check domain policy, scenario coverage and portable installations without a live model."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1]
FIXTURE = SKILL / "tests/fixtures/orchestration-cases.json"
ROOT = SKILL.parents[2]
PLUGIN = ROOT / "agents/plugins/orchestration"
sys.path.insert(0, str(ROOT / "scripts"))
from check_docs import local_link_errors


# All listed cases are required. The matrix can add or reorder cases.
REQUIRED_CASES = {
    "plain-review", "skill-as-subject", "assigned-worker", "assign-agents", "unmatched-host",
    "native-codex", "native-claude", "native-pinned",
    "explicit-auto", "model-fallback", "inherited-ultracode", "mechanical-transform",
    "local-plan", "claude-plan", "local-review", "unknown-host", "bare-invocation", "conflicting-mode",
    "required-enforcement", "missing-tool", "resumed-uncertainty", "new-host-model",
    "withdrawn-launch", "private-brief",
    "unavailable-route", "unknown-speed", "quota-window", "verification-budget",
    "restricted-history", "restricted-workspace", "native-priority", "explicit-tier",
    "investigation-outside-software", "delegated-review", "pr-reference", "planning-only",
    "routine-fix", "cross-cutting-fix", "plan-prerequisite", "retry-ownership", "unverified",
    "select-by-outcome", "missing-guidance", "worker-discovery", "authorized-tier",
    "transition-coverage", "proportional-design", "brief-only-discovery", "silent-revision",
}
REQUIRED_STEPS = {
    "resource-race": ("bind-failed",),
    "foreign-lock": ("lock-released",),
    "fixture-interference": ("fixture-reset",),
    "recurring-findings": ("related-defect", "coverage-current"),
    "catalog-only": ("user",),
    "review-guidance": ("review-returned",),
    "guidance-revision": ("guide-updated",),
    "revised-review-brief": ("fix-and-rule-change",),
    "native-unknown-model": ("astra-finished",),
    "mixed-domains": ("trace-settled",),
    "call-path-tracing": ("suspected-defect",),
    "user-only-settings": ("user",),
    "software-preferences": ("lookup-settled", "user"),
    "missing-software-model": ("user",),
    "software-escalation": ("analysis-ready",),
    "pr-monitor": ("checks-finished",),
    "unresolved-launch": ("ack-lost",),
    "lost-retry-reply": ("retry-inconclusive",),
    "mode-and-literal": ("user",),
    "invalid-options": ("user", "user", "user"),
    "approval-across-turns": ("user", "waiting"),
    "worker-question": ("question", "user", "finished"),
    "inconclusive-review": ("review-ended", "report-arrived"),
    "rejected-launch": ("rejected",),
    "plan-cleared": ("design-approved", "implemented"),
    "mechanical-pilot": ("pilot-result",),
    "shared-capacity": ("other-finished", "investigation-finished"),
    "software-capacity": ("sol-finished", "astra-finished"),
    "software-planners": ("routine-plan-ready",),
    "planner-override": ("other-finished", "complex-finished"),
    "review-capacity": ("review-ready",),
    "reviewer-limit": ("review-finished",),
    "uncertain-launch": ("ack-lost", "accepted", "turn-ended", "terminal"),
    "cancelled-writer": ("timeout", "cancel-requested", "user", "stopped"),
    "resumed-child": ("first-complete", "user", "follow-up-started", "stale-completion", "terminal"),
    "isolated-handoff": ("missing-output", "complete-output"),
    "intervening-edit": ("parent-edited", "writer-returned"),
    "integration-review": ("blocking-finding", "contract-changed", "coverage-restored"),
}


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

    missing = (REQUIRED_CASES | REQUIRED_STEPS.keys()) - seen
    if missing:
        raise ValueError(f"missing cases: {sorted(missing)}")


def table_rows(path, first_column):
    """Read a single simple Markdown table, keeping duplicate rows visible."""
    table, = (block for block in path.read_text().split("\n\n")
              if block.startswith(f"| {first_column} |"))
    return [tuple(cell.strip().replace("`", "") for cell in line.strip("|").split("|"))
            for line in table.splitlines()[2:]]


class SoftwarePolicyTests(unittest.TestCase):
    references = SKILL / "references"
    software = references / "domains/software-development.md"

    def test_assignments_refine_shared_responsibilities(self):
        rows = table_rows(self.software, "Assignment")
        shared = table_rows(self.references / "coordination.md", "Responsibility")
        self.assertLessEqual({row[1] for row in rows}, {row[0] for row in shared})
        astra = "Codex gpt-6.3-astra"
        self.assertCountEqual([row[:-1] for row in rows], [
            ("Mechanical", "Investigator", "Codex gpt-6-luna", "low, medium, high", "Mechanical"),
            ("Investigation", "Investigator", "Codex gpt-6.2-sol", "low, medium", "General"),
            ("Planning", "Planner", astra, "high, xhigh", "Complex or Deep reasoning"),
            ("Routine execution", "Implementer", astra, "medium", "General"),
            ("Complex execution", "Implementer", astra, "high", "Complex"),
            ("Independent review", "Reviewer", astra, "high", "Complex"),
            ("Deep reasoning", "Specialist", astra, "xhigh", "Deep reasoning"),
            ("Expert consultation", "Specialist", "Claude claude-opus-5-6", "high, xhigh", "Expert"),
        ])

    def test_software_concurrency_ceilings(self):
        self.assertCountEqual(table_rows(self.software, "Scope"), [
            ("All software workers", "20"), ("Astra across all efforts", "8"),
            ("Mechanical pool", "15"), ("General pool", "10"), ("Complex pool", "5"),
            ("Deep reasoning pool", "2"), ("Expert pool", "2"),
            ("Planners across both pools", "2"), ("Reviewers", "3"),
        ])

    def test_shared_and_host_guides_leave_model_selection_to_domains(self):
        for path in (SKILL / "SKILL.md", *self.references.glob("*.md"),
                     *(self.references / "hosts").glob("*.md")):
            with self.subTest(path=path.name):
                text = path.read_text()
                self.assertNotRegex(text, r"(?i)\b(luna|sol|astra|opus)\b")
                self.assertNotIn("Maximum concurrent workers", text)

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

    def test_critical_sequences_remain_required(self):
        # Catch simultaneous deletions from the fixture and the validator's requirements.
        for key, events in {
            "revised-review-brief": ("fix-and-rule-change",),
            "guidance-revision": ("guide-updated",),
            "fixture-interference": ("fixture-reset",),
            "integration-review": ("blocking-finding", "contract-changed", "coverage-restored"),
            "uncertain-launch": ("ack-lost", "accepted", "turn-ended", "terminal"),
            "recurring-findings": ("related-defect", "coverage-current"),
        }.items():
            with self.subTest(case=key):
                remaining = iter(REQUIRED_STEPS.get(key, ()))
                for event in events:
                    self.assertIn(event, remaining)


def copy_standalone(destination):
    destination.mkdir(parents=True)
    shutil.copyfile(SKILL / "SKILL.md", destination / "SKILL.md")
    shutil.copytree(SKILL / "references", destination / "references")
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

    def test_both_installations_are_self_contained_and_instruction_only(self):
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
                self.assertEqual({p.name for p in directory.iterdir()}, {"SKILL.md", "references", "LICENSE"})
                for path in contents(directory):
                    if path == Path("LICENSE"):
                        continue
                    self.assertEqual(path.suffix, ".md")
                    self.assertEqual(local_link_errors(directory / path, directory), [])
        self.assertEqual(local_link_errors(plugin / "README.md", plugin), [])

    def test_entry_point_reaches_each_guide(self):
        contract = self.standalone / "SKILL.md"
        for guide in ("coordination.md", "skill-selection.md", "domains/software-development.md",
                      "hosts/native.md", "hosts/t3-code.md"):
            path = self.standalone / "references" / guide
            with self.subTest(missing=guide):
                path.unlink()
                self.assertTrue(local_link_errors(contract, self.standalone))
                shutil.copyfile(SKILL / "references" / guide, path)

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
        (skill / "scripts").mkdir()
        (skill / "scripts/ledger.py").write_text("# obsolete")
        (skill / "references/ledger.md").write_text("# Obsolete")
        recipe = json.loads((PLUGIN / "build.json").read_text())
        recipe["steps"].append({"generator": "copy-tree", "source": "../../skills/orchestration/scripts",
                                "output": "skills/orchestration/scripts"})
        (plugin / "build.json").write_text(json.dumps(recipe))
        sync()
        self.assertTrue((bundle / "scripts/ledger.py").is_file())
        self.assertTrue((bundle / "references/ledger.md").is_file())

        shutil.rmtree(skill / "scripts")
        (skill / "references/ledger.md").unlink()
        shutil.copyfile(PLUGIN / "build.json", plugin / "build.json")
        sync("--check", expected=1)
        self.assertTrue((bundle / "scripts/ledger.py").is_file())
        sync()
        sync("--check")
        self.assertEqual(contents(bundle), contents(self.standalone))
        self.assertFalse((bundle / "scripts").exists())
        self.assertEqual(neighbor.read_text(), "local notes")


if __name__ == "__main__":
    unittest.main()
