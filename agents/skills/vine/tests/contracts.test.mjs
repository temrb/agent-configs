import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { policy, manifest, atomic, readJSON, schema, safe, validate } from "../scripts/common.mjs";
import { parseReport } from "../scripts/reports.mjs";
import { fixture, invoke } from "./fixtures.mjs";

test("schema, helper version and prohibited selections fail closed", async (t) => {
  const root = fixture(t);
  await assert.rejects(() => invoke(root, ["--unapproved"]), /prohibited/);
  const p = readJSON(path.join(root, ".vine/project.json"));
  p.helperVersion = "9.0.0";
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /unsupported/);
  p.helperVersion = "2.0.0";
  p.unknown = true;
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /unknown/);
});

test("safe destinations reject dangling symlinks before file creation", (t) => {
  const root = fixture(t);
  fs.symlinkSync("absent-target", path.join(root, "dangling"));
  assert.throws(() => safe(root, "dangling"), /Symlink/);
  assert.throws(() => safe(root, "dangling/report.json"), /Symlink/);
  assert.equal(parseReport(root, { path: "dangling", adapter: "vitest" }).status, "malformed");
  assert.equal(fs.existsSync(path.join(root, "absent-target")), false);
});

test("inherited object properties cannot satisfy required schema fields", () => {
  assert.throws(
    () =>
      validate(Object.create({ toString: "inherited" }), {
        type: "object",
        required: ["toString"],
        properties: { toString: { type: "string" } },
        additionalProperties: false,
      }),
    /missing toString/,
  );
  assert.throws(
    () =>
      validate(
        { toString: "unknown" },
        {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
      ),
    /unknown toString/,
  );
});

test("empty coverage is rejected and mandatory controls bypass exclusions", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.inputs.include = [];
  assert.throws(() => manifest(root, p), /coverage missing/);
  p.inputs.include = ["proof.mjs"];
  p.inputs.exclude = ["package.json", ".vine/**"];
  const original = manifest(root, p).digest;
  fs.writeFileSync(path.join(root, "package.json"), '{"scripts":{"test":"unrelated"}}');
  assert.notEqual(manifest(root, p).digest, original);
  p.scopes.full = [];
  assert.throws(() => schema("project", p), /too few items/);
});

test("safe rejects Windows drive-relative paths on every platform", (t) => {
  const root = fixture(t);
  assert.throws(() => safe(root, "D:escape.txt"), /Unsafe/);
});

test("behavioral suites require scenario reports and report destinations are unique", (t) => {
  const root = fixture(t),
    p = policy(root);
  p.suites.unit.category = "behavioral";
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /scenario reports/);
  p.suites.unit.reports = [{ path: "status.json", adapter: "json-status" }];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /scenario reports/);
  p.suites.unit.reports = [{ path: "unit.json", adapter: "vitest" }];
  atomic(path.join(root, ".vine/project.json"), p);
  assert.equal(policy(root).suites.unit.category, "behavioral");
  p.suites.unit.reports.push({ path: "./unit.json", adapter: "workerd" });
  atomic(path.join(root, ".vine/project.json"), p);
  assert.throws(() => policy(root), /duplicate report/);
});

test("attempt input schemas stay identical except nullable post, incompatible evidence requires replay", (t) => {
  const { pre, post } = readJSON(
    new URL("../schemas/attempt.schema.json", import.meta.url),
  ).properties;
  assert.deepEqual({ ...post, type: "object" }, pre);
  const p = policy(fixture(t));
  assert.throws(() => schema("project", { ...p, schemaVersion: 1 }), /unsupported/);
  assert.throws(
    () => schema("project", { ...p, scopes: { ...p.scopes, targeted: [] } }),
    /unknown targeted/,
  );
});
