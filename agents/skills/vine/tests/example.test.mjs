import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { atomic, readJSON } from "../scripts/common.mjs";
import { install } from "../scripts/install.mjs";
import { fixture, source, cli, approved, git } from "./fixtures.mjs";

function example(t) {
  const host = fixture(t);
  install(host, source, true);
  const VINE = path.join(host, ".agents/skills/vine");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vine installed example "));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const guide = fs.readFileSync(path.join(VINE, "references/foundation.md"), "utf8");
  const code = guide
    .split("```sh\n")
    .slice(1)
    .map((block) => block.split("```")[0])
    .join("\n");
  execFileSync("sh", ["-c", code], {
    cwd: root,
    env: { ...process.env, VINE },
    stdio: "pipe",
    timeout: 30000,
  });
  const file = path.join(root, ".cloudflare/vine-local/case.json");
  const args = [...approved(root), "--case", file];
  return { root, file, args };
}

test("installed walkthrough is runnable, including an omitted check and approved case", (t) => {
  const { root, file, args } = example(t);
  assert.deepEqual(readJSON(path.join(root, ".cloudflare/vine-local/partial.json")).missing, [
    "syntax",
  ]);
  const result = cli("verify-evidence", [...args, "--reconcile", "true", "--task", "prices"]);
  assert.equal(result.status, 0, result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.deepEqual(summary.required, ["unit", "syntax"]);
  assert.deepEqual(summary.applicability.rules, ["prices"]);
  assert.equal(summary.association, "mechanically consistent");
  assert.equal(summary.selected.unit, readJSON(file).greenAttempt);
  assert.equal(cli("verify-evidence", [...args, "--scope", "routine"]).status, 1);
  assert.equal(cli("verify-evidence", [...args, "--boundaries", "unknown"]).status, 1);
  assert.equal(cli("verify-evidence", [...args, "--task", "unrelated"]).status, 1);
});

test("a replay is checked against the original disposable checkout and a shared commit", (t) => {
  const { root, file, args } = example(t);
  const replay = fs.mkdtempSync(path.join(os.tmpdir(), "vine replay "));
  t.after(() => fs.rmSync(replay, { recursive: true, force: true }));
  git(root, "clone", "-q", "--no-hardlinks", root, replay);
  const result = cli("run-check", [
    "--root",
    replay,
    "--suite",
    "unit",
    "--case",
    "floor",
    "--task",
    "prices",
  ]);
  assert.equal(result.status, 1);
  const redAttempt = result.stdout.match(/VINE attempt ([^:]+):/)[1];
  atomic(file, { ...readJSON(file), redAttempt, chronology: "replay" });
  assert.equal(cli("verify-evidence", args).status, 1);
  const check = cli("verify-evidence", [...args, "--replay-root", replay]);
  assert.equal(check.status, 0, check.stdout + check.stderr);
  const log = path.join(replay, ".cloudflare/vine-evidence", redAttempt, "command.log");
  fs.appendFileSync(log, "changed");
  assert.equal(cli("verify-evidence", [...args, "--replay-root", replay]).status, 1);
});

test("case digest generation refuses a sensitive fixture before reading it", async (t) => {
  const { root, file } = example(t);
  const target = path.join(root, "private/fixture.txt");
  fs.mkdirSync(path.dirname(target));
  fs.writeFileSync(target, "synthetic");
  const { makeCase } = await import("../scripts/cases.mjs");
  const { verifyCase } = await import("../scripts/verify-evidence.mjs");
  const draft = { ...readJSON(file), fixturePaths: ["private/fixture.txt"] };
  atomic(file, draft);
  const original = fs.readFileSync;
  let seen = false;
  try {
    fs.readFileSync = function (name, ...args) {
      if (name === target) seen = true;
      return original(name, ...args);
    };
    assert.throws(() => verifyCase(root, file), /nonsensitive/);
    assert.throws(() => makeCase(root, draft), /nonsensitive/);
  } finally {
    fs.readFileSync = original;
  }
  assert.equal(seen, false);
});
