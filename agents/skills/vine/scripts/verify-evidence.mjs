import fs from "node:fs";
import {
  args,
  options,
  policy,
  manifest,
  readJSON,
  rootAt,
  safe,
  schema,
  sha,
  main,
} from "./common.mjs";
import { revision, changesSince } from "./snapshot.mjs";
import { plan } from "./plan.mjs";
import { context, evaluate, inspect } from "./evaluate.mjs";
import { associate } from "./cases.mjs";

export function inspectAttempt(root, p, current, dir, a, targeted = false) {
  return inspect(
    context(root, p, current, revision(root, "HEAD")),
    dir,
    schema("attempt", a),
    targeted ? "green" : "full",
  );
}

function check(root, opts) {
  const { trustedFile, caseFile } = opts;
  if (
    trustedFile &&
    sha(fs.readFileSync(trustedFile)) !== sha(fs.readFileSync(safe(root, ".vine/project.json")))
  )
    throw Error("Candidate policy differs from trusted policy. Independent approval required.");
  const p = policy(root, trustedFile);
  const c = caseFile ? schema("case", readJSON(caseFile)) : null;
  const head = revision(root, "HEAD");
  const snapshot =
    opts.scope === "task" ? changesSince(root, opts.base ?? c?.defectiveRevision, head) : null;
  const task = plan(p, { ...opts, surrounding: c?.surroundingSuites, snapshot });
  const ctx = context(root, p, manifest(root, p), head);
  const checks = evaluate(ctx, task, opts);
  if (c) {
    try {
      Object.assign(checks, associate(ctx, c, checks, opts));
    } catch (error) {
      Object.assign(checks, {
        case: c.id,
        association: "incomplete",
        complete: false,
        caseError: error.message,
      });
    }
  }
  return checks;
}

export function verify(
  root,
  scope,
  boundaries = [],
  reconcile = false,
  trustedFile = null,
  base = null,
) {
  return check(root, { scope, boundaries, reconcile, trustedFile, base });
}
export function verifyCase(root, caseFile, base = null, settings = {}) {
  const result = check(root, { ...settings, scope: "task", caseFile, base });
  if (result.caseError) throw Object.assign(Error(result.caseError), { checks: result });
  return result;
}

if (import.meta.main)
  main(() => {
    const a = args();
    options(a, [
      "root",
      "scope",
      "boundaries",
      "case",
      "replay-root",
      "reconcile",
      "trusted-policy",
      "trusted-policy-sha256",
      "diagnostic",
      "base",
      "trusted-base",
      "full",
      "task",
      "setup",
      "history",
    ]);
    const root = rootAt(a.root),
      diagnostic = a.diagnostic === "true";
    const trustedFile = a["trusted-policy"],
      baselineDigest = a["trusted-policy-sha256"],
      trustedBase = a["trusted-base"];
    const scope = a.scope ?? (!diagnostic || a.case ? "task" : "routine");
    if (scope !== "task" && (!diagnostic || a.case || a.base || trustedBase || a.full === "true"))
      throw Error("Completion, cases, bases and --full require task scope");
    if (a["replay-root"] && !a.case) throw Error("--replay-root requires --case");
    if (!diagnostic || baselineDigest) {
      if (!trustedFile || !/^[a-f0-9]{64}$/.test(baselineDigest ?? ""))
        throw Error(
          "Completion requires --trusted-policy and independently supplied --trusted-policy-sha256. Use --diagnostic true for local inspection.",
        );
      if (
        sha(fs.readFileSync(trustedFile)) !== baselineDigest ||
        sha(fs.readFileSync(safe(root, ".vine/project.json"))) !== baselineDigest
      )
        throw Error("Candidate or baseline differs from approved policy digest");
    }
    if (!diagnostic || trustedBase) {
      if (
        !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(trustedBase ?? "") ||
        revision(root, trustedBase) !== trustedBase
      )
        throw Error("Completion requires --trusted-base full commit identity");
      if (a.base && revision(root, a.base) !== trustedBase)
        throw Error("--base differs from trusted change baseline");
    }
    const result = check(root, {
      scope,
      caseFile: a.case,
      base: trustedBase ?? a.base,
      boundaries: a.boundaries?.split(",") ?? [],
      full: a.full === "true",
      task: a.task,
      setup: a.setup,
      history: a.history === "true",
      reconcile: a.reconcile === "true",
      replayRoot: a["replay-root"] && fs.realpathSync(a["replay-root"]),
      trustedFile,
    });
    Object.assign(result, {
      completion: diagnostic ? "diagnostic-only" : "approved-policy obligations evaluated",
      baselineDigest: baselineDigest ?? null,
      trustedBase: trustedBase ?? null,
    });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.complete ? 0 : 1;
  });
