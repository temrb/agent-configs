import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { policy, atomic, readJSON, sha } from "../scripts/common.mjs";
import { verify } from "../scripts/verify-evidence.mjs";
import { audit } from "../scripts/audit-test-diff.mjs";
import { source, fixture, git, invoke } from "./fixtures.mjs";

test("trusted policy changes and exceptions bound to another patch are rejected", async (t) => {
  const root = fixture(t);
  await invoke(root);
  const trusted = path.join(os.tmpdir(), `vine-trusted-${Date.now()}.json`);
  fs.copyFileSync(path.join(root, ".vine/project.json"), trusted);
  t.after(() => fs.rmSync(trusted, { force: true }));
  assert.deepEqual(verify(root, "routine", [], false, trusted).missing, []);
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.scopes.routine = [];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => verify(root, "routine", [], false, trusted), /differs from trusted/);
  fs.copyFileSync(trusted, path.join(root, ".vine/project.json"));
  const { exceptionRequest } = await import("../scripts/audit-test-diff.mjs");
  const request = path.join(root, "exception.json");
  atomic(request, {
    invariant: "coverage",
    reason: "retirement",
    replacementEvidence: "review",
    scope: "task",
    owner: "maintainer",
    expiry: "permanent",
    retirementRationale: "removed feature",
    patchDigest: "wrong",
    approvalReference: "external-review",
  });
  assert.throws(() => exceptionRequest(audit(root, "HEAD"), request), /another patch/);
});

test("applicability defaults to routine and adds owning boundary obligations", (t) => {
  const root = fixture(t),
    p = readJSON(path.join(root, ".vine/project.json"));
  p.routing = [{ id: "app", patterns: ["routes/**"], boundaries: ["logic"] }];
  atomic(path.join(root, ".vine/project.json"), p);
  fs.mkdirSync(path.join(root, "routes"));
  fs.writeFileSync(path.join(root, "routes/index.ts"), "// behavior");
  const r = verify(root, "task", [], false, null, "HEAD");
  assert.equal(r.scope, "routine");
  assert.ok(r.applicability.rules.includes("app"));
  assert.throws(() => verify(root, "task"), /requires --base/);
});

test("instruction Markdown never uses documentation routing", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.documentationPaths = ["**/*.md"];
  atomic(path.join(root, ".vine/project.json"), p);
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=f@example.invalid",
    "commit",
    "-qm",
    "routing",
  );
  for (const name of [
    "AGENTS.md",
    "AGENTS.override.md",
    "pkg/.agents/skills/demo/references/example.md",
    "agents/skills/demo/SKILL.md",
    "unknown.md",
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), "instructions");
    if (name !== "unknown.md")
      assert.equal(
        verify(root, "task", [], false, null, "HEAD").applicability.documentationOnly,
        false,
      );
    fs.unlinkSync(path.join(root, name));
  }
  fs.mkdirSync(path.join(root, "docs"));
  fs.writeFileSync(path.join(root, "docs/guide.md"), "guide");
  assert.equal(verify(root, "task", [], false, null, "HEAD").applicability.documentationOnly, true);
});

test("completion CLI binds policy, task scope and independently supplied base", async (t) => {
  const root = fixture(t),
    cli = path.join(source, "scripts/verify-evidence.mjs");
  const baseline = path.join(os.tmpdir(), `vine-policy-${path.basename(root)}.json`);
  t.after(() => fs.rmSync(baseline, { force: true }));
  fs.copyFileSync(path.join(root, ".vine/project.json"), baseline);
  const digest = sha(fs.readFileSync(baseline)),
    base = git(root, "rev-parse", "HEAD");
  const call = (extra) =>
    execFileSync(process.execPath, [cli, "--root", root, ...extra], { stdio: "pipe" });
  const approved = [
    "--trusted-policy",
    baseline,
    "--trusted-policy-sha256",
    digest,
    "--trusted-base",
    base,
  ];
  assert.throws(() => call([]), /Command failed/);
  await invoke(root);
  assert.equal(JSON.parse(call(approved)).baselineDigest, digest);
  assert.throws(() => call([...approved, "--scope", "documentation"]), /Command failed/);
  const wrongDigest = [...approved];
  wrongDigest[3] = "0".repeat(64);
  assert.throws(() => call(wrongDigest), /Command failed/);
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=f@example.invalid",
    "commit",
    "--allow-empty",
    "-qm",
    "next",
  );
  assert.throws(() => call([...approved, "--base", "HEAD"]), /Command failed/);
});

