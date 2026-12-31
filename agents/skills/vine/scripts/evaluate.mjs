import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual as equal } from "node:util";
import { atLeast, atomic, helperIdentity, readJSON, safe, schema, sha } from "./common.mjs";
import { artifact, command } from "./foundation.mjs";
import { parseReport } from "./reports.mjs";

export function reportProblems(attempt, suite, role) {
  const problems = [];
  const full = role === "full",
    red = role === "red";
  if (
    (suite.produces || suite.artifact !== "none") &&
    attempt.artifact?.inputDigest !== attempt.pre.digest
  )
    problems.push("Seal does not identify the evaluated inputs");
  if (attempt.reports.length !== suite.reports.length)
    problems.push("Native report inventory differs");
  for (const r of attempt.reports) {
    const o = r.observation;
    if (r.status !== "valid" || !o) {
      problems.push(`Incomplete native report ${r.path}`);
      continue;
    }
    for (const code of r.issues)
      if (!red || code !== "suite-failed") problems.push(r.path + ": " + code);
    if (r.adapter === "json-status") continue;
    if (!o.executed.length || o.discovery !== "observed")
      problems.push("No observed scenario dispatch in " + r.path);
    if (!red && o.failed.length) problems.push("Failed scenarios in " + r.path);
    if (full) {
      if (o.selection !== "full" || o.skipped.length)
        problems.push("Skipped, filtered or unknown selection in " + r.path);
      if (o.scenarios.some((s) => s.expectation === "unknown"))
        problems.push("Unknown expectation in " + r.path);
    }
    if (r.adapter === "built") {
      if (!equal(o.executed, [...suite.expectedBoundaries].sort()))
        problems.push("Smoke boundary inventory differs from expectedBoundaries");
      if (
        r.seal?.buildId !== attempt.artifact?.buildId ||
        r.seal?.manifestSHA256 !== attempt.artifact?.digest
      )
        problems.push("Smoke report refers to another artifact");
    }
  }
  return problems;
}

export function context(root, p, current, head) {
  return {
    root,
    p,
    current,
    head,
    policyDigest: sha(fs.readFileSync(safe(root, ".vine/project.json"))),
    helper: helperIdentity(),
    artifacts: new Map(),
  };
}
function targeted(a, suite) {
  return (
    a.selection.length > 0 ||
    suite.filterEnv.some((key) => Object.hasOwn(a.environment, key)) ||
    a.reports.some((r) => r.observation?.selection === "filtered")
  );
}
function validTimes(a) {
  return (
    Number.isFinite(Date.parse(a.startedAt)) &&
    Number.isFinite(Date.parse(a.endedAt)) &&
    Date.parse(a.startedAt) <= Date.parse(a.endedAt)
  );
}

// Apply the same command, input and attachment contracts to both sides of a case.
// A historical red supplies its own captured policy and package snapshot.
export function inspect(ctx, dir, a, role = "full") {
  const { root, p, head, current } = ctx;
  const red = role === "red";
  const problems = [];
  if (a.id !== path.basename(dir) || a.project !== root || a.cwd !== root)
    problems.push("Attempt/project identity mismatch");
  if (!Object.hasOwn(p.suites, a.suite)) return ["Unknown suite"];
  const suite = p.suites[a.suite];
  if (a.evaluatedRevision !== head) problems.push("Evaluated revision changed");
  if (
    a.lifecycle !== "completed" ||
    a.signal !== null ||
    !Number.isInteger(a.exitCode) ||
    (red ? a.exitCode === 0 : a.exitCode !== 0)
  )
    problems.push(
      red ? "Red assertion/setup unconfirmed" : "Process did not complete successfully",
    );
  if (!validTimes(a)) problems.push("Invalid completion timestamps");
  if (
    a.pre.digest !== current.digest ||
    a.post?.digest !== current.digest ||
    sha(JSON.stringify(a.pre.entries)) !== a.pre.digest ||
    sha(JSON.stringify(a.post?.entries)) !== a.post?.digest
  )
    problems.push("Stale or changed-during-run inputs");
  if (
    a.policyDigest !== ctx.policyDigest ||
    a.helperDigest !== ctx.helper ||
    !atLeast(a.environment.node, p.runtime.node) ||
    !atLeast(a.environment.bun, p.runtime.bun)
  )
    problems.push(
      red
        ? "Red historical policy/helper/toolchain identity mismatch"
        : "Policy or helper changed, or runtime below project minimum",
    );
  if (role === "full" && targeted(a, suite))
    problems.push("Filtered selection cannot satisfy full obligation");
  const native = safe(dir, "native");
  if (
    a.selection.some((arg) => !suite.selection.some((pattern) => new RegExp(pattern).test(arg))) ||
    !equal(command(suite, native, suite.produces ? null : a.artifact, a.selection), a.argv)
  )
    problems.push(
      red
        ? "Red executed arguments differ from historical contract"
        : "Executed arguments differ from policy",
    );
  if (!red && (suite.artifact !== "none" || suite.produces)) {
    const key = suite.produces ?? suite.artifact;
    try {
      if (!ctx.artifacts.has(key)) ctx.artifacts.set(key, artifact(root, suite));
      if (!equal(ctx.artifacts.get(key), a.artifact))
        problems.push("Built artifact identity changed");
    } catch {
      problems.push("Built artifact unavailable");
    }
  }
  if (!a.logs.length) problems.push("Missing execution log");
  for (const log of a.logs) {
    try {
      if (sha(fs.readFileSync(safe(dir, log.path))) !== log.digest)
        problems.push("Execution log changed");
    } catch {
      problems.push("Execution log unavailable");
    }
  }
  for (const [i, spec] of suite.reports.entries()) {
    if (!equal(parseReport(native, spec, root), a.reports[i]))
      problems.push("Incomplete or altered native report " + spec.path);
  }
  return [...problems, ...reportProblems(a, suite, role)];
}

