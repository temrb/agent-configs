import fs from "node:fs";
import {
  matches,
  controls,
  args,
  options,
  rootAt,
  readPolicy,
  safe,
  sha,
  main,
  readJSON,
  validate,
  secret,
} from "./common.mjs";
import { changesSince, readBlobs, workFile } from "./snapshot.mjs";

function findingsFor(name, before, after) {
  const findings = [];
  if (after === null) findings.push("Protected input deleted");
  if (before === null) findings.push("Protected input added; review discovery/ownership");
  const count = (text, re) => [...(text ?? "").matchAll(re)].length;
  if (
    count(after, /\b(?:it|test|describe)\.skip\b|\b(?:xit|xtest|xdescribe)\s*\(/g) >
    count(before, /\b(?:it|test|describe)\.skip\b|\b(?:xit|xtest|xdescribe)\s*\(/g)
  )
    findings.push("Skip/quarantine syntax increased");
  if (count(after, /\b(?:it|test)\.fails\b/g) !== count(before, /\b(?:it|test)\.fails\b/g))
    findings.push("Expected-failure declarations changed (not skips)");
  if (count(after, /\b(?:assert|expect)\s*[.(]/g) < count(before, /\b(?:assert|expect)\s*[.(]/g))
    findings.push("Assertion syntax removed; semantic review required");
  if (
    /workerd|runner|harness|vitest|playwright|workflow|package\.json|\.vine|\/scripts\//.test(name)
  )
    findings.push("Execution, dispatch or policy input changed");
  if (
    count(after, /\b(?:it|test|describe)\.only\b|\b(?:fit|fdescribe)\s*\(/g) >
    count(before, /\b(?:it|test|describe)\.only\b|\b(?:fit|fdescribe)\s*\(/g)
  )
    findings.push("Focused test selection increased");
  if (!findings.length)
    findings.push("Protected expectations/fixtures changed; review retained guarantees");
  return findings;
}

function protection(p) {
  return { authority: controls(p), protected: p.protected, sensitive: p.inputs.sensitive ?? [] };
}
export function audit(root, base) {
  if (!base) throw Error("Pass --base appropriate target revision");
  // A missing package script or authority file is itself a review finding.
  // Validate policy shape without requiring the candidate to be executable.
  const p = fs.existsSync(safe(root, ".vine/project.json")) ? readPolicy(root) : null;
  const { changes, ...snapshot } = changesSince(root, base);
  const candidate = p ? protection(p) : null;
  const historical = [];
  const config = changes.get(".vine/project.json");
  if (config) {
    const ids = [config.before, config.after].filter(Boolean).map((side) => side.id);
    for (const bytes of readBlobs(root, ids).values()) {
      const prior = JSON.parse(bytes);
      if (!Array.isArray(prior.protected) || !Array.isArray(prior.authority))
        throw Error("Cannot determine historical protections");
      historical.push(protection(prior));
    }
  }
  const policies = candidate ? [candidate, ...historical] : historical;
  if (!policies.length) throw Error("No current or baseline review policy");
  const protectedPaths = new Set(),
    excludedSensitivePaths = new Set(),
    ids = [];
  for (const [name, { before, after }] of changes) {
    if (policies.some((r) => secret(name, r.sensitive))) {
      excludedSensitivePaths.add(name);
    } else if (
      policies.some(
        (r) => r.authority.includes(name) || r.protected.some((pattern) => matches(name, pattern)),
      )
    ) {
      protectedPaths.add(name);
      for (const side of [before, after]) if (side) ids.push(side.id);
    }
  }
  const blobs = readBlobs(root, ids);
  const patchEntries = [],
    protectedChanges = [];
  for (const [name, { before, after }] of changes) {
    if (excludedSensitivePaths.has(name)) {
      patchEntries.push([name, "secret-excluded"]);
      continue;
    }
    const { entry, bytes } = workFile(root, name);
    patchEntries.push([name, before, after, entry]);
    if (!protectedPaths.has(name)) continue;
    const prior = before ? blobs.get(before.id).toString("utf8") : null;
    const index = after ? blobs.get(after.id).toString("utf8") : null;
    const work = bytes?.toString("utf8") ?? null;
    const findings = findingsFor(name, prior, work);
    if (snapshot.stagedDivergence.includes(name)) {
      findings.push(...findingsFor(name, prior, index).map((message) => "Index: " + message));
      findings.push("Staged content differs from the tested working file");
    }
    protectedChanges.push({ path: name, findings });
  }
  return {
    mode: p?.mode ?? "advisory/manual-review",
    ...snapshot,
    patchDigest: sha(JSON.stringify(patchEntries)),
    patchIdentityComplete: !excludedSensitivePaths.size,
    excludedSensitivePaths: [...excludedSensitivePaths],
    protectedChanges,
    protection: { candidate, historical },
    limitations: [
      "Syntax checks cannot prove retained behavior or scenario reachability.",
      "Renames contribute both paths. Manually verify approval and patch binding.",
    ],
  };
}
export function exceptionRequest(result, filename) {
  if (!result.patchIdentityComplete)
    throw Error(
      "Patch identity incomplete: sensitive changes require independent review and protected binding",
    );
  const value = readJSON(filename);
  const text = { type: "string", minLength: 1 };
  const fields = [
    "invariant",
    "reason",
    "replacementEvidence",
    "scope",
    "owner",
    "expiry",
    "retirementRationale",
    "patchDigest",
    "approvalReference",
  ];
  validate(value, {
    type: "object",
    additionalProperties: false,
    required: fields,
    properties: Object.fromEntries(fields.map((key) => [key, text])),
  });
  if (value.patchDigest !== result.patchDigest) throw Error("Exception is bound to another patch");
  if (
    value.expiry !== "permanent" &&
    (!Number.isFinite(Date.parse(value.expiry)) || Date.parse(value.expiry) <= Date.now())
  )
    throw Error("Exception expired or expiry invalid");
  return {
    ...value,
    approval:
      "unverified; maintainer must independently authenticate approvalReference and patch binding",
  };
}
if (import.meta.main)
  main(() => {
    const a = args();
    options(a, ["root", "base", "exception"]);
    const result = audit(rootAt(a.root), a.base);
    if (a.exception) result.exception = exceptionRequest(result, a.exception);
    console.log(JSON.stringify(result, null, 2));
  });
