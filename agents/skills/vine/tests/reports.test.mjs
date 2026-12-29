import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { policy, manifest, atomic, readJSON, sha } from "../scripts/common.mjs";
import { verify } from "../scripts/verify-evidence.mjs";
import { parseReport } from "../scripts/reports.mjs";
import { fixture, invoke, attempt, run } from "./fixtures.mjs";

test("native adapters distinguish skipped, failed and expected failure", (t) => {
  const root = fixture(t),
    dir = path.join(root, "reports");
  fs.mkdirSync(dir);
  atomic(path.join(dir, "w.json"), {
    schemaVersion: 1,
    status: "failed",
    results: [
      { name: "pass", status: "passed" },
      { name: "skip", status: "skipped" },
      { name: "assertion", status: "failed" },
    ],
  });
  const r = parseReport(dir, { path: "w.json", adapter: "workerd" });
  assert.equal(r.status, "valid");
  assert.deepEqual(r.observation.failed, ["assertion"]);
  assert.deepEqual(r.observation.skipped, ["skip"]);
  atomic(path.join(dir, "p.json"), {
    stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 },
    errors: [],
    suites: [
      {
        title: "suite",
        file: "suite.spec.mjs",
        specs: [
          {
            title: "inverted",
            tests: [
              {
                expectedStatus: "failed",
                status: "expected",
                results: [{ status: "failed" }],
              },
            ],
          },
        ],
      },
    ],
  });
  const p = parseReport(dir, { path: "p.json", adapter: "playwright" });
  assert.equal(p.observation.expectedFailure.length, 1);
  assert.equal(p.observation.skipped.length, 0);
  assert.equal(p.observation.failed.length, 0);
});

test("skipped, unreachable/empty, filtered and failed native suites cannot establish completion", async (t) => {
  const root = fixture(t, [{ path: "w.json", adapter: "workerd" }]);
  for (const value of [
    {
      status: "passed",
      discovery: "completed-dispatch",
      results: [{ name: "skip", status: "skipped" }],
    },
    { status: "passed", discovery: "completed-dispatch", results: [] },
    {
      status: "filtered",
      discovery: "completed-dispatch",
      filter: "one",
      results: [{ name: "one", status: "passed" }],
    },
    {
      status: "passed",
      discovery: "partial-dispatch",
      results: [{ name: "one", status: "passed" }],
    },
    {
      status: "failed",
      discovery: "partial-dispatch",
      results: [{ name: "assertion", status: "failed" }],
    },
  ]) {
    fs.writeFileSync(
      path.join(root, "proof.mjs"),
      `import fs from 'node:fs';fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/w.json',JSON.stringify(${JSON.stringify({ schemaVersion: 1, ...value })}));`,
    );
    await invoke(root);
    assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  }
});

test("zero process status cannot override unsuccessful native suite completion", async (t) => {
  const root = fixture(t, [{ path: "unit.json", adapter: "vitest" }]);
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import fs from 'node:fs';fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/unit.json',JSON.stringify({success:false,testResults:[{name:'suite',assertionResults:[{fullName:'one',status:'passed'}]}]}));`,
  );
  assert.equal(await invoke(root), 1);
  assert.equal(attempt(root).a.exitCode, 0);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
});

test("artifact identity rejects altered sealed bytes even when manifest is unchanged", (t) => {
  const root = fixture(t);
  const output = path.join(root, ".cloudflare/releases/build");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(root, ".cloudflare/build-id"), "build");
  fs.writeFileSync(path.join(output, "worker.mjs"), "sealed bytes");
  atomic(path.join(output, "manifest.json"), {
    version: 1,
    buildId: "build",
    files: { "worker.mjs": sha("sealed bytes") },
  });
  return import("../scripts/run-check.mjs").then(({ artifact }) => {
    assert.equal(artifact(root, { artifact: "application" }).buildId, "build");
    fs.writeFileSync(path.join(output, "worker.mjs"), "changed bytes");
    assert.throws(() => artifact(root, { artifact: "application" }), /Sealed artifact changed/);
  });
});

