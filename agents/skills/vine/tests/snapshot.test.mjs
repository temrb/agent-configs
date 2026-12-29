import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { policy, manifest, atomic, readJSON } from "../scripts/common.mjs";
import { verify } from "../scripts/verify-evidence.mjs";
import { audit } from "../scripts/audit-test-diff.mjs";
import { fixture, git, invoke } from "./fixtures.mjs";

test("verification identity includes dirty/untracked, deletion, modes and symlink targets, excludes secrets", (t) => {
  const root = fixture(t),
    p = policy(root),
    original = manifest(root, p).digest;
  fs.writeFileSync(path.join(root, ".dev.vars"), "SECRET=never-ingest");
  fs.writeFileSync(path.join(root, ".env"), "SECRET=never-ingest");
  assert.equal(manifest(root, p).digest, original);
  fs.chmodSync(path.join(root, "proof.mjs"), 0o755);
  assert.notEqual(manifest(root, p).digest, original);
  fs.chmodSync(path.join(root, "proof.mjs"), 0o644);
  fs.symlinkSync("proof.mjs", path.join(root, "link"));
  const one = manifest(root, p).digest;
  fs.unlinkSync(path.join(root, "link"));
  fs.symlinkSync("other", path.join(root, "link"));
  assert.notEqual(manifest(root, p).digest, one);
  fs.unlinkSync(path.join(root, "link"));
  fs.unlinkSync(path.join(root, "proof.mjs"));
  assert.ok(manifest(root, p).entries.some((e) => e.path === "proof.mjs" && e.kind === "deleted"));
});

test("complete diff includes staged/unstaged/untracked renamed/deleted files and safe expected failures", (t) => {
  const root = fixture(t);
  fs.renameSync(path.join(root, "proof.mjs"), path.join(root, "renamed with space.mjs"));
  git(root, "add", "-A");
  fs.writeFileSync(
    path.join(root, "new\ncase.test.ts"),
    'test.fails("case",()=>expect(false).toBe(true));',
  );
  fs.appendFileSync(path.join(root, "renamed with space.mjs"), "// unstaged");
  const result = audit(root, "HEAD");
  assert.ok(result.changedPaths.includes("proof.mjs"));
  assert.ok(result.changedPaths.includes("new\ncase.test.ts"));
  const changes = result.protectedChanges.find((c) => c.path === "new\ncase.test.ts").findings;
  assert.ok(changes.some((s) => s.includes("Expected-failure")));
  assert.ok(!changes.some((s) => s.includes("Skip/quarantine")));
});

test("verification input globs include hidden policy, CI and nested dotfiles", (t) => {
  const root = fixture(t),
    p = policy(root),
    original = manifest(root, p);
  assert.ok(original.entries.some((e) => e.path === ".vine/project.json"));
  fs.mkdirSync(path.join(root, ".github/workflows"), { recursive: true });
  fs.writeFileSync(path.join(root, ".github/workflows/verify.yml"), "changed CI");
  assert.notEqual(manifest(root, p).digest, original.digest);
  fs.mkdirSync(path.join(root, "src"));
  fs.writeFileSync(path.join(root, "src/.instructions"), "changed instructions");
  assert.ok(manifest(root, p).entries.some((e) => e.path === "src/.instructions"));
});

test("patch identity includes executable modes and symlink targets without following them", (t) => {
  const root = fixture(t);
  fs.appendFileSync(path.join(root, "proof.mjs"), "// changed");
  const before = audit(root, "HEAD").patchDigest;
  fs.chmodSync(path.join(root, "proof.mjs"), 0o755);
  assert.notEqual(audit(root, "HEAD").patchDigest, before);
  fs.symlinkSync("/nonexistent/private-target", path.join(root, "test-link"));
  const one = audit(root, "HEAD").patchDigest;
  fs.unlinkSync(path.join(root, "test-link"));
  fs.symlinkSync("/different/private-target", path.join(root, "test-link"));
  assert.notEqual(audit(root, "HEAD").patchDigest, one);
});

test("credential stores are never ingested into input manifests", (t) => {
  const root = fixture(t),
    p = policy(root),
    digest = manifest(root, p).digest;
  for (const file of [
    ".npmrc",
    ".pypirc",
    ".netrc",
    ".git-credentials",
    "credentials.json",
    ".codex/auth.json",
  ]) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, "synthetic-private-value");
  }
  assert.equal(manifest(root, p).digest, digest);
});

