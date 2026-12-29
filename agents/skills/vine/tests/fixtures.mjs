import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { atomic, readJSON, sha } from "../scripts/common.mjs";
import { run as execute } from "../scripts/run-check.mjs";

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const git = (root, ...argv) =>
  execFileSync("git", ["-C", root, ...argv], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
function fixture(
  t,
  reports = [],
  command = "node proof.mjs",
  configure = () => {},
  prefix = "vine consumer # with spaces ",
) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, ".vine"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ scripts: { test: command } }));
  fs.writeFileSync(path.join(root, "proof.mjs"), 'console.log("proof");\n');
  fs.writeFileSync(
    path.join(root, ".gitignore"),
    ".cloudflare/\n.vine/transactions/\n.vine/install.json\n",
  );
  const p = {
    schemaVersion: 2,
    helperVersion: "2.0.0",
    runtime: { node: "24.19.0", bun: "1.4.2" },
    evidenceDir: ".cloudflare/vine-evidence",
    inputs: {
      relevant: ["proof.mjs"],
      implementation: ["value.mjs"],
      include: ["**"],
      exclude: [".cloudflare/**", ".vine/transactions/**", ".vine/install.json", ".agents/**"],
      extra: [],
    },
    authority: [],
    suites: {
      unit: {
        category: "command",
        script: "test",
        args: [],
        selection: ["^--selected$"],
        filterEnv: ["VINE_TEST_FILTER"],
        reports,
        artifact: "none",
      },
    },
    scopes: {
      documentation: ["unit"],
      routine: ["unit"],
      full: ["unit"],
    },
    boundaries: { logic: [] },
    routing: [],
    protected: ["**"],
    mode: "advisory/manual-review",
  };
  configure(p, root);
  atomic(path.join(root, ".vine/project.json"), p);
  git(root, "init", "-q");
  git(root, "add", ".");
  git(
    root,
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=fixture@example.invalid",
    "commit",
    "-qm",
    "baseline",
  );
  return root;
}

const ids = new Map();
const run = (options) => execute(options, (id) => ids.set(options.root, id));
const invoke = (root, extra = []) => run({ root, suite: "unit", task: "fixture", extra });
function attempt(root, id = ids.get(root)) {
  const dir = path.join(root, ".cloudflare/vine-evidence", id);
  return { dir, a: readJSON(path.join(dir, "attempt.json")) };
}
function cli(name, argv, settings = {}) {
  const result = spawnSync(
    process.execPath,
    [path.join(source, "scripts", name + ".mjs"), ...argv],
    { encoding: "utf8", timeout: 30000, ...settings },
  );
  if (result.error) throw result.error;
  assert.equal(result.signal, null);
  return result;
}
function approved(root) {
  const file = path.join(root, ".cloudflare/approved.json");
  const contents = fs.readFileSync(path.join(root, ".vine/project.json"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
  return [
    "--root",
    root,
    "--trusted-policy",
    file,
    "--trusted-policy-sha256",
    sha(contents),
    "--trusted-base",
    git(root, "rev-parse", "HEAD"),
  ];
}
export { fixture, source, git, invoke, attempt, run, cli, approved };
