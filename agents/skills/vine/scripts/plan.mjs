import { matches } from "./common.mjs";
import { inputKind } from "./snapshot.mjs";

function passive(p, name) {
  return (
    name.endsWith(".md") &&
    !p.authority.includes(name) &&
    !/(^|\/)(?:AGENTS(?:\.override)?|SKILL|CLAUDE(?:\.local)?|GEMINI|copilot-instructions)\.md$/i.test(
      name,
    ) &&
    !/(^|\/)(?:agents|\.agents|\.codex|\.claude|\.github\/(?:agents|instructions|skills))\//.test(
      name,
    ) &&
    !(p.instructionPaths ?? []).some((pattern) => matches(name, pattern)) &&
    (p.documentationPaths ?? []).some((pattern) => matches(name, pattern))
  );
}

function route(p, snapshot, boundaries) {
  const { changes, targetHead, ...details } = snapshot;
  const exclusions = [],
    omitted = [],
    unmatchedBehavioralChanges = [];
  const rules = new Set();
  for (const name of snapshot.changedPaths) {
    const kind = inputKind(p, name);
    if (kind === "omitted") omitted.push(name);
    if (["excluded", "sensitive"].includes(kind)) exclusions.push(name);
    let matched = false;
    for (const rule of p.routing) {
      if (!rule.patterns.some((pattern) => matches(name, pattern))) continue;
      matched = true;
      rules.add(rule.id);
      for (const boundary of rule.boundaries) boundaries.add(boundary);
    }
    if (!matched && !passive(p, name)) unmatchedBehavioralChanges.push(name);
  }
  if (omitted.length)
    throw Error("Changed paths omitted from verification inputs: " + JSON.stringify(omitted));
  return {
    ...details,
    base: targetHead,
    rules: [...rules],
    exclusions,
    unmatchedBehavioralChanges,
    documentationOnly:
      snapshot.changedPaths.length > 0 && snapshot.changedPaths.every((name) => passive(p, name)),
    boundaryReview:
      "The project owner reviews unmatched paths, exclusions and routing completeness.",
  };
}

export function plan(
  p,
  { scope, boundaries = [], full = false, surrounding = [], snapshot = null },
) {
  const selected = new Set(boundaries);
  const applicability = scope === "task" ? route(p, snapshot, selected) : null;
  if (applicability) scope = applicability.documentationOnly ? "documentation" : "routine";
  if (!Object.hasOwn(p.scopes, scope)) throw Error("Choose task, documentation, routine or full");
  const reasons = new Map();
  function requireSuite(id, reason) {
    if (!Object.hasOwn(p.suites, id)) throw Error("Unknown required suite " + id);
    if (!reasons.has(id)) reasons.set(id, new Set());
    reasons.get(id).add(reason);
  }
  for (const id of p.scopes[scope]) requireSuite(id, scope);
  if (full) for (const id of p.scopes.full) requireSuite(id, "full");
  for (const boundary of selected) {
    if (!Object.hasOwn(p.boundaries, boundary))
      throw Error("Unknown applicability boundary " + boundary);
    for (const id of p.boundaries[boundary]) requireSuite(id, "boundary " + boundary);
  }
  for (const id of surrounding) requireSuite(id, "case");
  for (const id of reasons.keys()) {
    const build = p.suites[id].buildSuite;
    if (build) requireSuite(build, "build for " + id);
  }
  return {
    scope,
    applicability,
    boundaries: [...selected],
    required: [...reasons.keys()],
    reasons: Object.fromEntries(Array.from(reasons, ([id, why]) => [id, [...why]])),
  };
}
