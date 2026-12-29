import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { cli, fixture, invoke } from "./fixtures.mjs";

test("Git calls stay bounded across files and retained attempts", async (t) => {
  const root = fixture(t);
  const dir = path.join(root, ".cloudflare");
  fs.mkdirSync(dir);
  function count(label, script, args) {
    const trace = path.join(dir, label + ".jsonl");
    const result = cli(script, ["--root", root, ...args], {
      env: { ...process.env, GIT_TRACE2_EVENT: trace },
    });
    assert.equal(result.status, 0, result.stderr);
    const calls = fs
      .readFileSync(trace, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line))
      .filter((e) => e.event === "start");
    t.diagnostic(label + " started " + calls.length + " Git processes");
    return calls.length;
  }
  const audit = (label) => count(label, "audit-test-diff", ["--base", "HEAD"]);
  const verify = (label) => count(label, "verify-evidence", ["--diagnostic", "true"]);
  const clean = audit("clean");
  for (let i = 0; i < 100; i++) fs.writeFileSync(path.join(root, i + ".txt"), "added");
  assert.equal(audit("untracked-100"), clean);
  await invoke(root);
  const one = verify("attempts-1");
  for (let i = 1; i < 12; i++) await invoke(root);
  assert.equal(verify("attempts-12"), one);
});