test("task routing preserves both sides of renames and all unmatched paths", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.routing = [{ id: "original", patterns: ["proof.mjs"], boundaries: ["logic"] }];
  atomic(path.join(root, ".vine/project.json"), p);
  fs.renameSync(path.join(root, "proof.mjs"), path.join(root, "renamed.mjs"));
  p.inputs.relevant = ["*.mjs"];
  atomic(path.join(root, ".vine/project.json"), p);
  git(root, "add", "-A");
  const result = verify(root, "task", [], false, null, "HEAD");
  assert.ok(result.applicability.changedPaths.includes("proof.mjs"));
  assert.ok(result.applicability.changedPaths.includes("renamed.mjs"));
  assert.deepEqual(result.applicability.rules, ["original"]);
  assert.ok(result.applicability.unmatchedBehavioralChanges.includes("renamed.mjs"));
});

test("task input completeness rejects unclassified new and tracked files, lists explicit exclusions", async (t) => {
  const root = fixture(t),
    p = policy(root);
  fs.writeFileSync(path.join(root, "feature.mjs"), "original");
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=f@example.invalid",
    "commit",
    "-qm",
    "feature",
  );
  p.inputs.include = ["proof.mjs"];
  atomic(path.join(root, ".vine/project.json"), p);
  await invoke(root);
  fs.writeFileSync(path.join(root, "feature.mjs"), "changed");
  assert.throws(() => verify(root, "task", [], false, null, "HEAD"), /omitted.*feature.mjs/);
  p.inputs.exclude.push("feature.mjs");
  atomic(path.join(root, ".vine/project.json"), p);
  assert.ok(
    verify(root, "task", [], false, null, "HEAD").applicability.exclusions.includes("feature.mjs"),
  );
  fs.writeFileSync(path.join(root, "new.mjs"), "new");
  assert.throws(() => verify(root, "task", [], false, null, "HEAD"), /omitted.*new.mjs/);
});

test("authority Markdown remains behavioral despite passive documentation globs", (t) => {
  const root = fixture(t),
    p = policy(root);
  fs.writeFileSync(path.join(root, "requirements.md"), "requirements");
  p.authority = ["requirements.md"];
  p.documentationPaths = ["**/*.md"];
  atomic(path.join(root, ".vine/project.json"), p);
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=f@example.invalid",
    "commit",
    "-qm",
    "authority",
  );
  fs.appendFileSync(path.join(root, "requirements.md"), " changed guarantee");
  assert.equal(
    verify(root, "task", [], false, null, "HEAD").applicability.documentationOnly,
    false,
  );
});

test("custom instruction trees stay behavioral even with overlapping documentation globs", (t) => {
  const root = fixture(t, [], "node proof.mjs", (p) => {
    p.documentationPaths = ["**/*.md"];
    p.instructionPaths = ["handbook/agents.md", "guidance/**"];
    p.scopes.documentation = [];
  });
  const doc = path.join(root, "guide.md");
  fs.writeFileSync(doc, "passive");
  assert.equal(verify(root, "task", [], false, null, "HEAD").scope, "documentation");
  atomic(path.join(root, "guidance/review.md"), "review instructions");
  const task = verify(root, "task", [], false, null, "HEAD");
  assert.equal(task.scope, "routine");
  assert.deepEqual(task.applicability.unmatchedBehavioralChanges, ["guidance/review.md"]);
});

test("successful working checks alone do not cover a different staged file", async (t) => {
  const root = fixture(t);
  const file = path.join(root, "proof.mjs");
  fs.writeFileSync(file, "throw Error('pending');");
  git(root, "add", "proof.mjs");
  fs.writeFileSync(file, "console.log('verified');");
  await invoke(root);
  const checks = verify(root, "task", [], false, null, "HEAD");
  assert.deepEqual(checks.missing, []);
  assert.equal(checks.complete, false);
  git(root, "add", "proof.mjs");
  assert.equal(verify(root, "task", [], false, null, "HEAD").complete, true);
});