test("explicit ignored nonsecret inputs override broad exclusions", (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, ".cloudflare"));
  const input = ".cloudflare/required-fixture.json";
  fs.writeFileSync(path.join(root, input), "first");
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.inputs.extra = [input];
  atomic(path.join(root, ".vine/project.json"), p);
  p.inputs.relevant = [input];
  atomic(path.join(root, ".vine/project.json"), p);
  const before = manifest(root, policy(root));
  assert.ok(before.entries.some((e) => e.path === input));
  fs.writeFileSync(path.join(root, input), "changed");
  assert.notEqual(manifest(root, policy(root)).digest, before.digest);
  p.inputs.extra = [".env"];
  fs.writeFileSync(path.join(root, ".env"), "synthetic private content");
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /Secret cannot/);
});

test("application authority is protected even outside protected globs", (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, "authority.md"), "acceptance requirements");
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.authority = ["authority.md"];
  p.protected = ["tests/**"];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.ok(audit(root, "HEAD").protectedChanges.some((c) => c.path === "authority.md"));
});

test("sensitive patch exclusions prevent exception binding", async (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, ".npmrc"), "private value");
  const result = audit(root, "HEAD");
  assert.equal(result.patchIdentityComplete, false);
  const { exceptionRequest } = await import("../scripts/audit-test-diff.mjs");
  assert.throws(() => exceptionRequest(result, "unused.json"), /identity incomplete/);
});

test("explicit sensitive paths are never ingested and block patch exception binding", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.inputs.sensitive = ["private/**"];
  atomic(path.join(root, ".vine/project.json"), p);
  const original = manifest(root, p).digest;
  for (const file of [
    "private/custom.json",
    "service-account.json",
    "secrets.yaml",
    "api-token.txt",
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), "synthetic private bytes");
  }
  assert.equal(manifest(root, p).digest, original);
  assert.equal(audit(root, "HEAD").patchIdentityComplete, false);
  p.inputs.sensitive.push("package.json");
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /Secret cannot/);
  p.inputs.sensitive.pop();
  p.authority = ["private/custom.json"];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /Secret cannot/);
});

test("index-only removal is audited and cannot borrow a worktree pass", async (t) => {
  const root = fixture(t, [], "node proof.mjs", (p, dir) => {
    fs.writeFileSync(path.join(dir, "db.mjs"), "assert(true);");
    p.suites.db = { ...p.suites.unit };
    p.boundaries.db = ["db"];
    p.routing = [{ id: "database", patterns: ["db.mjs"], boundaries: ["db"] }];
  });
  const clean = audit(root, "HEAD");
  await invoke(root);
  const file = path.join(root, "db.mjs");
  fs.writeFileSync(file, "// removed");
  git(root, "add", "db.mjs");
  fs.writeFileSync(file, "assert(true);");
  const result = audit(root, "HEAD");
  assert.deepEqual(result.changedPaths, ["db.mjs"]);
  assert.deepEqual(result.stagedDivergence, ["db.mjs"]);
  assert.notEqual(clean.patchDigest, result.patchDigest);
  assert.match(result.protectedChanges[0].findings.join(" "), /Assertion syntax removed/);
  const checks = verify(root, "task", [], false, null, "HEAD");
  assert.deepEqual(checks.required, ["unit", "db"]);
  assert.deepEqual(checks.applicability.stagedDivergence, ["db.mjs"]);
  assert.equal(checks.complete, false);
});

test("nested project uses project-relative paths for routing and baseline reads", (t) => {
  const repo = fixture(t);
  const root = path.join(repo, "app");
  fs.mkdirSync(root);
  for (const name of [".vine", "package.json", "proof.mjs"])
    fs.cpSync(path.join(repo, name), path.join(root, name), { recursive: true });
  const p = policy(root);
  p.routing = [{ id: "logic", patterns: ["proof.mjs"], boundaries: ["logic"] }];
  atomic(path.join(root, ".vine/project.json"), p);
  git(repo, "add", "app");
  git(
    repo,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=f@example.invalid",
    "commit",
    "-qm",
    "app",
  );
  fs.writeFileSync(path.join(root, "proof.mjs"), 'test.only("focused",()=>{});');
  fs.writeFileSync(path.join(repo, "outside"), "unrelated");
  const result = audit(root, "HEAD");
  assert.deepEqual(result.changedPaths, ["proof.mjs"]);
  assert.match(result.protectedChanges[0].findings.join(" "), /Focused/);
  assert.deepEqual(verify(root, "task", [], false, null, "HEAD").applicability.rules, ["logic"]);
});

