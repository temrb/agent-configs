"""Run jobcheck.py against disposable repositories. A wrong PASS is the failure that matters most."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/jobcheck.py"


class JobcheckCase(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.outside = Path(temporary.name).resolve()
        self.home = self.outside / "home"
        self.home.mkdir()
        self.environment = {name: value for name, value in os.environ.items()
                            if not name.startswith(("GIT_", "XDG_"))}
        self.environment |= {"HOME": str(self.home), "GIT_CONFIG_NOSYSTEM": "1"}
        (self.home / ".gitconfig").write_text(
            "[user]\nname = Tester\nemail = tester@example.invalid\n"
            "[init]\ndefaultBranch = main\n[protocol \"file\"]\nallow = always\n")
        self.repo = self.outside / "repo"
        self.saved = self.outside / "before.json"
        self.create(self.repo, {"src/a.py": "a\n", "docs/guide.md": "guide\n", ".gitignore": "*.log\n"})
        # The user's own commit touches only src, so a rewrite of it stays inside that path.
        self.write("src/a.py", "a2\n")
        self.git("commit", "-qam", "user")

    def git(self, *args, repo=None):
        result = subprocess.run(["git", "-C", str(repo or self.repo), *args],
                                capture_output=True, text=True, env=self.environment)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def create(self, path, files):
        path.mkdir(parents=True)
        self.git("init", "-q", repo=path)
        for name, text in files.items():
            (path / name).parent.mkdir(parents=True, exist_ok=True)
            (path / name).write_text(text)
        self.git("add", "-A", repo=path)
        self.git("commit", "-qm", "first", repo=path)

    def write(self, name, text):
        path = self.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        return path

    def run_script(self, *args, code, environment=None, cwd=None):
        result = subprocess.run([sys.executable, "-B", str(SCRIPT), *map(str, args)], capture_output=True,
                                text=True, env=self.environment | (environment or {}), cwd=cwd or self.outside)
        output = result.stdout + result.stderr
        self.assertEqual(result.returncode, code, output)
        self.assertEqual("PASS" in result.stdout, code == 0 and args[0] == "compare", output)
        return output

    def snapshot(self, code=0, repo=None, out=None, **options):
        return self.run_script("snapshot", "--repo", repo or self.repo, "--out", out or self.saved,
                               code=code, **options)

    def compare(self, *allow, code, repo=None, **options):
        return self.run_script("compare", self.saved, "--repo", repo or self.repo,
                               *(part for path in allow for part in ("--allow", path)), code=code, **options)


class ChangeTests(JobcheckCase):
    def test_each_kind_of_file_change_is_named(self):
        self.write("docs/old.md", "old\n")
        self.git("add", "-A")
        self.git("commit", "-qm", "more")
        guide = self.repo / "docs/guide.md"
        link = self.repo / "docs/link"
        link.symlink_to("guide.md")
        self.snapshot()
        self.assertIn("PASS nothing changed (ignored files not checked)\n", self.compare(code=0))

        def replace_with_link():
            guide.unlink()
            guide.symlink_to("old.md")

        def retarget():
            link.unlink()
            link.symlink_to("old.md")

        def restore():
            for path in (guide, link, self.repo / "docs/new.md"):
                path.unlink(missing_ok=True)
            self.git("checkout", "-q", "--", ".")
            link.symlink_to("guide.md")

        for label, (expected, change) in {
            "edit": ("docs/guide.md: edited", lambda: guide.write_text("other\n")),
            "add": ("docs/new.md: added", lambda: self.write("docs/new.md", "")),
            "delete": ("docs/old.md: deleted", (self.repo / "docs/old.md").unlink),
            "executable bit": ("docs/guide.md: edited", lambda: guide.chmod(0o755)),
            "link target": ("docs/link: edited", retarget),
            "file replaced by a link": ("docs/guide.md: edited", replace_with_link),
        }.items():
            with self.subTest(label):
                change()
                self.assertIn(f"FAIL {expected}\n", self.compare(code=1))
                self.assertIn(f"FAIL {expected}, outside the allowed paths\n", self.compare("src", code=1))
                restore()
                self.compare(code=0)

    def test_same_size_edit_in_the_same_second(self):
        path = self.write("docs/guide.md", "aaa\n")
        self.git("add", "-A")
        self.snapshot()
        times = path.stat()
        path.write_text("bbb\n")
        os.utime(path, ns=(times.st_atime_ns, times.st_mtime_ns))
        self.assertIn("docs/guide.md: edited", self.compare(code=1))

    def test_line_endings_and_hidden_edits(self):
        self.git("config", "core.autocrlf", "true")
        self.git("update-index", "--skip-worktree", "src/a.py")
        self.snapshot()
        (self.repo / "docs/guide.md").write_bytes(b"guide\r\n")
        self.write("src/a.py", "hidden\n")
        output = self.compare(code=1)
        self.assertIn("docs/guide.md: edited", output)
        self.assertIn("src/a.py: edited", output)

    def test_staging_head_and_branch(self):
        self.write("docs/guide.md", "edited\n")
        self.snapshot()
        self.git("add", "docs/guide.md")
        output = self.compare(code=1)
        self.assertIn("docs/guide.md: staging changed", output)
        self.assertNotIn("edited", output)
        self.git("reset", "-q")
        self.compare(code=0)
        self.git("commit", "-q", "--allow-empty", "-m", "empty")
        self.assertIn("HEAD moved", self.compare(code=1))
        self.git("reset", "-q", "--soft", "HEAD~1")
        self.git("checkout", "-qb", "other")
        self.assertIn("branch changed from refs/heads/main to refs/heads/other", self.compare(code=1))
        self.compare("docs", code=1)
        self.git("checkout", "-q", "--detach")
        self.assertIn("a detached HEAD", self.compare(code=1))

    def test_index_flags_and_unfinished_merge(self):
        self.git("branch", "other")
        self.git("checkout", "-q", "other")
        self.git("commit", "-q", "--allow-empty", "-m", "other")
        self.git("checkout", "-q", "main")
        self.git("commit", "-q", "--allow-empty", "-m", "main")
        self.snapshot()
        self.git("update-index", "--skip-worktree", "docs/guide.md")
        self.assertIn("docs/guide.md: staging changed", self.compare(code=1))
        self.git("update-index", "--no-skip-worktree", "docs/guide.md")
        self.compare(code=0)
        self.git("merge", "-q", "--no-commit", "--no-ff", "other")
        self.assertIn("MERGE_HEAD", self.compare(code=1))

    def test_conflicted_checkout_can_be_compared(self):
        self.git("checkout", "-qb", "other")
        self.write("src/a.py", "theirs\n")
        self.git("commit", "-qam", "theirs")
        self.git("checkout", "-q", "main")
        self.write("src/a.py", "ours\n")
        self.git("commit", "-qam", "ours")
        subprocess.run(["git", "-C", str(self.repo), "merge", "-q", "other"],
                       capture_output=True, env=self.environment)
        self.snapshot()
        self.compare(code=0)
        self.git("add", "src/a.py")
        self.assertIn("src/a.py: staging changed", self.compare(code=1))


class AllowedPathTests(JobcheckCase):
    def test_inside_outside_and_similar_prefix(self):
        self.write("docs/guide.md", "the user's edit\n")
        self.snapshot()
        self.write("src/a.py", "writer\n")
        self.write("src/new/b.py", "writer\n")
        output = self.compare("src", code=0)
        self.assertIn("PASS 2 files changed, all in allowed paths: src/a.py, src/new/b.py "
                      "(ignored files not checked)\n", output)
        self.compare("src/a.py", "src/new/", code=0)
        self.assertIn("src/new/b.py: added, outside", self.compare("src/a.py", code=1))
        self.write("src2/a.py", "")
        output = self.compare("src", code=1)
        self.assertIn("src2/a.py: added, outside", output)
        self.assertNotIn("guide.md", output)

    def test_brackets_are_literal_and_a_move_counts_both_ways(self):
        self.write("app/[id]/page.tsx", "one\n")
        self.snapshot()
        self.write("app/[id]/page.tsx", "two\n")
        self.compare("app/[id]", code=0)
        (self.repo / "docs/guide.md").rename(self.repo / "app/[id]/guide.md")
        self.assertIn("docs/guide.md: deleted, outside", self.compare("app/[id]", code=1))

    def test_paths_that_could_match_everything_are_refused(self):
        self.snapshot()
        self.write("docs/guide.md", "edited\n")
        for value in ("", ".", "./", "..", "src/../docs", "/", str(self.repo), "*", "doc?"):
            with self.subTest(value):
                self.assertIn("--allow needs a plain path", self.compare(value, code=2))

    def test_no_change_with_allow_is_not_a_pass(self):
        self.snapshot()
        worktree = self.outside / "writer"
        self.git("worktree", "add", "-qb", "writer", str(worktree))
        (worktree / "docs/guide.md").write_text("outside the owned path\n")
        self.assertIn("Check that the writer worked there", self.compare("src", code=2))
        self.assertIn("the snapshot is of", self.compare("src", code=2, repo=worktree))
        self.compare(code=0)


class CommitTests(JobcheckCase):
    def test_new_commits_inside_the_paths_pass(self):
        self.snapshot()
        for text in ("one\n", "two\n"):
            self.write("src/a.py", text)
            self.git("commit", "-qam", text)
        self.assertIn("HEAD moved from", self.compare("src", code=0))
        self.compare(code=1)

    def test_commit_that_sweeps_in_staged_work(self):
        self.write("docs/guide.md", "the user's edit\n")
        self.git("add", "docs/guide.md")
        self.snapshot()
        self.write("src/a.py", "writer\n")
        self.git("commit", "-qam", "both")
        output = self.compare("src", code=1)
        self.assertRegex(output, r"docs/guide\.md: committed in \w+, outside")
        self.assertNotIn("staging changed", output)

    def test_commit_that_sweeps_in_a_staged_submodule_hidden_by_configuration(self):
        library = self.outside / "library"
        self.create(library, {"file": "1\n"})
        self.git("submodule", "-q", "add", str(library), "vendor")
        self.git("config", "-f", ".gitmodules", "submodule.vendor.ignore", "all")
        self.git("add", "-A")
        self.git("commit", "-qm", "submodule")
        self.git("commit", "-q", "--allow-empty", "-m", "next", repo=self.repo / "vendor")
        self.git("add", "-f", "vendor")
        self.snapshot()
        self.write("src/a.py", "writer\n")
        self.git("add", "src/a.py")
        self.git("commit", "-qm", "both")
        self.assertIn("vendor: committed in", self.compare("src", code=1))

    def test_rewritten_history_fails_even_inside_the_paths(self):
        self.snapshot()
        original = self.git("rev-parse", "HEAD")
        for label, args in {"soft reset": ("reset", "-q", "--soft", "HEAD~1"),
                            "hard reset": ("reset", "-q", "--hard", "HEAD~1"),
                            "amend": ("commit", "-q", "--amend", "-m", "reworded")}.items():
            with self.subTest(label):
                self.git(*args)
                self.assertIn("history was rewritten", self.compare("src", code=1))
                self.git("reset", "-q", "--hard", original)
                self.compare(code=0)

    def test_undone_commits_and_merges_fail(self):
        self.git("checkout", "-qb", "other")
        self.write("docs/other.md", "")
        self.git("add", "-A")
        self.git("commit", "-qm", "other")
        self.git("checkout", "-q", "main")
        self.snapshot()
        original = self.git("rev-parse", "HEAD")
        self.write("docs/secret.md", "secret\n")
        self.git("add", "-A")
        self.git("commit", "-qm", "leak")
        self.git("rm", "-q", "docs/secret.md")
        self.git("commit", "-qm", "undo")
        self.assertIn("docs/secret.md: committed in", self.compare("src", code=1))
        self.git("reset", "-q", "--hard", original)
        self.git("merge", "-q", "-s", "ours", "-m", "merge", "other")
        self.assertIn("is a merge", self.compare("src", code=1))

    def test_first_commit(self):
        self.repo = self.outside / "empty"
        self.repo.mkdir()
        self.git("init", "-q")
        self.write("src/a.py", "")
        self.assertIn("no commits", self.snapshot())
        self.compare(code=0)
        self.git("add", "-A")
        self.git("commit", "-qm", "first")
        self.compare("src", code=0)
        self.assertIn("src/a.py: committed in", self.compare("docs", code=1))


class IgnoredFileTests(JobcheckCase):
    def test_changed_ignore_rules_fail(self):
        self.write("docs/notes.md", "")
        self.snapshot()
        exclude = self.repo / ".git/info/exclude"
        original = exclude.read_text() if exclude.exists() else ""
        exclude.write_text(original + "docs/evil.py\n")
        self.write("docs/evil.py", "")
        output = self.compare(code=1)
        self.assertIn("info/exclude changed", output)
        self.assertIn("Not checked: 1 new ignored path: docs/evil.py", output)
        exclude.write_text(original)
        self.assertIn("docs/evil.py: added", self.compare(code=1))
        personal = self.home / ".config/git/ignore"
        personal.parent.mkdir(parents=True)
        personal.write_text("evil.py\n")
        self.assertIn("core.excludesFile changed", self.compare(code=1))

    def test_new_ignored_paths_are_listed_once_per_folder(self):
        self.write("old.log", "")
        self.snapshot()
        self.assertNotIn("Not checked", self.compare(code=0))
        self.write("cache/.gitignore", "*\n")
        self.write("cache/data", "")
        self.write("new.log", "")
        output = self.compare(code=0)
        self.assertIn("Not checked: 2 new ignored paths: cache/, new.log\n", output)

    def test_file_that_becomes_ignored_is_still_checked(self):
        self.write("notes.txt", "one\n")
        self.snapshot()
        self.write(".gitignore", "*.log\nnotes.txt\n")
        self.assertNotIn("notes.txt", self.compare(code=1))
        self.write("notes.txt", "two\n")
        self.assertIn("notes.txt: edited", self.compare(code=1))


class NestedRepositoryTests(JobcheckCase):
    def test_nested_changes_fail(self):
        nested = self.repo / "vendor/library"
        self.create(nested, {"file": "1\n", ".gitignore": "*.log\n"})
        self.snapshot()
        self.compare(code=0)
        (nested / "build.log").write_text("")
        self.assertIn("1 new ignored path: vendor/library/build.log", self.compare(code=0))
        (nested / "file").write_text("2\n")
        self.assertIn("vendor/library/: edited", self.compare(code=1))
        self.compare("vendor", code=0)
        self.git("commit", "-qam", "second", repo=nested)
        self.assertIn("vendor/library/: edited", self.compare("src", code=1))

    def test_allowed_nested_repository_must_keep_its_history(self):
        nested = self.repo / "src/library"
        self.create(nested, {"file": "1\n"})
        (nested / "file").write_text("2\n")
        self.git("commit", "-qam", "second", repo=nested)
        original = self.git("rev-parse", "HEAD", repo=nested)
        self.snapshot()
        (nested / "file").write_text("3\n")
        self.git("commit", "-qam", "third", repo=nested)
        self.compare("src", code=0)
        for label, args in {"reset": ("reset", "-q", "--hard", "HEAD~1"),
                            "amend": ("commit", "-q", "--amend", "-m", "reworded")}.items():
            with self.subTest(label):
                self.git("reset", "-q", "--hard", original, repo=nested)
                self.git(*args, repo=nested)
                self.assertIn("src/library/: the nested repository was removed or its history was rewritten",
                              self.compare("src", code=1))
        shutil.rmtree(nested / ".git")
        self.assertIn("the nested repository was removed", self.compare("src", code=1))

    def test_submodules(self):
        library = self.outside / "library"
        self.create(library, {"file": "1\n"})
        self.git("submodule", "-q", "add", str(library), "vendor")
        self.git("commit", "-qm", "submodule")
        self.snapshot()
        self.compare(code=0)
        self.git("commit", "-q", "--allow-empty", "-m", "next", repo=self.repo / "vendor")
        self.assertIn("vendor: edited", self.compare(code=1))

    def test_submodule_that_is_not_checked_out(self):
        library = self.outside / "library"
        self.create(library, {"file": "1\n"})
        self.git("submodule", "-q", "add", str(library), "vendor")
        self.git("commit", "-qm", "submodule")
        clone = self.outside / "clone"
        self.git("clone", "-q", str(self.repo), str(clone))
        self.snapshot(repo=clone)
        self.compare(code=0, repo=clone)

    def test_new_and_damaged_nested_repositories(self):
        self.snapshot()
        nested = self.repo / "docs/nested"
        self.create(nested, {"file": "1\n"})
        self.assertIn("docs/nested/: added", self.compare(code=1))
        (nested / ".git/HEAD").write_text("damaged\n")
        # Git would otherwise use the parent repository without saying so.
        self.assertIn("is not a repository root", self.snapshot(code=2, repo=nested, out=self.outside / "nested.json"))


class CannotCheckTests(JobcheckCase):
    def test_repositories_that_cannot_be_read(self):
        plain = self.outside / "plain"
        plain.mkdir()
        self.snapshot(code=2, repo=plain)
        self.snapshot(code=2, repo=self.outside / "missing")
        self.assertIn("is not a repository root", self.snapshot(code=2, repo=self.repo / "src"))
        self.assertFalse(self.saved.exists())
        self.snapshot()
        head = self.repo / ".git/HEAD"
        branch = self.repo / ".git/refs/heads/main"
        commit = branch.read_text().strip()
        for label, path, text in (("HEAD", head, "damaged\n"), ("branch", branch, "damaged\n"),
                                  ("missing commit", branch, "1" * 40 + "\n")):
            with self.subTest(label):
                original = path.read_text()
                path.write_text(text)
                self.compare(code=2)
                self.compare("src", code=2)
                path.write_text(original)
        (self.repo / ".git/objects" / commit[:2] / commit[2:]).unlink()
        self.compare(code=2)

    @unittest.skipIf(hasattr(os, "geteuid") and os.geteuid() == 0, "root can read everything")
    def test_unreadable_files_and_folders(self):
        self.snapshot()
        private = self.write("private/file", "").parent
        private.chmod(0)
        self.addCleanup(private.chmod, 0o755)
        # git ls-files reports this as a warning and exits 0.
        self.assertIn("could not open directory", self.compare(code=2))
        self.snapshot(code=2, out=self.outside / "other.json")
        private.chmod(0o755)
        shutil.rmtree(private)
        private.mkdir()
        guide = self.repo / "docs/guide.md"
        guide.chmod(0)
        self.assertIn("PermissionError", self.compare(code=2))
        guide.chmod(0o644)

    def test_bad_snapshots(self):
        self.assertIn("there is no snapshot", self.compare(code=2))
        self.snapshot()
        saved = json.loads(self.saved.read_text())
        for label, text in {
            "empty": "", "truncated": self.saved.read_text()[:-20], "list": "[]", "null": "null",
            "version": json.dumps(saved | {"version": 2}),
            "missing key": json.dumps({key: value for key, value in saved.items() if key != "files"}),
            "wrong type": json.dumps(saved | {"files": 1}),
        }.items():
            with self.subTest(label):
                self.saved.write_text(text)
                self.assertIn("CANNOT CHECK", self.compare(code=2))
        self.saved.write_text(json.dumps(saved))
        other = self.outside / "other"
        shutil.copytree(self.repo, other)
        self.assertIn("the snapshot is of", self.compare(code=2, repo=other))

    def test_git_missing(self):
        self.snapshot()
        self.compare(code=2, environment={"PATH": str(self.home)})

    def test_usage(self):
        self.run_script("compare", self.saved, code=2)
        self.run_script("snapshot", "--repo", self.repo, code=2)
        self.assertIn("Exit codes", subprocess.run([sys.executable, "-B", str(SCRIPT), "--help"],
                                                   capture_output=True, text=True).stdout)

    def test_output_file(self):
        self.write(".orchestration/.gitignore", "*\n")
        (self.repo / ".orchestration/job").mkdir()
        worktree = self.outside / "linked"
        self.git("worktree", "add", "-qb", "linked", str(worktree))
        for expected, out in {
            "must be an absolute path": "before.json",
            "not ignored": self.repo / "before.json",
            "inside the Git directory": self.repo / ".git/before.json",
            "needs an existing folder": self.outside / "missing/before.json",
            "already exists": self.repo / "src/a.py",
        }.items():
            with self.subTest(expected):
                self.assertIn(expected, self.snapshot(code=2, out=out))
        self.assertIn("inside the Git directory",
                      self.snapshot(code=2, repo=worktree, out=self.repo / ".git/before.json"))
        self.saved = self.repo / ".orchestration/job/before.json"
        self.snapshot()
        (self.repo / ".orchestration/job/after.json").write_text("")
        self.assertNotIn("Not checked", self.compare(code=0))


class EnvironmentTests(JobcheckCase):
    def test_inherited_git_variables(self):
        other = self.outside / "other"
        self.create(other, {"file": "1\n"})
        redirect = {"GIT_DIR": str(other / ".git"), "GIT_WORK_TREE": str(other),
                    "GIT_INDEX_FILE": str(other / ".git/index"), "GIT_TRACE": "1"}
        self.snapshot(environment=redirect)
        self.assertEqual(json.loads(self.saved.read_text())["root"], str(self.repo))
        self.write("docs/guide.md", "edited\n")
        self.compare(code=1, environment=redirect)

    def test_configuration_passed_through_the_environment_is_kept(self):
        # Hosts mark a checkout as safe this way when another user owns it.
        self.snapshot(environment={"GIT_TEST_ASSUME_DIFFERENT_OWNER": "1", "GIT_CONFIG_COUNT": "1",
                                   "GIT_CONFIG_KEY_0": "safe.directory", "GIT_CONFIG_VALUE_0": "*"})

    def test_other_folder_linked_worktree_and_symlinked_path(self):
        worktree = self.outside / "linked"
        self.git("worktree", "add", "-qb", "linked", str(worktree))
        self.snapshot(repo=worktree, cwd=SCRIPT.parent)
        self.compare(code=0, repo=".", cwd=worktree)
        alias = self.outside / "alias"
        alias.symlink_to(worktree)
        self.compare(code=0, repo=alias)
        (worktree / "src/a.py").write_text("edited\n")
        self.compare(code=1, repo=alias)

    @unittest.skipIf(sys.platform == "darwin", "macOS requires valid UTF-8 file names")
    def test_unusual_file_names(self):
        names = [b"line\nbreak", b"\xff\xfe", b"tab\tname", "naïve".encode(), b"-dash"]
        for name in names:
            (Path(os.fsdecode(os.path.join(os.fsencode(self.repo), name)))).write_text("1")
        self.snapshot()
        self.compare(code=0)
        for name in names:
            (Path(os.fsdecode(os.path.join(os.fsencode(self.repo), name)))).write_text("2")
        output = self.compare(code=1)
        self.assertEqual(output.count("FAIL "), len(names))
        self.assertIn(r"FAIL 'line\nbreak': edited", output)

    def test_pipes_are_never_opened(self):
        (self.repo / "docs/guide.md").unlink()
        os.mkfifo(self.repo / "docs/guide.md")
        self.snapshot()
        self.compare(code=0)

    def test_checkout_and_git_data_are_untouched(self):
        marker = self.repo / ".git/filter-ran"
        self.git("config", "filter.mark.clean", f"tee {marker}")
        self.write(".gitattributes", "*.dat filter=mark\n")
        data = self.write("x.dat", "1\n")
        self.git("add", "-A")
        self.git("commit", "-qm", "filter")
        marker.unlink()
        os.utime(data, (1, 1))  # A stale timestamp would make git status refresh the index.
        self.write("docs/new.md", "")

        def contents():
            return {path: (path.lstat().st_mtime_ns, path.lstat().st_mode, path.is_file()
                           and hashlib.sha256(path.read_bytes()).hexdigest()) for path in self.repo.rglob("*")}

        before = contents()
        self.snapshot()
        self.compare(code=0)
        self.write("src/a.py", "edited\n")
        before[self.repo / "src/a.py"] = contents()[self.repo / "src/a.py"]
        self.compare(code=1)
        self.compare("src", code=0)
        self.assertEqual(contents(), before)


if __name__ == "__main__":
    unittest.main()
