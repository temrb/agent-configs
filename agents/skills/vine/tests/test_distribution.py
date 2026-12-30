"""Exercise the documented portable install with no client or JS runtime."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SOURCE = Path(__file__).resolve().parents[1]
ROOT = SOURCE.parents[2]
PLUGIN = ROOT / "agents/plugins/vine"
BUNDLE = PLUGIN / "skills/vine"
sys.path.insert(0, str(ROOT / "scripts"))
from check_docs import local_link_errors

GUIDES = ("regression-triage.md", "test-oracles.md", "test-ownership.md")


class PortableTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="vine portable ")
        self.addCleanup(temp.cleanup)
        self.project = Path(temp.name) / "project"
        self.project.mkdir()
        self.destination = self.project / ".agents/skills/vine"

    def test_detached_skill_contains_only_licensed_instructions(self):
        expected = {"SKILL.md": SOURCE / "SKILL.md", "LICENSE": ROOT / "LICENSE"}
        for name in GUIDES:
            expected[f"references/{name}"] = SOURCE / "references" / name
        shutil.copytree(BUNDLE, self.destination, symlinks=True)
        files = {}
        for file in self.destination.rglob("*"):
            self.assertFalse(file.is_symlink(), file)
            if file.is_file():
                self.assertFalse(file.stat().st_mode & 0o111, file)
                files[file.relative_to(self.destination).as_posix()] = file.read_bytes()
                if file.suffix == ".md":
                    self.assertEqual(local_link_errors(file, self.destination), [])
        self.assertEqual(files, {name: path.read_bytes() for name, path in expected.items()})
        for name in GUIDES:
            guide = self.destination / "references" / name
            guide.unlink()
            self.assertTrue(local_link_errors(self.destination / "SKILL.md", self.destination))
            shutil.copyfile(SOURCE / "references" / name, guide)

    def test_plugin_has_one_skill_and_no_automation(self):
        for path in ("plugin.json", ".codex-plugin/plugin.json"):
            manifest = json.loads((PLUGIN / path).read_text())
            self.assertEqual(manifest["name"], "vine")
            self.assertFalse({"apps", "hooks", "mcp"} & manifest.keys())
            self.assertEqual(PLUGIN / manifest.get("skills", "./skills"), BUNDLE.parent)
        self.assertEqual(list(PLUGIN.rglob("SKILL.md")), [BUNDLE / "SKILL.md"])
        self.assertEqual({p.name for p in PLUGIN.iterdir()}, {
            "README.md", "build.json", "plugin.json", ".codex-plugin", ".generated.json", "skills",
        })

    def test_documented_copy_refuses_mixed_ownership(self):
        package = self.project.parent / "detached plugin"
        shutil.copytree(PLUGIN, package)
        script = (package / "README.md").read_text().split("```sh\n", 1)[1].split("```", 1)[0]

        def copy():
            return subprocess.run(["sh", "-ec", script], cwd=package,
                                  env={"project": str(self.project), "PATH": "/usr/bin:/bin"},
                                  capture_output=True, text=True)

        lock = self.project / ".cloudflare/vine-install/lock"
        lock.mkdir(parents=True)
        self.assertNotEqual(copy().returncode, 0)
        self.assertFalse(self.destination.exists())
        lock.rmdir()
        link = self.project / ".agents"
        link.symlink_to(self.project.parent, target_is_directory=True)
        self.assertNotEqual(copy().returncode, 0)
        self.assertFalse((self.project.parent / "skills").exists())
        link.unlink()

        record = self.project / ".vine/install.json"
        record.parent.mkdir()
        record.write_text("preserve")
        self.assertNotEqual(copy().returncode, 0)
        self.assertFalse(self.destination.exists())
        self.assertEqual(record.read_text(), "preserve")
        record.unlink()
        result = copy()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual((self.destination / "LICENSE").read_bytes(), (ROOT / "LICENSE").read_bytes())
        installed = self.destination / "SKILL.md"
        installed.write_text("local edit")
        self.assertNotEqual(copy().returncode, 0)
        self.assertEqual(installed.read_text(), "local edit")
        self.assertFalse(record.exists())