function reconcileAttempt(a, file) {
  if (a.lifecycle !== "started") return;
  try {
    process.kill(a.pid, 0);
  } catch (e) {
    if (e.code !== "ESRCH") return;
    a.lifecycle = "orphaned";
    a.endedAt = new Date().toISOString();
    a.limitations.push("Reconciled unresolved attempt after wrapper process disappeared");
    atomic(file, a);
  }
}

function history(ctx, required, { reconcile, history: details }) {
  const directory = safe(ctx.root, ctx.p.evidenceDir);
  const results = [];
  if (!fs.existsSync(directory)) return results;
  for (const id of fs.readdirSync(directory).sort()) {
    try {
      const dir = safe(directory, id),
        file = safe(dir, "attempt.json");
      if (!fs.existsSync(file)) continue;
      const a = schema("attempt", readJSON(file));
      if (reconcile) reconcileAttempt(a, file);
      const suite = ctx.p.suites[a.suite];
      const relevant =
        Object.hasOwn(ctx.p.suites, a.suite) &&
        a.project === ctx.root &&
        a.evaluatedRevision === ctx.head &&
        a.pre.digest === ctx.current.digest &&
        required.includes(a.suite);
      const result = {
        id,
        suite: a.suite,
        task: a.task,
        setup: a.setup,
        startedAt: a.startedAt,
        endedAt: a.endedAt,
        relevant,
        targeted: relevant && targeted(a, suite),
        limitations: a.reports.flatMap((r) => r.limitations),
      };
      results.push(result);
      // Avoid re-reading old logs, reports and seals for unrelated inputs.
      try {
        result.problems =
          relevant || details
            ? inspect(ctx, dir, a)
            : ["Outside requested suites or current input state"];
      } catch (e) {
        result.problems = ["Invalid evidence: " + e.message];
      }
    } catch (e) {
      results.push({
        id,
        suite: null,
        relevant: false,
        problems: ["Invalid attempt: " + e.message],
      });
    }
  }
  return results;
}

// A full pass must start after conflicting full attempts finish. Targeted
// diagnostics remain visible but cannot replace a full attempt in either direction.
export function evaluate(ctx, plan, options) {
  const attempts = history(ctx, plan.required, options);
  const selected = Object.create(null),
    conflicts = Object.create(null),
    blocked = Object.create(null);
  const chosen = new Map();
  for (const id of plan.required) {
    const candidates = attempts
      .filter((a) => a.relevant && a.suite === id && !a.targeted)
      .sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt));
    const pass = candidates.find((a) => !a.problems.length);
    const failures = candidates.filter((a) => a.problems.length);
    if (failures.length && pass) conflicts[id] = failures.map((a) => a.id);
    if (
      !pass ||
      failures.some((a) => !validTimes(a) || Date.parse(a.endedAt) >= Date.parse(pass.startedAt))
    ) {
      blocked[id] = pass
        ? "Conflicting full attempt requires a fresh rerun"
        : "No eligible full attempt";
    } else if (
      (options.task && pass.task !== options.task) ||
      (options.setup && pass.setup !== options.setup)
    ) {
      blocked[id] = "Latest full run belongs to a different task or setup";
    } else chosen.set(id, pass);
  }
  for (const [id, pass] of chosen) {
    const build = ctx.p.suites[id].buildSuite;
    if (
      build &&
      (!chosen.has(build) || Date.parse(chosen.get(build).endedAt) > Date.parse(pass.startedAt))
    ) {
      blocked[id] = "A matching build must precede the smoke run";
    } else selected[id] = pass.id;
  }
  const satisfied = plan.required.filter((id) => Object.hasOwn(selected, id));
  const missing = plan.required.filter((id) => !Object.hasOwn(selected, id));
  const staged = plan.applicability?.stagedDivergence ?? [];
  return {
    ...plan,
    attempts,
    selected,
    conflicts,
    blocked,
    satisfied,
    missing,
    complete: !missing.length && !staged.length,
    coverage: staged.length
      ? "Working files only. Resolve staged differences before completion."
      : "Working files",
    reuse: options.task
      ? "Latest full outcome must match the requested task"
      : "Latest full outcome across tasks for these inputs",
    inputDigest: ctx.current.digest,
    completion: "diagnostic-only",
    trust: "Local evidence requires independent review",
    acceptance: "not evaluated",
  };
}