test("malformed Playwright outcomes and failed Vitest files cannot appear green", (t) => {
  const root = fixture(t);
  const report = {
    stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 },
    errors: [],
    suites: [
      {
        title: "suite",
        file: "suite.spec.mjs",
        specs: [
          {
            title: "behavior",
            tests: [
              {
                expectedStatus: "passed",
                status: "expected",
                results: [{ status: "failed" }],
              },
            ],
          },
        ],
      },
    ],
  };
  const file = path.join(root, ".cloudflare/report.json");
  atomic(file, report);
  const spec = { path: ".cloudflare/report.json", adapter: "playwright" };
  assert.equal(parseReport(root, spec).observation.failed.length, 1);
  delete report.suites[0].specs[0].tests[0].status;
  atomic(file, report);
  assert.equal(parseReport(root, spec).status, "malformed");
  atomic(file, {
    success: true,
    testResults: [
      {
        name: "file",
        status: "failed",
        assertionResults: [{ title: "test", status: "passed" }],
      },
    ],
  });
  assert.ok(parseReport(root, { ...spec, adapter: "vitest" }).issues.includes("suite-failed"));
});

test("built reports require nonempty unique execution and declared suite identities", (t) => {
  const root = fixture(t),
    dir = path.join(root, "native");
  fs.mkdirSync(dir);
  for (const boundaries of [[], ["one", "one"], [123]]) {
    atomic(path.join(dir, "built.json"), {
      status: "passed",
      buildId: "id",
      manifestSHA256: "hash",
      boundaries,
    });
    assert.equal(parseReport(dir, { path: "built.json", adapter: "built" }).status, "malformed");
  }
  const p = policy(root);
  p.suites.unit.reports = [{ path: "built.json", adapter: "built" }];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /expectedBoundaries/);
});

test("Vitest configured nested report output is executed and verified", async (t) => {
  const root = fixture(t, [
    { path: "custom/results.json", adapter: "vitest", expectedTests: ["proof.mjs/behavior"] },
  ]);
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import fs from 'node:fs';
    const output = process.argv.find((arg) => arg.startsWith('--outputFile=')).slice('--outputFile='.length);
    fs.writeFileSync(output, JSON.stringify({success:true,testResults:[{name:'proof.mjs',assertionResults:[{fullName:'behavior',status:'passed',meta:{vine:{expectation:'ordinary',project:''}}}]}]}));`,
  );
  assert.equal(await invoke(root), 0);
  assert.deepEqual(verify(root, "routine").missing, []);
  const p = policy(root);
  p.suites.unit.reports.push({ path: "second.json", adapter: "vitest" });
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /ambiguous/);
});

test("built suite rejects partial and additional identities and accepts exact coverage", async (t) => {
  const root = fixture(t, [{ path: "built.json", adapter: "built" }]);
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.suites.build = { ...p.suites.unit, script: "build", reports: [], produces: "application" };
  p.suites.unit.artifact = "application";
  p.suites.unit.buildSuite = "build";
  atomic(path.join(root, "package.json"), {
    scripts: { test: "node proof.mjs", build: "node build.mjs" },
  });
  fs.writeFileSync(
    path.join(root, "build.mjs"),
    `import fs from 'node:fs';
    const file=".cloudflare/releases/build/manifest.json";
    const manifest=JSON.parse(fs.readFileSync(file));
    fs.writeFileSync(file,JSON.stringify({...manifest,vineInputDigest:process.env.VINE_INPUT_DIGEST}));`,
  );
  p.suites.unit.expectedBoundaries = ["worker", "static"];
  atomic(path.join(root, ".vine/project.json"), p);
  const output = path.join(root, ".cloudflare/releases/build");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(root, ".cloudflare/build-id"), "build");
  fs.writeFileSync(path.join(output, "worker.mjs"), "sealed");
  atomic(path.join(output, "manifest.json"), {
    version: 1,
    buildId: "build",
    files: { "worker.mjs": sha("sealed") },
  });
  for (const boundaries of [[], ["worker"], ["worker", "static", "extra"], ["static", "worker"]]) {
    fs.writeFileSync(
      path.join(root, "proof.mjs"),
      `import fs from 'node:fs';import {createHash} from 'node:crypto';
      const manifest = fs.readFileSync('.cloudflare/releases/build/manifest.json');
      fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/built.json',JSON.stringify({status:'passed',buildId:'build',manifestSHA256:createHash('sha256').update(manifest).digest('hex'),boundaries:${JSON.stringify(boundaries)}}));`,
    );
    assert.equal(await run({ root, task: "fixture", suite: "build", extra: [] }), 0);
    await invoke(root);
    assert.deepEqual(verify(root, "routine").missing, boundaries.length === 2 ? [] : ["unit"]);
  }
  fs.writeFileSync(path.join(root, "changed-source.mjs"), "export default 0;");
  assert.equal(await invoke(root), 1);
  assert.deepEqual(verify(root, "routine").missing, ["unit", "build"]);
  await run({ root, task: "fixture", suite: "build", extra: [] });
  assert.equal(verify(root, "routine").complete, false);
  await invoke(root);
  assert.equal(verify(root, "routine").complete, true);
  fs.writeFileSync(path.join(output, "unlisted.mjs"), "runtime");
  const { artifact } = await import("../scripts/run-check.mjs");
  assert.throws(() => artifact(root, p.suites.unit), /inventory incomplete/);
});

