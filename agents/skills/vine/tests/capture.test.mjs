import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { atomic, readJSON } from "../scripts/common.mjs";
import { verify } from "../scripts/verify-evidence.mjs";
import { source, fixture, invoke, attempt } from "./fixtures.mjs";

test("fresh success, changed final inputs and edits during execution", async (t) => {
  const root = fixture(t);
  assert.equal(await invoke(root), 0);
  assert.deepEqual(verify(root, "routine").missing, []);
  fs.writeFileSync(path.join(root, "new test.ts"), "untracked change");
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  fs.unlinkSync(path.join(root, "new test.ts"));
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    'import fs from "node:fs"; fs.writeFileSync("changed.ts", "during execution");',
  );
  await invoke(root);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
});

test("capture records actual versions and enforces project minimums", async (t) => {
  const root = fixture(t);
  assert.equal(await invoke(root), 0);
  const { dir, a } = attempt(root),
    file = path.join(dir, "attempt.json");
  assert.equal(a.environment.node, process.versions.node);
  const missing = (environment) => {
    atomic(file, { ...a, environment: { ...a.environment, ...environment } });
    return verify(root, "routine").missing;
  };
  assert.deepEqual(missing({}), []);
  assert.deepEqual(missing({ node: "99.0.0", bun: "99.0.0" }), []);
  assert.deepEqual(missing({ node: "24.18.0" }), ["unit"]);
  assert.deepEqual(missing({ bun: "1.4.1" }), ["unit"]);

  const policyFile = path.join(root, ".vine/project.json"),
    p = readJSON(policyFile);
  for (const name of ["node", "bun"]) {
    atomic(policyFile, { ...p, runtime: { ...p.runtime, [name]: "99.0.0" } });
    await assert.rejects(() => invoke(root), new RegExp(`requires ${name} 99\\.0\\.0 or later`));
  }
});

test("filters, missing reports and malformed reports never satisfy full obligations", async (t) => {
  const root = fixture(t, [{ path: "proof.json", adapter: "json-status" }]);
  await invoke(root);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    'import fs from "node:fs"; fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+"/proof.json", "{bad");',
  );
  await invoke(root);
  assert.equal(attempt(root).a.reports[0].status, "malformed");
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    'import fs from "node:fs"; fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+"/proof.json", JSON.stringify({status:"passed"}));',
  );
  await invoke(root, ["--selected"]);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  process.env.VINE_TEST_FILTER = "subset";
  try {
    await invoke(root);
  } finally {
    delete process.env.VINE_TEST_FILTER;
  }
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  await invoke(root);
  assert.deepEqual(verify(root, "routine").missing, []);
  assert.equal(fs.readdirSync(path.join(root, ".cloudflare/vine-evidence")).length, 5);
});

test("reused native reports, altered logs and policy weakening are detected", async (t) => {
  const root = fixture(t, [{ path: "proof.json", adapter: "json-status" }]);
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    'import fs from "node:fs"; fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+"/proof.json", JSON.stringify({status:"passed"}));',
  );
  await invoke(root);
  const first = attempt(root);
  fs.appendFileSync(path.join(first.dir, "command.log"), "tampered");
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  fs.writeFileSync(path.join(root, "proof.mjs"), "process.exit(0)");
  await invoke(root);
  assert.equal(attempt(root).a.reports[0].status, "missing");
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.suites.unit.reports = [];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
});

test("failed setup and collection retain process outcome without invented behavioral red", async (t) => {
  const root = fixture(t, [], "node missing-file.mjs");
  assert.equal(await invoke(root), 1);
  assert.equal(attempt(root).a.failureClassification, "unknown");
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
});

test("interruption forwards termination and unresolved dead wrappers reconcile as orphaned", async (t) => {
  const root = fixture(t, [], "node proof.mjs");
  fs.writeFileSync(path.join(root, "proof.mjs"), 'console.log("ready");setInterval(()=>{},100);');
  const child = spawn(
    process.execPath,
    [
      path.join(source, "scripts/run-check.mjs"),
      "--root",
      root,
      "--suite",
      "unit",
      "--task",
      "signal",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  const exited = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", resolve);
  });
  t.after(() => child.kill());
  let output = "";
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("No child readiness signal")), 15000);
    timer.unref();
    child.stdout.on("data", (chunk) => {
      output += chunk;
      if (output.includes("ready")) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once("exit", () => reject(Error("Child exited before readiness")));
  });
  child.kill("SIGTERM");
  await exited;
  const { a, dir } = attempt(root, output.match(/VINE attempt ([^:]+):/)[1]);
  assert.equal(a.lifecycle, "interrupted");
  a.lifecycle = "started";
  a.pid = 2147483647;
  a.endedAt = null;
  atomic(path.join(dir, "attempt.json"), a);
  verify(root, "routine", [], true);
  assert.equal(readJSON(path.join(dir, "attempt.json")).lifecycle, "orphaned");
});

test("malformed completion timestamps cannot satisfy an obligation", async (t) => {
  const root = fixture(t);
  await invoke(root);
  const { a, dir } = attempt(root);
  a.endedAt = "invalid-time";
  atomic(path.join(dir, "attempt.json"), a);
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
});

test("required report failures affect wrapper exit while preserving process exit", async (t) => {
  const root = fixture(t, [{ path: "proof.json", adapter: "json-status" }]);
  assert.equal(await invoke(root), 1);
  assert.equal(attempt(root).a.exitCode, 0);
  assert.equal(attempt(root).a.reports[0].status, "missing");
  fs.writeFileSync(
    path.join(root, "proof.mjs"),
    `import fs from 'node:fs';fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR+'/proof.json', '{bad');`,
  );
  assert.equal(await invoke(root), 1);
  assert.equal(attempt(root).a.exitCode, 0);
  assert.equal(attempt(root).a.reports[0].status, "malformed");
});
test("a newer full failure supersedes a pass until a successful rerun, targeted runs stay separate", async (t) => {
  const root = fixture(t, [], "node proof.mjs", (p, dir) =>
    fs.writeFileSync(path.join(dir, "proof.mjs"), "if(process.env.VINE_FAIL)process.exitCode=1;"),
  );
  await invoke(root);
  process.env.VINE_FAIL = "yes";
  try {
    await invoke(root, ["--selected"]);
    assert.deepEqual(verify(root, "routine").missing, []);
    assert.equal(await invoke(root), 1);
  } finally {
    delete process.env.VINE_FAIL;
  }
  const failed = attempt(root).a;
  assert.deepEqual(verify(root, "routine").missing, ["unit"]);
  await invoke(root);
  const result = verify(root, "routine");
  assert.deepEqual(result.missing, []);
  assert.equal(result.selected.unit, attempt(root).a.id);
  assert.ok(result.conflicts.unit.includes(failed.id));
});

test("overlapping full failures remain unresolved and selection checks never store filter values", async (t) => {
  const root = fixture(t);
  await invoke(root);
  const earlier = attempt(root);
  await invoke(root);
  const later = attempt(root).a;
  earlier.a.exitCode = 1;
  earlier.a.endedAt = later.startedAt;
  atomic(path.join(earlier.dir, "attempt.json"), earlier.a);
  assert.equal(verify(root, "routine").complete, false);
  process.env.VINE_TEST_FILTER = "synthetic";
  try {
    await invoke(root);
  } finally {
    delete process.env.VINE_TEST_FILTER;
  }
  assert.equal(attempt(root).a.environment.VINE_TEST_FILTER, "present");
  assert.equal(verify(root, "routine").complete, false);
  await invoke(root);
  assert.equal(verify(root, "routine").complete, true);
});
