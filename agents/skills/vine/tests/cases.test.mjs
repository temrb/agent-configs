import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { atomic, readJSON, sha } from "../scripts/common.mjs";
import { parseReport } from "../scripts/reports.mjs";
import { fixture, git, attempt, run, approved, cli } from "./fixtures.mjs";

test("red/green case association uses final reproducer and rejects changed fixtures", async (t) => {
  const { verifyCase } = await import("../scripts/verify-evidence.mjs");
  const root = fixture(t, [{ path: "unit.json", adapter: "vitest" }]);
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.suites.unit.reports[0].expectedTests = ["proof.mjs/behavior", "proof.mjs/surrounding behavior"];
  p.suites.surrounding = { ...p.suites.unit, reports: [] };
  p.scopes.routine.push("surrounding");
  atomic(path.join(root, ".vine/project.json"), p);
  fs.writeFileSync(path.join(root, "value.mjs"), "export default false;");
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import value from './value.mjs';import fs from 'node:fs';
    const passed=value===true;fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/unit.json',JSON.stringify({success:passed,testResults:[{name:'proof.mjs',assertionResults:[{fullName:'behavior',meta:{vine:{expectation:'ordinary',project:''}},status:passed?'passed':'failed'},{fullName:'surrounding behavior',meta:{vine:{expectation:'ordinary',project:''}},status:'passed'}]}]}));process.exitCode=passed?0:1;`,
  );
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "-qm",
    "defective fixture",
  );
  const defective = git(root, "rev-parse", "HEAD");
  assert.equal(await run({ root, suite: "unit", task: "case", case: "case-1", extra: [] }), 1);
  const red = attempt(root).a;
  fs.writeFileSync(path.join(root, "value.mjs"), "export default true;");
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "-qm",
    "correct fixture",
  );
  assert.equal(
    await run({
      root,
      suite: "unit",
      task: "case",
      case: "case-1",
      extra: ["--selected"],
    }),
    0,
  );
  const green = attempt(root).a;
  const fixtureDigest = sha(fs.readFileSync(path.join(root, "proof.mjs"))),
    caseFile = path.join(root, ".cloudflare/case.json");
  atomic(caseFile, {
    schemaVersion: 2,
    id: "case-1",
    requirement: "Value must be true",
    oracle: "Independent true expectation",
    tests: ["proof.mjs/behavior"],
    fixturePaths: ["proof.mjs"],
    testFixtureDigest: sha(JSON.stringify([{ path: "proof.mjs", digest: fixtureDigest }])),
    defectiveRevision: defective,
    fixedRevision: git(root, "rev-parse", "HEAD"),
    redAttempt: red.id,
    greenAttempt: green.id,
    surroundingSuites: ["unit"],
    assertion: "value===true",
    setupValidated: true,
    chronology: "red-before-fix",
    approval: null,
  });
  assert.throws(() => verifyCase(root, caseFile), /obligations incomplete/);
  await run({ root, suite: "unit", task: "surrounding", extra: [] });
  await run({ root, suite: "surrounding", task: "case", extra: [] });
  assert.equal(verifyCase(root, caseFile).association, "mechanically consistent");
  const caseRecord = readJSON(caseFile);
  atomic(caseFile, {
    ...caseRecord,
    tests: [...caseRecord.tests, "proof.mjs/surrounding behavior"],
  });
  assert.throws(() => verifyCase(root, caseFile), /Red assertion/);
  atomic(caseFile, caseRecord);
  const unchangedFile = path.join(root, p.evidenceDir, red.id, "attempt.json");
  const beforeUnchanged = readJSON(unchangedFile);
  const unchanged = structuredClone(beforeUnchanged);
  unchanged.pre = structuredClone(green.pre);
  unchanged.post = structuredClone(green.pre);
  atomic(unchangedFile, unchanged);
  assert.throws(() => verifyCase(root, caseFile), /distinct implementation/);
  atomic(unchangedFile, beforeUnchanged);
  const redFile = path.join(root, p.evidenceDir, red.id, "attempt.json");
  const originalRed = readJSON(redFile);
  atomic(redFile, { ...originalRed, argv: ["run", "unrelated"] });
  assert.throws(() => verifyCase(root, caseFile), /Red executed arguments/);
  atomic(redFile, { ...originalRed, policyDigest: "wrong" });
  assert.throws(() => verifyCase(root, caseFile), /historical policy/);
  atomic(redFile, originalRed);
  const greenDir = path.join(root, p.evidenceDir, green.id);
  const reportFile = path.join(greenDir, "native/unit.json");
  const original = readJSON(reportFile);
  const unrelated = structuredClone(original);
  unrelated.testResults[0].assertionResults[0].fullName = "unrelated test";
  atomic(reportFile, unrelated);
  green.reports = [parseReport(path.join(greenDir, "native"), p.suites.unit.reports[0])];
  atomic(path.join(greenDir, "attempt.json"), green);
  assert.throws(() => verifyCase(root, caseFile), /Green assertion/);
  atomic(reportFile, original);
  green.reports = [parseReport(path.join(greenDir, "native"), p.suites.unit.reports[0])];
  atomic(path.join(greenDir, "attempt.json"), green);
  assert.equal(verifyCase(root, caseFile).association, "mechanically consistent");
  const redDir = path.join(root, p.evidenceDir, red.id);
  red.exitCode = null;
  atomic(path.join(redDir, "attempt.json"), red);
  assert.throws(() => verifyCase(root, caseFile), /Red assertion/);
  red.exitCode = 1;
  atomic(path.join(redDir, "attempt.json"), red);
  fs.appendFileSync(path.join(root, "proof.mjs"), "// changed fixture");
  assert.throws(() => verifyCase(root, caseFile), /digest changed/);
});

