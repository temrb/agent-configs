// Optional live reporters. The dependency-free suite also exercises their JSON fixtures.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fixture, attempt, run, invoke, source } from "./fixtures.mjs";
import { verify, verifyCase } from "../scripts/verify-evidence.mjs";
import { makeCase } from "../scripts/cases.mjs";
import { atomic } from "../scripts/common.mjs";

function linkRunners(root) {
  assert.ok(
    process.env.VINE_RUNNERS,
    "Set VINE_RUNNERS to the directory containing the pinned runner node_modules",
  );
  fs.symlinkSync(
    path.resolve(process.env.VINE_RUNNERS, "node_modules"),
    path.join(root, "node_modules"),
  );
}

function native(t, adapter, expectedTests, files, command) {
  const root = fixture(
    t,
    [{ path: "results.json", adapter, expectedTests }],
    command,
    (p, dir) => {
      p.suites.unit.category = "behavioral";
      fs.appendFileSync(path.join(dir, ".gitignore"), "node_modules/\ntest-results/\n.env\n");
      for (const [file, contents] of Object.entries(files))
        fs.writeFileSync(path.join(dir, file), contents);
    },
    "vine native with spaces ",
  );
  linkRunners(root);
  return root;
}
const scenario = (root) => attempt(root).a.reports[0].observation;
const capture = (root) => run({ root, suite: "unit", task: "audit", case: "value", extra: [] });

test("Playwright focus omits a real failing file, so selection is incomplete", async (t) => {
  const a =
    "const {test,expect}=require('@playwright/test');test('works',()=>expect(2+2).toBe(4));";
  const root = native(
    t,
    "playwright",
    ["a.spec.cjs/works", "b.spec.cjs/works"],
    {
      "playwright.config.cjs":
        "module.exports={reporter:[['json',{outputFile:process.env.FOUNDATION_EVIDENCE_DIR+'/results.json'}]],workers:1};",
      "a.spec.cjs": a,
      "b.spec.cjs": a.replace("toBe(4)", "toBe(5)"),
    },
    "playwright test",
  );
  assert.equal(await invoke(root), 1);
  assert.deepEqual(scenario(root).failed, ["b.spec.cjs/works"]);
  fs.writeFileSync(path.join(root, "a.spec.cjs"), a.replace("test('works'", "test.only('works'"));
  assert.equal(await invoke(root), 0);
  assert.deepEqual(scenario(root).executed, ["a.spec.cjs/works"]);
  assert.equal(verify(root, "routine").complete, false);
  fs.writeFileSync(path.join(root, "a.spec.cjs"), a);
  fs.writeFileSync(path.join(root, "b.spec.cjs"), a);
  assert.equal(await invoke(root), 0);
  assert.equal(verify(root, "routine").complete, true);
});

test("Vitest child-only environment filters cannot satisfy expectedTests", async (t) => {
  const a = "import {test,expect} from 'vitest';test('works',()=>expect(2+2).toBe(4));";
  const root = native(
    t,
    "vitest",
    ["a.test.mjs/works", "b.test.mjs/works"],
    {
      "a.test.mjs": a,
      "b.test.mjs": a.replace("toBe(4)", "toBe(5)"),
      "vitest.config.mjs":
        "const only=process.env.VINE_TEST_FILTER;export default {test:only?{include:[only]}:{}};",
    },
    "node --env-file-if-exists=.env node_modules/vitest/vitest.mjs run",
  );
  assert.equal(await invoke(root), 1);
  const before = attempt(root).a;
  assert.deepEqual(scenario(root).failed, ["b.test.mjs/works"]);
  fs.writeFileSync(path.join(root, ".env"), "VINE_TEST_FILTER=a.test.mjs\n");
  assert.equal(await invoke(root), 0);
  assert.equal(attempt(root).a.pre.digest, before.pre.digest);
  assert.deepEqual(scenario(root).executed, ["a.test.mjs/works"]);
  assert.equal(scenario(root).selection, "unknown");
  assert.equal(verify(root, "routine").complete, false);
});

for (const mode of ["ordinary", "inverted", "test-only edit"])
  test("Vitest case with " + mode, async (t) => {
    const inverted = mode === "inverted";
    const name = "case.test.mjs";
    const code = `import {test,expect} from "vitest";import value from "./value.mjs";test${inverted ? ".fails" : ""}("value",()=>expect(value).toBe(true));`;
    const root = native(
      t,
      "vitest",
      ["case.test.mjs/value"],
      { [name]: code, "value.mjs": "export default " + inverted + ";" },
      "vitest run",
    );
    assert.equal(await capture(root), 1);
    const red = attempt(root).a;
    assert.equal(scenario(root).scenarios[0].expectation, inverted ? "inverted" : "ordinary");
    if (mode === "test-only edit")
      fs.writeFileSync(path.join(root, name), code.replace("toBe(true)", "toBe(false)"));
    else fs.writeFileSync(path.join(root, "value.mjs"), "export default " + !inverted + ";");
    assert.equal(await capture(root), 0);
    const green = attempt(root).a;
    const file = path.join(root, ".cloudflare/case.json");
    atomic(
      file,
      makeCase(root, {
        id: "value",
        requirement: "true",
        oracle: "constant",
        assertion: "value is true",
        tests: ["case.test.mjs/value"],
        fixturePaths: mode === "test-only edit" ? ["proof.mjs"] : [name],
        redAttempt: red.id,
        greenAttempt: green.id,
        surroundingSuites: [],
        approval: null,
        setupValidated: true,
        chronology: "red-before-fix",
      }),
    );
    if (inverted) assert.throws(() => verifyCase(root, file), /inverted/);
    else if (mode === "test-only edit")
      assert.throws(() => verifyCase(root, file), /include the test source/);
    else assert.equal(verifyCase(root, file).complete, true);
  });

test("default Vitest discovery sees only the consumer's tests after portable installation", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vine discovery "));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  linkRunners(root);
  fs.writeFileSync(path.join(root, ".gitignore"), "/.agents/skills/\n");
  fs.writeFileSync(
    path.join(root, "consumer.test.mjs"),
    'import { test } from "vitest"; test("consumer", () => {});\n',
  );
  const list = () =>
    execFileSync(process.execPath, ["node_modules/vitest/vitest.mjs", "list", "--filesOnly"], {
      cwd: root,
      encoding: "utf8",
    }).trim().split(/\r?\n/);
  assert.deepEqual(list(), ["consumer.test.mjs"]);
  const dest = path.join(root, ".agents/skills/vine");
  fs.cpSync(path.resolve(source, "../../plugins/vine/skills/vine"), dest, { recursive: true });
  assert.deepEqual(list(), ["consumer.test.mjs"]);
  // Prove the check would detect a leaked development test even under .agents.
  fs.writeFileSync(path.join(dest, "leaked.test.mjs"), "");
  assert.ok(list().some((file) => file.endsWith("leaked.test.mjs")));
});
