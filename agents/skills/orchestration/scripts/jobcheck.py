#!/usr/bin/env python3
"""Record a Git checkout, then report what changed since. Never changes the checkout.

  jobcheck.py snapshot --repo ROOT --out FILE
  jobcheck.py compare FILE --repo ROOT [--allow PATH ...]

A reviewer must not edit   snapshot before, compare after
A writer owns some paths   snapshot before, compare with --allow for each path after
A result must be current   snapshot, run the check, compare, and compare again before reporting

Run both commands on the checkout where the work happens. An isolated writer takes
its own snapshot before editing.

With --allow, commits pass only if they add to the old HEAD, contain no merge and
touch only allowed paths. An allowed nested repository must also keep its old HEAD in
its history. If nothing changed at all, the result is exit 2, because
the wrong checkout looks the same.

Not checked: ignored files, other branches, tags, stashes, Git configuration and
changes that were undone. New ignored paths are listed, except inside a folder that
was already ignored. The script cannot say who made a change, so an allowed path may
also hold someone else's edit.

Exit codes: 0 pass, 1 fail, 2 could not check (never a pass).
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import sys

VERSION = 1
KEYS = {"version", "taken", "root", "head", "branch", "staged", "files", "ignored", "context"}
UNFINISHED = ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "BISECT_LOG")
SHOWN = 50


class CannotCheck(Exception):
    pass


def clean_environment():
    """Drop inherited variables that point Git at another repository, but keep its configuration."""
    result = subprocess.run(["git", "rev-parse", "--local-env-vars"], capture_output=True, text=True)
    if result.returncode:
        raise CannotCheck(f"git rev-parse: {result.stderr.strip()}")
    dropped = set(result.stdout.split()) - {"GIT_CONFIG_PARAMETERS", "GIT_CONFIG_COUNT"}
    kept = {name: value for name, value in os.environ.items()
            if name not in dropped and not name.startswith("GIT_TRACE")}
    return kept | {"GIT_NO_LAZY_FETCH": "1"}


class Git:
    def __init__(self, root, environment):
        self.root, self.environment = str(root), environment

    def run(self, *args, ok=(0,)):
        result = subprocess.run(
            ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-C", self.root, *args],
            capture_output=True, env=self.environment)
        # ls-files only warns, with exit 0, when it skips a folder or ignore file it cannot read.
        if result.returncode not in ok or (args[0] == "ls-files" and result.stderr):
            raise CannotCheck(f"git {args[0]}: {result.stderr.decode(errors='replace').strip()}")
        return result

    def line(self, *args, ok=(0,)):
        return os.fsdecode(self.run(*args, ok=ok).stdout).removesuffix("\n")

    def names(self, *args):
        return [os.fsdecode(name) for name in self.run(*args).stdout.split(b"\0") if name]


def open_repository(path, environment):
    git = Git(path, environment)
    root = git.line("rev-parse", "--show-toplevel")
    # Git walks up to a parent repository when a nested one is damaged.
    if not os.path.samefile(root, path):
        raise CannotCheck(f"{path} is not a repository root. Git resolved it to {root}")
    git.root = root
    return git


def file_hash(path):
    digest = hashlib.sha256()
    try:
        with open(path, "rb") as file:
            while block := file.read(1 << 20):
                digest.update(block)
    except FileNotFoundError:
        return None
    return digest.hexdigest()


def describe(git, name, ignored):
    """Identify one path by type, executable bit and raw content. Return None if it is absent."""
    path = os.path.join(git.root, name)
    try:
        mode = os.lstat(path).st_mode
    except (FileNotFoundError, NotADirectoryError):
        return None
    if stat.S_ISLNK(mode):
        return ["link", os.readlink(path)]
    if stat.S_ISREG(mode):
        return ["executable" if mode & 0o111 else "file", file_hash(path)]
    if not stat.S_ISDIR(mode):
        return ["special"]  # A pipe or device. Never open it.
    if not os.path.lexists(os.path.join(path, ".git")):
        return ["folder"]
    nested = read_state(open_repository(path, git.environment))
    ignored += [f"{name.rstrip('/')}/{inner}" for inner in nested.pop("ignored")]
    return ["repository", hashlib.sha256(json.dumps(nested, sort_keys=True).encode()).hexdigest(), nested["head"]]


def read_head(git):
    """Return the commit and branch. Tell a repository without commits from a broken HEAD."""
    branch = git.line("symbolic-ref", "-q", "HEAD", ok=(0, 1)) or None
    head = git.line("rev-parse", "--verify", "-q", "HEAD", ok=(0, 1, 128)) or None
    if head:
        git.run("cat-file", "-e", head + "^{commit}")
    elif not branch or git.run("show-ref", "--verify", "-q", branch, ok=(0, 1)).returncode == 0:
        raise CannotCheck("HEAD is broken")
    return head, branch


def read_context(git):
    """Record what changes the file list or the meaning of the next commit without touching a file."""
    wanted = ("info/exclude", *UNFINISHED)
    paths = git.line("rev-parse", *(part for name in wanted for part in ("--git-path", name))).split("\n")
    if len(paths) != len(wanted):
        raise CannotCheck("the Git directory's path contains a line break")
    exclude, *unfinished = (os.path.join(git.root, path) for path in paths)
    personal = git.line("config", "--type=path", "core.excludesFile", ok=(0, 1)) or os.path.join(
        os.environ.get("XDG_CONFIG_HOME") or os.path.expanduser("~/.config"), "git/ignore")
    return {
        "ignore rules in info/exclude": file_hash(exclude),
        "ignore rules in core.excludesFile": file_hash(os.path.join(git.root, personal)),
        **{f"unfinished Git operation ({name})": os.path.lexists(path)
           for name, path in zip(UNFINISHED, unfinished)},
    }


def read_state(git, also=()):
    head, branch = read_head(git)
    staged = {}
    for entry in git.names("ls-files", "-v", "-s", "-z"):  # -v adds the skip-worktree and similar flags.
        details, _, name = entry.partition("\t")
        staged.setdefault(name, []).append(details)
    ignored = git.names("ls-files", "-o", "-i", "--exclude-standard", "--directory", "-z")
    listed = {*staged, *git.names("ls-files", "-o", "--exclude-standard", "-z"), *also}
    files = {name: describe(git, name, ignored) for name in sorted(listed)}
    return {"head": head, "branch": branch, "staged": staged, "ignored": sorted(ignored),
            "files": {name: value for name, value in files.items() if value}, "context": read_context(git)}


def show(names):
    names = [name if name.isprintable() else ascii(name) for name in names]
    more = len(names) - SHOWN
    return ", ".join(names[:SHOWN]) + (f" and {more} more" if more > 0 else "")


def count(number, noun):
    return f"{number} {noun}" + ("" if number == 1 else "s")


def check_output(git, out):
    if not out.is_absolute():
        raise CannotCheck(f"--out must be an absolute path: {out}")
    if not out.parent.is_dir():
        raise CannotCheck(f"--out needs an existing folder: {out.parent}")
    if os.path.lexists(out):
        raise CannotCheck(f"--out already exists. Choose a new name so the earlier snapshot is kept: {out}")
    out = out.parent.resolve() / out.name
    for option in ("--git-dir", "--git-common-dir"):
        if out.is_relative_to(Path(git.root, git.line("rev-parse", option)).resolve()):
            raise CannotCheck(f"--out is inside the Git directory: {out}")
    root = Path(git.root).resolve()
    if out.is_relative_to(root) and git.run(
            "check-ignore", "-q", "--", str(out.relative_to(root)), ok=(0, 1)).returncode:
        raise CannotCheck(f"--out is in the checkout but not ignored. Use the job folder or a temporary folder: {out}")


def snapshot(repo, out):
    git = open_repository(repo, clean_environment())
    check_output(git, out)
    state = read_state(git)
    taken = datetime.now(timezone.utc).isoformat(timespec="seconds")
    text = json.dumps({"version": VERSION, "taken": taken, "root": git.root, **state})
    with open(out, "x", encoding="utf-8") as file:
        file.write(text)
    print(f"Saved {count(len(state['files']), 'file')} from {git.root} to {out}")
    print(f"Base  {state['head'] or 'no commits'} on {state['branch'] or 'a detached HEAD'}")
    return 0


def load(path):
    try:
        saved = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise CannotCheck(f"there is no snapshot at {path}")
    except ValueError:
        raise CannotCheck(f"the snapshot is damaged: {path}")
    if not isinstance(saved, dict) or saved.get("version") != VERSION or set(saved) != KEYS:
        raise CannotCheck(f"not a version {VERSION} snapshot: {path}")
    return saved


def allowed_paths(values):
    paths = []
    for value in values:
        path = PurePosixPath(value)
        if not path.parts or path.is_absolute() or ".." in path.parts or "*" in value or "?" in value:
            raise CannotCheck(f"--allow needs a plain path below the repository root, not {value!r}")
        paths.append(path)
    return paths


def rewritten(git, old, new):
    return bool(old) and (not new or git.run("merge-base", "--is-ancestor", old, new, ok=(0, 1)).returncode != 0)


def nested_history_lost(git, name, before, after):
    """Tell whether an allowed nested repository was removed or lost commits it had."""
    if not before or before[0] != "repository":
        return False
    if not after or after[0] != "repository":
        return True
    return rewritten(Git(os.path.join(git.root, name), git.environment), before[2], after[2])


def commit_failures(git, old, new, allowed):
    """Check each new commit, so that rewritten history or an undone commit is not missed."""
    if rewritten(git, old, new):
        return ["HEAD: history was rewritten, so the old commit is no longer included"]
    failures = []
    for line in git.line("rev-list", "--parents", f"{old}..{new}" if old else new).splitlines():
        commit, *parents = line.split()
        if len(parents) > 1:
            failures.append(f"HEAD: {commit[:10]} is a merge")
        failures += [f"{show([name])}: committed in {commit[:10]}, outside the allowed paths"
                     for name in git.names("diff-tree", "-r", "--root", "--no-commit-id", "--name-only",
                                           "--no-renames", "--ignore-submodules=none", "-z", commit)
                     if not allowed(name)]
    return failures


def compare(path, repo, allow):
    owned = allowed_paths(allow or [])
    saved = load(path)
    git = open_repository(repo, clean_environment())
    if git.root != saved["root"]:
        raise CannotCheck(f"the snapshot is of {saved['root']}, not {git.root}")
    now = read_state(git, saved["files"])

    def allowed(name):
        return any(PurePosixPath(name).is_relative_to(path) for path in owned)

    def changes(key):
        before, after = saved[key], now[key]
        return [name for name in sorted({*before, *after}) if before.get(name) != after.get(name)]

    outside = ", outside the allowed paths" if allow else ""
    files, staged, moved = changes("files"), changes("staged"), saved["head"] != now["head"]
    failures = []
    for name in files:
        if not allowed(name):
            kind = ("added" if name not in saved["files"] else "deleted" if name not in now["files"] else "edited")
            failures.append(f"{show([name])}: {kind}{outside}")
        elif nested_history_lost(git, name, saved["files"].get(name), now["files"].get(name)):
            failures.append(f"{show([name])}: the nested repository was removed or its history was rewritten")
    failures += [f"{show([name])}: staging changed{outside}" for name in staged if not allowed(name)]
    if saved["branch"] != now["branch"]:
        failures.append(f"branch changed from {saved['branch'] or 'a detached HEAD'} "
                        f"to {now['branch'] or 'a detached HEAD'}")
    if moved:
        failures += (commit_failures(git, saved["head"], now["head"], allowed) if allow else
                     [f"HEAD moved from {saved['head'] or 'no commits'} to {now['head'] or 'no commits'}"])
    failures += [f"{name} changed" for name in changes("context")]

    if allow and not (files or staged or moved or failures):
        raise CannotCheck(f"nothing changed in {git.root}. Check that the writer worked there. "
                          "If no change was expected, compare without --allow")

    print(f"Compared {git.root} with the snapshot from {saved['taken']}")
    known = {*saved["ignored"], *saved["files"]}
    hidden = [name for name in now["ignored"] if name not in known]
    covered = {*saved["ignored"], *hidden}
    hidden = [name for name in hidden
              if not any(f"{parent}/" in covered for parent in PurePosixPath(name).parents)]
    if hidden:
        print(f"Not checked: {count(len(hidden), 'new ignored path')}: {show(hidden)}")
    if failures:
        print("\n".join(f"FAIL {failure}" for failure in failures[:SHOWN]))
        if len(failures) > SHOWN:
            print(f"FAIL {len(failures) - SHOWN} more")
        return 1
    if moved:
        print(f"HEAD moved from {saved['head'] or 'no commits'} to {now['head']}")
    result = (f"{count(len(files), 'file')} changed, all in allowed paths: {show(files) or 'staging or commits only'}"
              if allow else "nothing changed")
    print(f"PASS {result} (ignored files not checked)")
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    save = commands.add_parser("snapshot", help="save the state of a checkout")
    save.add_argument("--out", type=Path, required=True, metavar="FILE",
                      help="new file, as an absolute path outside the checkout or ignored by Git")
    check = commands.add_parser("compare", help="report what changed since a snapshot")
    check.add_argument("file", type=Path, metavar="FILE", help="file saved by snapshot")
    check.add_argument("--allow", action="append", metavar="PATH",
                       help="file or folder that may change, relative to the root. Repeat for more")
    for command in (save, check):
        command.add_argument("--repo", type=Path, required=True, metavar="ROOT", help="root of the checkout")
    args = parser.parse_args(argv)  # Usage errors exit 2, the same as "could not check".
    if sys.version_info < (3, 11):
        raise CannotCheck("Python 3.11 or later is required")
    result = (snapshot(args.repo, args.out) if args.command == "snapshot"
              else compare(args.file, args.repo, args.allow))
    sys.stdout.flush()
    return result


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:  # Python would exit 1, which means FAIL.
        reason = str(error) if isinstance(error, CannotCheck) else f"{type(error).__name__}: {error}"
        print(f"CANNOT CHECK {reason}", file=sys.stderr)
        sys.exit(2)