test("same-HEAD implementation fix establishes red/green with the final reproducer", async (t) => {
  const { verifyCase } = await import("../scripts/verify-evidence.mjs");
  const root = fixture(t, [{ path: "w.json", adapter: "workerd" }], "node proof.mjs", (p) => {
    p.suites.integration = { ...p.suites.unit };
    p.boundaries.persistence = ["integration"];
    p.scopes.full.push("integration");
  });
  fs.writeFileSync(path.join(root, "value.mjs"), "export default false;");
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import value from './value.mjs';import fs from 'node:fs';
    fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/w.json', JSON.stringify({schemaVersion:1,status:value?'passed':'failed',discovery:'completed-dispatch',results:[{name:'behavior',status:value?'passed':'failed'}]}));process.exitCode=value?0:1;`,
  );
  const call = () => run({ root, suite: "unit", task: "case", case: "dirty-fix", extra: [] });
  assert.equal(await call(), 1);
  const red = attempt(root).a;
  fs.writeFileSync(path.join(root, "value.mjs"), "export default true;");
  assert.equal(await call(), 0);
  const green = attempt(root).a;
  assert.equal(red.evaluatedRevision, green.evaluatedRevision);
  const caseFile = path.join(root, ".cloudflare/case.json");
  atomic(caseFile, {
    schemaVersion: 2,
    id: "dirty-fix",
    requirement: "true value",
    oracle: "true expectation",
    tests: ["behavior"],
    fixturePaths: ["proof.mjs"],
    testFixtureDigest: sha(
      JSON.stringify([
        { path: "proof.mjs", digest: sha(fs.readFileSync(path.join(root, "proof.mjs"))) },
      ]),
    ),
    defectiveRevision: red.evaluatedRevision,
    fixedRevision: green.evaluatedRevision,
    redAttempt: red.id,
    greenAttempt: green.id,
    surroundingSuites: ["unit"],
    assertion: "value is true",
    setupValidated: true,
    chronology: "red-before-fix",
    approval: null,
  });
  assert.equal(verifyCase(root, caseFile).association, "mechanically consistent");
  const base = approved(root);
  for (const flags of [
    ["--boundaries", "persistence"],
    ["--full", "true"],
  ]) {
    for (const extra of [[], ["--case", caseFile]]) {
      const check = cli("verify-evidence", [...base, ...extra, ...flags]);
      assert.equal(check.status, 1);
      const result = JSON.parse(check.stdout);
      assert.deepEqual(result.missing, ["integration"]);
      assert.ok(result.applicability.unmatchedBehavioralChanges.includes("value.mjs"));
    }
  }
  await run({ root, suite: "integration", task: "case", extra: [] });
  assert.equal(
    cli("verify-evidence", [...base, "--case", caseFile, "--boundaries", "persistence"]).status,
    0,
  );
});
