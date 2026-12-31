import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  args,
  options,
  rootAt,
  policy,
  manifest,
  helperIdentity,
  executable,
  sha,
  atomic,
  requireVersion,
  safe,
  VERSION,
  main,
  schema,
} from "./common.mjs";
import { parseReport } from "./reports.mjs";
import { revision } from "./snapshot.mjs";
import { artifact, command, evidenceEnv } from "./foundation.mjs";
import { reportProblems } from "./evaluate.mjs";
export { artifact };

function ignored(root, dir) {
  return (
    spawnSync("git", ["-C", root, "check-ignore", "-q", "--", dir + "/attempt/attempt.json"])
      .status === 0
  );
}

export async function run(a, onStart) {
  options(a, ["root", "suite", "task", "case", "baseline", "setup"], true);
  const root = rootAt(a.root),
    p = policy(root),
    suite = p.suites[a.suite];
  if (!Object.hasOwn(p.suites, a.suite) || !a.task)
    throw Error("Specify approved --suite and --task");
  if (a.extra.some((arg) => !suite.selection.some((pattern) => new RegExp(pattern).test(arg))))
    throw Error("Selection argument prohibited by project policy");
  const exe = executable("bun");
  const bun = execFileSync(exe, ["--version"], { encoding: "utf8" }).trim();
  requireVersion("node", process.versions.node, p.runtime.node);
  requireVersion("bun", bun, p.runtime.bun);
  // Git-ignored evidence avoids accidentally staging logs and native reports.
  if (!ignored(root, p.evidenceDir))
    console.warn("VINE: ignore " + p.evidenceDir + "/ in Git before sharing evidence");
  const pre = manifest(root, p),
    id = randomUUID();
  const dir = safe(root, `${p.evidenceDir}/${id}`);
  fs.mkdirSync(dir, { recursive: true });
  const reportsDir = path.join(dir, "native");
  fs.mkdirSync(reportsDir);
  for (const spec of suite.reports)
    fs.mkdirSync(path.dirname(safe(reportsDir, spec.path)), { recursive: true });
  fs.copyFileSync(safe(root, ".vine/project.json"), path.join(dir, "policy.json"));
  fs.copyFileSync(safe(root, "package.json"), path.join(dir, "package.json"));
  const built = suite.produces ? null : artifact(root, suite);
  const argv = command(suite, reportsDir, built, a.extra);
  const environment = { node: process.versions.node, bun };
  for (const key of suite.filterEnv)
    if (Object.hasOwn(process.env, key)) environment[key] = "present";
  const now = () => new Date().toISOString();
  const head = revision(root, "HEAD");
  const attempt = {
    schemaVersion: 2,
    helperVersion: VERSION,
    helperDigest: helperIdentity(),
    adapterVersion: 2,
    id,
    pid: process.pid,
    task: a.task,
    case: a.case ?? null,
    trust: {
      source: "local",
      ciRun: process.env.GITHUB_RUN_ID
        ? `${process.env.GITHUB_RUN_ID}/${process.env.GITHUB_RUN_ATTEMPT ?? "unknown"}`
        : null,
    },
    project: root,
    baselineRevision: a.baseline ? revision(root, a.baseline) : head,
    evaluatedRevision: head,
    startedAt: now(),
    endedAt: null,
    executable: exe,
    argv,
    cwd: root,
    suite: a.suite,
    selection: a.extra,
    environment,
    setup: a.setup ?? null,
    pre,
    post: null,
    policyDigest: sha(fs.readFileSync(path.join(dir, "policy.json"))),
    lifecycle: "started",
    exitCode: null,
    signal: null,
    failureClassification: "unknown",
    reports: [],
    logs: [],
    artifact: built,
    limitations: [
      "Local pre/post equality cannot exclude edit-and-restore races.",
      "Environment setup requires independent validation.",
    ],
  };
  const output = path.join(dir, "attempt.json");
  atomic(output, schema("attempt", attempt));
  onStart?.(id);
  console.log(`VINE attempt ${id}: ${output}`);
  const logFile = path.join(dir, "command.log"),
    fd = fs.openSync(logFile, "wx", 0o600);
  const max = 8 * 1024 * 1024;
  let bytes = 0,
    truncated = false,
    interrupted = null;
  const child = spawn(exe, argv, {
    cwd: root,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
    env: evidenceEnv(reportsDir, suite.produces && pre.digest),
  });
  const handlers = new Map();
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
    const handler = () => {
      interrupted = signal;
      try {
        if (process.platform !== "win32") process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch {}
    };
    handlers.set(signal, handler);
    process.on(signal, handler);
  }
  function consume(chunk, stream) {
    stream.write(chunk);
    const part = chunk.subarray(0, Math.max(0, max - bytes));
    fs.writeSync(fd, part);
    bytes += part.length;
    if (part.length < chunk.length) truncated = true;
  }
  child.stdout.on("data", (c) => consume(c, process.stdout));
  child.stderr.on("data", (c) => consume(c, process.stderr));
  const result = await new Promise((resolve) => {
    child.on("error", (error) => resolve({ code: null, signal: null, error }));
    child.on("close", (code, signal) => resolve({ code, signal }));
  });
  for (const [signal, handler] of handlers) process.off(signal, handler);
  fs.closeSync(fd);
  attempt.endedAt = now();
  attempt.lifecycle = interrupted || result.signal ? "interrupted" : "completed";
  attempt.exitCode = result.code;
  attempt.signal = result.signal ?? interrupted;
  attempt.logs = [{ path: "command.log", digest: sha(fs.readFileSync(logFile)), truncated }];
  if (result.error) {
    attempt.failureClassification = "environment";
    attempt.limitations.push(result.error.message);
  }
  // Commit the process outcome first. If attachment validation fails the
  // record remains terminal and ineligible, with the log and exit status.
  atomic(output, schema("attempt", attempt));
  attempt.reports = suite.reports.map((spec) => parseReport(reportsDir, spec, root));
  try {
    if (suite.produces) attempt.artifact = artifact(root, suite);
    attempt.post = manifest(root, p);
  } catch (e) {
    attempt.limitations.push(`Post identity unavailable: ${e.message}`);
  }
  // An assertion-shaped failure is insufficient to validate its requirement or setup.
  if (truncated)
    attempt.limitations.push("Captured log exceeded 8 MiB; inspect runner-native evidence");
  atomic(output, schema("attempt", attempt));
  console.log(
    `VINE ${id}: ${attempt.lifecycle}, exit ${result.code}, report states ${attempt.reports.map((r) => r.status).join(",") || "not required"}`,
  );
  const problems = reportProblems(attempt, suite, "capture");
  const evidenceComplete = attempt.post?.digest === attempt.pre.digest && !problems.length;
  console.log(
    "VINE evidence capture: " +
      (evidenceComplete ? "complete" : "incomplete") +
      "; completion still requires verification",
  );
  for (const problem of problems) console.error("VINE: " + problem);
  for (const r of attempt.reports)
    for (const message of r.limitations) console.warn("VINE: " + message);
  return result.code === 0 && !interrupted && !result.signal && evidenceComplete ? 0 : 1;
}
if (import.meta.main)
  main(async () => {
    process.exitCode = await run(args());
  });