test("large baseline blobs have distinct identities and retain protected findings", (t) => {
  const root = fixture(t),
    file = path.join(root, "proof.mjs");
  const digests = ["a", "b"].map((value) => {
    fs.writeFileSync(file, "assert(true);" + value.repeat(2 * 1024 * 1024));
    git(root, "add", ".");
    git(
      root,
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=f@example.invalid",
      "commit",
      "-qm",
      "large",
    );
    fs.writeFileSync(file, "// small");
    const result = audit(root, "HEAD");
    assert.equal(result.patchIdentityComplete, true);
    assert.match(result.protectedChanges[0].findings.join(" "), /Assertion syntax removed/);
    return result.patchDigest;
  });
  assert.notEqual(...digests);
});

test("candidate policy cannot conceal removed protections from the diff", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.protected = [];
  atomic(path.join(root, ".vine/project.json"), p);
  fs.unlinkSync(path.join(root, "proof.mjs"));
  assert.deepEqual(
    audit(root, "HEAD").protectedChanges.map((c) => c.path),
    [".vine/project.json", "proof.mjs"],
  );
});

test("sensitive aliases are rejected before opening files", (t) => {
  const root = fixture(t),
    p = policy(root);
  fs.mkdirSync(path.join(root, "private"));
  fs.writeFileSync(path.join(root, "private/item"), "synthetic");
  p.inputs.sensitive = ["private/**"];
  for (const name of ["./private/item", "private//item", "private/./item"]) {
    p.inputs.extra = [name];
    atomic(path.join(root, ".vine/project.json"), p);
    assert.throws(() => policy(root), /canonical|Secret/);
    assert.throws(() => manifest(root, p), /canonical|Secret/);
  }
});

test("untracked VINE captures never reroute docs or change the review digest", async (t) => {
  const root = fixture(t, [], "node proof.mjs", (p, dir) => {
    p.documentationPaths = ["docs/**"];
    fs.writeFileSync(path.join(dir, ".gitignore"), "");
  });
  fs.mkdirSync(path.join(root, "docs"));
  fs.writeFileSync(path.join(root, "docs/guide.md"), "guide");
  const before = audit(root, "HEAD");
  await invoke(root);
  assert.equal(audit(root, "HEAD").patchDigest, before.patchDigest);
  assert.equal(verify(root, "task", [], false, null, "HEAD").scope, "documentation");
});

test("review survives removed scripts, authorities and policy while execution still stops", (t) => {
  const root = fixture(t, [], "node proof.mjs", (p, dir) => {
    p.authority = ["requirements.md"];
    p.protected = [];
    fs.writeFileSync(path.join(dir, "requirements.md"), "guarantee");
  });
  fs.unlinkSync(path.join(root, "requirements.md"));
  atomic(path.join(root, "package.json"), { scripts: {} });
  assert.throws(() => policy(root), /Missing authority/);
  assert.deepEqual(
    audit(root, "HEAD").protectedChanges.map((c) => c.path),
    ["package.json", "requirements.md"],
  );
  fs.unlinkSync(path.join(root, ".vine/project.json"));
  const result = audit(root, "HEAD");
  assert.equal(result.protection.candidate, null);
  assert.deepEqual(
    result.protectedChanges.map((c) => c.path),
    [".vine/project.json", "package.json", "requirements.md"],
  );
});

test("missing Git objects stop review", async (t) => {
  const { readBlobs } = await import("../scripts/snapshot.mjs");
  const root = fixture(t);
  assert.throws(() => readBlobs(root, ["1".repeat(40)]), /Incomplete Git blob/);
});

test("staging a different version of a protected file invalidates exception binding", async (t) => {
  const { exceptionRequest } = await import("../scripts/audit-test-diff.mjs");
  const root = fixture(t);
  const file = path.join(root, "proof.mjs");
  fs.writeFileSync(file, "// staged one");
  git(root, "add", "proof.mjs");
  fs.writeFileSync(file, "// same worktree");
  const first = audit(root, "HEAD");
  const request = path.join(root, ".cloudflare/vine-local/request.json");
  atomic(request, {
    invariant: "one",
    reason: "change",
    replacementEvidence: "other",
    scope: "test",
    owner: "project",
    expiry: "permanent",
    retirementRationale: "new requirement",
    patchDigest: first.patchDigest,
    approvalReference: "record",
  });
  assert.match(exceptionRequest(first, request).approval, /unverified/);
  fs.writeFileSync(file, "// staged two");
  git(root, "add", "proof.mjs");
  fs.writeFileSync(file, "// same worktree");
  assert.throws(() => exceptionRequest(audit(root, "HEAD"), request), /another patch/);
});
