import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { canonical, controls, git, matches, safe, secret, sha } from "./common.mjs";

const paths = (output) => output.split("\0").filter(Boolean);
const unique = (names) => [...new Set(names)].sort();

// These names are reserved for VINE's own local output. A tracked edit to
// those paths is still part of the proposal.
export function runtimeOutput(name) {
  return (
    name === ".vine/install.json" ||
    /^\.cloudflare\/vine-(?:evidence|install|local)(?:\/|$)/.test(name)
  );
}

export function inputKind(p, name) {
  if (secret(name, p.inputs.sensitive)) return "sensitive";
  if (controls(p).includes(name) || p.inputs.extra.includes(name)) return "included";
  if (p.inputs.exclude.some((pattern) => matches(name, pattern))) return "excluded";
  return p.inputs.include.some((pattern) => matches(name, pattern)) ? "included" : "omitted";
}

export function workFile(root, name) {
  safe(root, path.dirname(name));
  const target = path.join(root, name);
  const st = fs.lstatSync(target, { throwIfNoEntry: false });
  if (!st) return { entry: { path: name, kind: "deleted" }, bytes: null };
  const mode = st.mode & 0o111;
  if (st.isSymbolicLink()) {
    const link = fs.readlinkSync(target);
    return { entry: { path: name, kind: "symlink", target: link, mode }, bytes: Buffer.from(link) };
  }
  if (!st.isFile()) throw Error("Non-file verification input " + name);
  const bytes = fs.readFileSync(target);
  return { entry: { path: name, kind: "file", digest: sha(bytes), mode }, bytes };
}

export function manifest(root, p) {
  const mandatory = controls(p);
  const declared = [...mandatory, ...p.inputs.extra];
  for (const name of declared) {
    if (secret(canonical(name), p.inputs.sensitive))
      throw Error("Secret cannot be a verification input: " + name);
    if (runtimeOutput(name)) throw Error("Runtime output cannot be a verification input: " + name);
  }
  const tracked = paths(git(root, "ls-files", "-z", "--cached", "--", "."));
  const names = unique([
    ...tracked,
    ...untracked(root).filter((name) => !runtimeOutput(name)),
    ...declared,
  ]);
  const entries = names
    .filter((name) => inputKind(p, name) === "included")
    .map((name) => workFile(root, name).entry);
  for (const pattern of p.inputs.relevant) {
    if (!entries.some((e) => !mandatory.includes(e.path) && matches(e.path, pattern)))
      throw Error("Relevant source/test coverage missing: " + pattern);
  }
  return { digest: sha(JSON.stringify(entries)), entries };
}
function untracked(root) {
  return paths(git(root, "ls-files", "-z", "--others", "--exclude-standard", "--", "."));
}

export function revision(root, base) {
  return git(root, "rev-parse", "--verify", "--end-of-options", base + "^{commit}").trim();
}

// Git's raw format provides the complete mode and object identity of each
// committed/index side. The worktree itself is read separately.
function diff(root, ...args) {
  const fields = paths(
    git(
      root,
      "diff",
      "--raw",
      "--relative",
      "--no-abbrev",
      "--no-renames",
      "--no-ext-diff",
      "-z",
      ...args,
      "--",
      ".",
    ),
  );
  const changes = new Map();
  for (let i = 0; i < fields.length; i += 2) {
    const [oldMode, newMode, oldId, newId, status] = fields[i].slice(1).split(" ");
    const name = fields[i + 1];
    if (
      !name ||
      !["A", "D", "M", "T"].includes(status) ||
      oldMode === "160000" ||
      newMode === "160000"
    )
      throw Error("Unsupported or unresolved Git input: " + name);
    const side = (mode, id) => (mode === "000000" ? null : { mode, id });
    changes.set(name, { before: side(oldMode, oldId), after: side(newMode, newId) });
  }
  return changes;
}
export function changesSince(root, base, head = revision(root, "HEAD")) {
  if (!base) throw Error("Task scope requires --base for complete applicability");
  const targetHead = revision(root, base);
  const mergeBase = git(root, "merge-base", targetHead, head).trim();
  const indexed = diff(root, "--cached", mergeBase);
  const staged = mergeBase === head ? indexed : diff(root, "--cached", head);
  const dirty = diff(root);
  const added = untracked(root);
  const pending = new Set([...dirty.keys(), ...added]);
  const indexPaths = unique([...indexed.keys(), ...staged.keys()]);
  const changes = new Map();
  for (const name of unique([
    ...indexPaths,
    ...dirty.keys(),
    ...added.filter((n) => !runtimeOutput(n)),
  ])) {
    const pair = indexed.get(name);
    // An unstaged-only change starts from the unchanged index blob.
    const original = dirty.get(name)?.before ?? staged.get(name)?.after ?? null;
    changes.set(name, pair ?? { before: original, after: original });
  }
  return {
    targetHead,
    mergeBase,
    testedHead: head,
    changes,
    changedPaths: [...changes.keys()],
    stagedPaths: [...staged.keys()],
    unstagedPaths: [...dirty.keys()],
    untrackedPaths: added.filter((n) => !runtimeOutput(n)),
    stagedDivergence: [...staged.keys()].filter((name) => pending.has(name)),
  };
}

// Only request protected, nonsensitive blobs. Batch framing is byte-based,
// so filenames, NULs and newlines in content cannot desynchronize the reader.
export function readBlobs(root, objectIds) {
  const ids = unique(objectIds);
  const blobs = new Map();
  if (!ids.length) return blobs;
  const bytes = execFileSync("git", ["-C", root, "cat-file", "--batch"], {
    input: ids.join("\n") + "\n",
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
  let offset = 0;
  for (const id of ids) {
    const end = bytes.indexOf(10, offset);
    const [actual, type, length] = bytes.toString("ascii", offset, end).split(" ");
    const next = end + 1 + Number(length);
    if (
      actual !== id ||
      type !== "blob" ||
      end < 0 ||
      !Number.isSafeInteger(next) ||
      bytes[next] !== 10
    )
      throw Error("Incomplete Git blob for review: " + id);
    blobs.set(id, bytes.subarray(end + 1, next));
    offset = next + 1;
  }
  return blobs;
}
