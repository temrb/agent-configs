import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync, spawn } from "node:child_process";
import { atomic, readJSON, sha } from "../scripts/common.mjs";
import { install, RUNTIME } from "../scripts/install.mjs";
import { source, fixture, git } from "./fixtures.mjs";

test("the managed entrypoint routes Foundation adopters to approval and runner guidance", (t) => {
  const root = fixture(t);
  install(root, source, true);
  const dest = path.join(root, ".agents/skills/vine");
  const entry = fs.readFileSync(path.join(dest, "SKILL.md"), "utf8");
  // This path is conditional on adoption. Portable copies have no local evidence guide.
  const route = entry.match(/adopted Foundation[^.]*`(references\/verification-evidence\.md)`/);
  assert.ok(route, "Missing conditional Foundation instructions");
  const guide = path.join(dest, route[1]);
  const evidence = fs.readFileSync(guide, "utf8");
  assert.match(evidence, /independent maintainer review bound to the actual patch/);
  assert.match(evidence, /--exception REQUEST\.json/);
  const runner = evidence.match(/\]\((foundation\.md)\)/);
  assert.ok(runner, "Missing runner guide link");
  assert.ok(fs.statSync(path.join(path.dirname(guide), runner[1])).isFile());
});

test("standalone install, foreign cwd, upgrade retirement, edited-file preservation, duplicate detection and removal", async (t) => {
  const root = fixture(t);
  const first = install(root, source, true);
  assert.equal(first.action, "installed");
  const dest = path.join(root, ".agents/skills/vine");
  assert.deepEqual(fs.readdirSync(dest).sort(), ["SKILL.md", "references", "schemas", "scripts"]);
  assert.equal(fs.existsSync(path.join(dest, "tests")), false);
  const installedScript = path.join(dest, "scripts/run-check.mjs");
  execFileSync(
    process.execPath,
    [installedScript, "--root", root, "--suite", "unit", "--task", "installed"],
    { cwd: os.tmpdir(), stdio: "pipe" },
  );
  const recordFile = path.join(root, ".vine/install.json"),
    record = readJSON(recordFile);
  fs.writeFileSync(path.join(dest, "retired.mjs"), "old");
  record.files["retired.mjs"] = { digest: sha("old"), mode: 0 };
  atomic(recordFile, record);
  assert.equal(install(root, source, true).action, "updated");
  assert.equal(fs.existsSync(path.join(dest, "retired.mjs")), false);
  fs.appendFileSync(path.join(dest, "SKILL.md"), "local edit");
  assert.throws(() => install(root, source, true), /Locally edited/);
  fs.copyFileSync(path.join(source, "SKILL.md"), path.join(dest, "SKILL.md"));
  const duplicate = path.join(root, ".codex/skills/other");
  fs.mkdirSync(duplicate, { recursive: true });
  fs.copyFileSync(path.join(source, "SKILL.md"), path.join(duplicate, "SKILL.md"));
  assert.throws(() => install(root, source, true), /Duplicate/);
  fs.rmSync(duplicate, { recursive: true });
  assert.equal(install(root, source, true, true).action, "removed");
  assert.equal(fs.existsSync(dest), false);
  assert.ok(fs.existsSync(path.join(root, ".cloudflare/vine-evidence")));
});

test("release installation verifies immutable source bytes and rejects uncommitted edits", (t) => {
  const root = fixture(t),
    repo = fs.mkdtempSync(path.join(os.tmpdir(), "vine pinned source "));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  const canonical = path.join(repo, "agents/skills/vine");
  for (const name of RUNTIME) {
    const target = path.join(canonical, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(source, name), target);
  }
  git(repo, "init", "-q");
  git(repo, "add", ".");
  git(
    repo,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "-qm",
    "immutable source",
  );
  const result = install(root, canonical);
  assert.equal(result.record.provisional, false);
  assert.equal(result.record.sourceCommit, git(repo, "rev-parse", "HEAD"));
  fs.appendFileSync(path.join(canonical, "SKILL.md"), "changed source");
  assert.throws(() => install(root, canonical), /differs from pinned commit/);
});