test("blank native identities and unknown adapters are malformed", (t) => {
  const root = fixture(t);
  atomic(path.join(root, "report.json"), {
    schemaVersion: 1,
    status: "passed",
    discovery: "completed-dispatch",
    results: [{ name: "  ", status: "passed" }],
  });
  assert.equal(parseReport(root, { path: "report.json", adapter: "workerd" }).status, "malformed");
  atomic(path.join(root, "report.json"), { status: "passed" });
  assert.equal(parseReport(root, { path: "report.json", adapter: "unknown" }).status, "malformed");
  atomic(path.join(root, "report.json"), {
    success: true,
    testResults: [{ name: "file", assertionResults: [{ fullName: "", status: "passed" }] }],
  });
  assert.equal(parseReport(root, { path: "report.json", adapter: "vitest" }).status, "malformed");
});

test("malformed built exclusions preserve the completed process outcome", async (t) => {
  const root = fixture(
    t,
    [{ path: "built.json", adapter: "built" }],
    "node proof.mjs",
    (p, dir) => {
      p.suites.build = { ...p.suites.unit, produces: "application", reports: [] };
      Object.assign(p.suites.unit, {
        artifact: "application",
        expectedBoundaries: ["worker"],
        buildSuite: "build",
      });
      fs.writeFileSync(
        path.join(dir, "proof.mjs"),
        `import fs from 'node:fs';
     fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/built.json',JSON.stringify({
       status:'passed',buildId:'build',manifestSHA256:'a'.repeat(64),boundaries:['worker'],exclusions:[null]}));`,
      );
    },
  );
  const out = path.join(root, ".cloudflare/releases/build");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(root, ".cloudflare/build-id"), "build");
  fs.writeFileSync(path.join(out, "worker.mjs"), "worker");
  atomic(path.join(out, "manifest.json"), {
    version: 1,
    buildId: "build",
    files: { "worker.mjs": sha("worker") },
    vineInputDigest: manifest(root, policy(root)).digest,
  });
  assert.equal(await invoke(root), 1);
  const { a } = attempt(root);
  assert.equal(a.lifecycle, "completed");
  assert.equal(a.exitCode, 0);
  assert.equal(a.logs.length, 1);
  assert.equal(a.reports[0].status, "malformed");
  assert.match(a.reports[0].limitations.join(" "), /exclusions/);
});

test("Playwright rejects missing identities, contradictory totals and colliding tests", (t) => {
  const root = fixture(t),
    file = path.join(root, "report.json");
  const spec = { path: "report.json", adapter: "playwright", expectedTests: ["a.js/behavior"] };
  const result = { expectedStatus: "passed", status: "expected", results: [{ status: "passed" }] };
  const item = { title: "behavior", tests: [result] };
  const data = {
    suites: [{ file: "a.js", specs: [item] }],
    stats: { expected: 1, unexpected: 0, skipped: 0, flaky: 0 },
    errors: [],
  };
  function check(status) {
    atomic(file, data);
    assert.equal(parseReport(root, spec, root).status, status);
  }
  check("malformed");
  data.suites[0].title = "a.js";
  check("valid");
  data.stats.skipped = 2;
  check("malformed");
  data.stats.skipped = 0;
  data.stats.expected = 2;
  item.tests.push(result);
  check("malformed");
});

test("unknown Vitest expectation and missing test inventory stay unresolved", async (t) => {
  const root = fixture(t, [{ adapter: "vitest", path: "unit.json" }]);
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import fs from 'node:fs';fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/unit.json',JSON.stringify({success:true,testResults:[{name:"proof.mjs",assertionResults:[{fullName:"one",status:"passed"}]}]}));`,
  );
  assert.equal(await invoke(root), 0);
  const o = attempt(root).a.reports[0].observation;
  assert.equal(o.selection, "unknown");
  assert.equal(o.scenarios[0].expectation, "unknown");
  const checks = verify(root, "routine");
  assert.deepEqual(checks.missing, ["unit"]);
  assert.match(checks.attempts[0].limitations.join(" "), /Expectation mode unavailable/);
});