test("installer lock excludes competing process and preserves winner inventory", (t) => {
  const root = fixture(t);
  install(root, source, true);
  const record = fs.readFileSync(path.join(root, ".vine/install.json"));
  // Hold the same exclusion boundary as an active transaction, then invoke a second process.
  const lock = path.join(root, ".cloudflare/vine-install/lock");
  fs.mkdirSync(lock);
  assert.throws(
    () =>
      execFileSync(
        process.execPath,
        [path.join(source, "scripts/install.mjs"), "--root", root, "--development", "true"],
        { stdio: "pipe" },
      ),
    /Command failed/,
  );
  assert.deepEqual(fs.readFileSync(path.join(root, ".vine/install.json")), record);
  fs.rmSync(lock, { recursive: true });
  assert.equal(install(root, source, true).action, "updated");
  assert.equal(fs.existsSync(lock), false);
});

test("competing installer at destination commit cannot remove winner ownership", async (t) => {
  const root = fixture(t),
    release = path.join(root, ".cloudflare/release-installer");
  const child = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import fs from 'node:fs';
    import { install } from ${JSON.stringify(new URL("../scripts/install.mjs", import.meta.url).href)};
    const rename = fs.renameSync;
    fs.renameSync = function(from, to) {
      if (to.endsWith('/.agents/skills/vine')) {
        process.stdout.write('at-commit\\n');
        const deadline = Date.now() + 10000;
        while (!fs.existsSync(${JSON.stringify(release)})) {
          if (Date.now() > deadline) throw Error('coordination timeout');
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
        }
      }
      return rename(from, to);
    };
    install(${JSON.stringify(root)}, ${JSON.stringify(source)}, true);
  `,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  t.after(() => child.kill());
  const completion = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(Error(`installer exited ${code}`)),
    );
  });
  await new Promise((resolve, reject) => {
    child.stdout.once("data", resolve);
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code !== 0) reject(Error(`installer exited ${code}`));
    });
  });
  assert.throws(() => install(root, source, true), /locked/);
  assert.equal(fs.existsSync(path.join(root, ".vine/install.json")), false);
  fs.writeFileSync(release, "continue");
  await completion;
  const record = readJSON(path.join(root, ".vine/install.json"));
  assert.equal(
    record.files["SKILL.md"].digest,
    sha(fs.readFileSync(path.join(root, ".agents/skills/vine/SKILL.md"))),
  );
  assert.equal(install(root, source, true, true).action, "removed");
});

test("installer detects Claude plugin duplicate discovery", (t) => {
  const root = fixture(t),
    duplicate = path.join(root, ".claude/plugins/demo/skills/vine");
  fs.mkdirSync(duplicate, { recursive: true });
  fs.copyFileSync(path.join(source, "SKILL.md"), path.join(duplicate, "SKILL.md"));
  assert.throws(() => install(root, source, true), /Duplicate VINE/);
  assert.equal(fs.existsSync(path.join(root, ".vine/install.json")), false);
});

test("symlinked scripts and directories execute the entrypoint", (t) => {
  const root = fixture(t, [], "node proof.mjs", (p) => {
    p.scopes.documentation = [];
  });
  const dir = path.join(root, "linked");
  fs.symlinkSync(source, dir);
  for (const name of ["install", "run-check", "verify-evidence", "audit-test-diff"]) {
    const file = path.join(root, name + ".mjs");
    fs.symlinkSync(path.join(source, "scripts", name + ".mjs"), file);
    for (const script of [file, path.join(dir, "scripts", name + ".mjs")]) {
      assert.throws(
        () => execFileSync(process.execPath, [script, "--unknown", "true"], { stdio: "pipe" }),
        /Unknown option/,
      );
    }
  }
  const result = execFileSync(
    process.execPath,
    [
      path.join(dir, "scripts/verify-evidence.mjs"),
      "--root",
      root,
      "--scope",
      "documentation",
      "--diagnostic",
      "true",
    ],
    { encoding: "utf8" },
  );
  assert.equal(JSON.parse(result).scope, "documentation");
});
test("inventory upgrades use ownership schema and leave unrelated links untouched", (t) => {
  const root = fixture(t);
  const inventory = path.join(root, ".vine/install.json");
  const record = install(root, source, true).record;
  const sibling = path.join(root, ".agents/skills/other");
  fs.symlinkSync(source, sibling);
  const old = { ...record, helperVersion: "1.0.0" };
  atomic(inventory, { ...old, schemaVersion: 9 });
  assert.throws(() => install(root, source, true), /Unsupported/);
  atomic(inventory, { ...old, hooks: ["pre-commit"] });
  assert.throws(() => install(root, source, true), /Disable owned hooks/);
  atomic(inventory, old);
  const update = install(root, source, true);
  assert.equal(update.record.helperVersion, "2.0.0");
  assert.deepEqual(update.unresolvedDiscovery, [".agents/skills/other"]);
  assert.equal(install(root, source, false, true).action, "removed");
  assert.equal(fs.readlinkSync(sibling), source);
});

test("installer rollback restores the previous inventory and runtime on commit faults", (t) => {
  const root = fixture(t);
  install(root, source, true);
  const inventory = path.join(root, ".vine/install.json"),
    dest = path.join(root, ".agents/skills/vine");
  const before = fs.readFileSync(inventory);
  for (const failure of [dest, inventory]) {
    const original = fs.renameSync;
    let injected = false;
    try {
      fs.renameSync = (from, to) => {
        if (to === failure && !injected) {
          injected = true;
          throw Error("simulated commit fault");
        }
        return original(from, to);
      };
      assert.throws(() => install(root, source, true), /simulated commit fault/);
    } finally {
      fs.renameSync = original;
    }
    assert.deepEqual(before, fs.readFileSync(inventory));
    for (const name of RUNTIME)
      assert.deepEqual(
        fs.readFileSync(path.join(dest, name)),
        fs.readFileSync(path.join(source, name)),
      );
    assert.equal(fs.existsSync(path.join(root, ".cloudflare/vine-install/lock")), false);
  }
});

test("changing owners preserves the managed recovery pair, policy and evidence", (t) => {
  const root = fixture(t);
  const dest = path.join(root, ".agents/skills/vine");
  const record = path.join(root, ".vine/install.json");
  const policy = path.join(root, ".vine/project.json");
  const before = fs.readFileSync(policy);
  const original = install(root, source, true).record;
  const evidence = path.join(root, ".cloudflare/vine-evidence/sentinel");
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, "retained");
  const { rollback } = install(root, source, false, true);
  const recovery = readJSON(path.join(rollback, "recovery.json"));
  assert.deepEqual(recovery.previous, original);
  assert.equal(fs.existsSync(record), false);
  assert.equal(fs.existsSync(dest), false);

  fs.cpSync(path.resolve(source, "../../plugins/vine/skills/vine"), dest, { recursive: true });
  fs.renameSync(path.join(dest, "LICENSE"), path.join(dest, "UPSTREAM-LICENSE"));
  atomic(path.join(dest, "SOURCE.json"), { source: "fixture" });
  for (const remove of [false, true])
    assert.throws(() => install(root, source, false, remove), /Unowned VINE/);
  assert.deepEqual(readJSON(path.join(dest, "SOURCE.json")), { source: "fixture" });
  assert.equal(fs.existsSync(record), false);

  fs.renameSync(dest, path.join(root, "saved-portable"));
  fs.cpSync(path.join(rollback, "previous"), dest, { recursive: true });
  atomic(record, recovery.previous);
  // The installer checks every restored byte and executable bit before removal.
  assert.equal(install(root, source, false, true).action, "removed");
  assert.deepEqual(fs.readFileSync(policy), before);
  assert.equal(fs.readFileSync(evidence, "utf8"), "retained");
});
