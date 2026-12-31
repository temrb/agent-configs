import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
// Older Node versions lack the entrypoint flag and would skip every CLI.
if (typeof import.meta.main !== "boolean") throw Error("VINE requires Node 24.19.0 or later");

// Oldest tested versions. Later ones are accepted and recorded with each attempt.
export const MINIMUM = { node: "24.19.0", bun: "1.4.2" };
export const VERSION = "2.0.0";
export const RUNTIME = [
  "SKILL.md",
  "references/regression-triage.md",
  "references/test-oracles.md",
  "references/test-ownership.md",
  "references/verification-evidence.md",
  "schemas/project.schema.json",
  "schemas/attempt.schema.json",
  "schemas/case.schema.json",
  "scripts/common.mjs",
  "scripts/reports.mjs",
  "scripts/run-check.mjs",
  "scripts/verify-evidence.mjs",
  "scripts/audit-test-diff.mjs",
  "scripts/install.mjs",
  "scripts/snapshot.mjs",
  "scripts/plan.mjs",
  "scripts/foundation.mjs",
  "scripts/evaluate.mjs",
  "scripts/cases.mjs",
  "scripts/vitest-reporter.mjs",
  "references/foundation.md",
  "references/project.example.json",
];

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
export function atLeast(actual, minimum) {
  const parse = (version) => /^(\d+)\.(\d+)\.(\d+)/.exec(version)?.slice(1).map(Number);
  const found = parse(actual),
    wanted = parse(minimum);
  if (!found || !wanted) return false;
  const i = found.findIndex((part, index) => part !== wanted[index]);
  return i === -1 || found[i] > wanted[i];
}
export function requireVersion(name, actual, minimum = MINIMUM[name]) {
  if (!atLeast(actual, minimum))
    throw Error(`VINE requires ${name} ${minimum} or later; found ${actual}`);
}
export function atomic(p, value) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const temp = `${p}.${randomUUID()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", {
    mode: 0o600,
  });
  fs.renameSync(temp, p);
}
export function validate(value, schema, at = "$") {
  if (schema.const !== undefined && value !== schema.const) throw Error(`${at}: unsupported value`);
  if (schema.enum && !schema.enum.includes(value)) throw Error(`${at}: invalid enum`);
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (schema.type && !(Array.isArray(schema.type) ? schema.type : [schema.type]).includes(type))
    throw Error(`${at}: expected ${schema.type}`);
  if (type === "object") {
    for (const key of schema.required ?? [])
      if (!Object.hasOwn(value, key)) throw Error(`${at}: missing ${key}`);
    for (const [key, child] of Object.entries(value)) {
      const rule =
        schema.properties && Object.hasOwn(schema.properties, key)
          ? schema.properties[key]
          : schema.additionalProperties;
      if (rule === false || rule === undefined) throw Error(`${at}: unknown ${key}`);
      if (rule !== true) validate(child, rule, `${at}.${key}`);
    }
  }
  if (type === "array") {
    if (schema.minItems && value.length < schema.minItems) throw Error(`${at}: too few items`);
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length)
      throw Error(`${at}: duplicate items`);
    value.forEach((v, i) => validate(v, schema.items, `${at}[${i}]`));
  }
  if (type === "string") {
    if (schema.minLength && value.length < schema.minLength) throw Error(`${at}: empty string`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      throw Error(`${at}: invalid format`);
  }
}
const schemas = new Map();
export function schema(name, value) {
  if (!schemas.has(name))
    schemas.set(name, readJSON(path.join(HERE, "../schemas", name + ".schema.json")));
  validate(value, schemas.get(name));
  return value;
}
export function args(argv = process.argv.slice(2)) {
  const out = { extra: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--") {
      out.extra = argv.slice(i + 1);
      break;
    }
    if (!argv[i].startsWith("--") || !argv[i + 1] || argv[i + 1].startsWith("--"))
      throw Error(`Expected --option value: ${argv[i]}`);
    const key = argv[i].slice(2);
    if (key in out) throw Error(`Duplicate option ${key}`);
    out[key] = argv[++i];
  }
  return out;
}
export function options(a, allowed, selection = false) {
  if (!selection && a.extra?.length) throw Error("Unexpected selection arguments");
  for (const key of ["development", "remove", "diagnostic", "reconcile", "full", "history"]) {
    if (key in a && !["true", "false"].includes(a[key]))
      throw Error("Expected true or false for --" + key);
  }
  for (const key of Object.keys(a))
    if (!["extra", ...allowed].includes(key)) throw Error(`Unknown option --${key}`);
}
export function git(root, ...argv) {
  return execFileSync("git", ["-C", root, ...argv], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 32 * 1024 * 1024,
  });
}
export function rootAt(explicit) {
  if (explicit) return fs.realpathSync(explicit);
  let dir = process.cwd();
  while (!fs.existsSync(path.join(dir, ".vine/project.json"))) {
    const parent = path.dirname(dir);
    if (parent === dir) throw Error("No .vine/project.json; pass --root PROJECT");
    dir = parent;
  }
  return fs.realpathSync(dir);
}
export function safe(root, relative) {
  if (
    path.isAbsolute(relative) ||
    /^[A-Za-z]:/.test(relative) ||
    relative.includes("\0") ||
    relative.split(/[\\/]/).includes("..")
  )
    throw Error(`Unsafe relative path: ${relative}`);
  const dest = path.resolve(root, relative);
  const containment = path.relative(root, dest);
  if (
    containment === ".." ||
    containment.startsWith(`..${path.sep}`) ||
    path.isAbsolute(containment)
  )
    throw Error(`Outside project root: ${relative}`);
  let cursor = dest;
  while (cursor !== root) {
    if (fs.lstatSync(cursor, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error(`Symlink path: ${relative}`);
    const parent = path.dirname(cursor);
    if (parent === cursor) throw Error(`Outside project root: ${relative}`);
    cursor = parent;
  }
  return dest;
}
export function canonical(name) {
  if (
    !name ||
    path.posix.isAbsolute(name) ||
    name.includes("\\") ||
    name.includes("\0") ||
    /^[A-Za-z]:/.test(name) ||
    name.split("/").some((s) => !s || s === "." || s === "..")
  )
    throw Error("Expected canonical project-relative path: " + name);
  return name;
}
export function controls(p) {
  return ["package.json", ".vine/project.json", ...p.authority];
}
export function readPolicy(root, trustedFile = null) {
  requireVersion("node", process.versions.node);
  const p = schema("project", readJSON(trustedFile ?? safe(root, ".vine/project.json")));
  for (const [name, minimum] of Object.entries(MINIMUM))
    if (!atLeast(p.runtime[name], minimum))
      throw Error(`Project runtime.${name} must be ${minimum} or later`);
  for (const pattern of p.inputs.sensitive ?? []) canonical(pattern);
  for (const doc of controls(p)) {
    if (secret(canonical(doc), p.inputs.sensitive))
      throw Error("Secret cannot be authority: " + doc);
  }
  return p;
}
export function policy(root, trustedFile = null) {
  const p = readPolicy(root, trustedFile);
  for (const doc of controls(p))
    if (!fs.existsSync(safe(root, doc))) throw Error("Missing authority " + doc);
  const pkg = readJSON(safe(root, "package.json"));
  if (new Set(p.routing.map((rule) => rule.id)).size !== p.routing.length)
    throw Error("Duplicate routing rule ID");
  for (const [id, suite] of Object.entries(p.suites)) {
    if (
      !id.trim() ||
      !Object.hasOwn(pkg.scripts ?? {}, suite.script) ||
      typeof pkg.scripts[suite.script] !== "string" ||
      !pkg.scripts[suite.script].trim()
    )
      throw Error(`Suite ${id}: missing package script ${suite.script}`);
    const reportPaths = suite.reports.map((report) => safe(root, report.path));
    if (new Set(reportPaths).size !== reportPaths.length)
      throw Error(`Suite ${id}: duplicate report destination`);
    if (suite.category === "behavioral" && !suite.reports.some((r) => r.adapter !== "json-status"))
      throw Error(`Suite ${id}: behavioral checks require scenario reports`);
    if (suite.reports.filter((r) => r.adapter === "vitest").length > 1)
      throw Error(`Suite ${id}: ambiguous Vitest output destinations`);
    if (
      suite.reports.some((r) => r.adapter === "built") &&
      (suite.artifact === "none" || !suite.expectedBoundaries?.length)
    )
      throw Error(`Suite ${id}: built reports require artifact and expectedBoundaries`);
    for (const report of suite.reports) {
      canonical(report.path);
      if (report.expectedTests && !["vitest", "playwright"].includes(report.adapter))
        throw Error("expectedTests is only supported for Vitest and Playwright");
    }
    if (
      suite.filterEnv.some(
        (key) =>
          !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || ["node", "bun", "__proto__"].includes(key),
      )
    )
      throw Error("Invalid filter environment name");
    if (suite.produces && (suite.artifact !== "none" || suite.category !== "command"))
      throw Error("A build producer must be a command without an input artifact");
    if (
      suite.artifact !== "none" &&
      (!suite.buildSuite || p.suites[suite.buildSuite]?.produces !== suite.artifact)
    )
      throw Error("Artifact checks require a matching buildSuite producer");
    if (suite.artifact === "none" && suite.buildSuite) throw Error("Unexpected buildSuite");
    for (const expression of suite.selection) new RegExp(expression);
  }
  for (const [scope, ids] of Object.entries(p.scopes))
    for (const id of ids)
      if (!Object.hasOwn(p.suites, id)) throw Error(`${scope}: unknown suite ${id}`);
  for (const [boundary, ids] of Object.entries(p.boundaries))
    for (const id of ids)
      if (!Object.hasOwn(p.suites, id)) throw Error(`${boundary}: unknown suite ${id}`);
  for (const rule of p.routing)
    for (const boundary of rule.boundaries)
      if (!Object.hasOwn(p.boundaries, boundary))
        throw Error(`Routing ${rule.id}: unknown boundary ${boundary}`);
  for (const input of p.inputs.extra)
    if (secret(canonical(input), p.inputs.sensitive))
      throw Error(`Secret cannot be a declared verification input: ${input}`);
    else if (!fs.existsSync(safe(root, input))) throw Error(`Missing declared input ${input}`);
  if (p.evidenceDir !== ".cloudflare/vine-evidence") throw Error("Unsupported evidence directory");
  return p;
}
// Conservative path globs: wildcards include dotfiles, which own CI and policy.
// Supported syntax is *, ** and ?; other characters are literal.
export function matches(name, pattern) {
  let regex = "^";
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === "*" && pattern[i + 1] === "*") {
      i++;
      if (pattern[i + 1] === "/") {
        i++;
        regex += "(?:.*/)?";
      } else regex += ".*";
    } else if (pattern[i] === "*") regex += "[^/]*";
    else if (pattern[i] === "?") regex += "[^/]";
    else regex += pattern[i].replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
  }
  return new RegExp(regex + "$", "s").test(name);
}
export function secret(name, patterns = []) {
  if (patterns.some((pattern) => matches(name, pattern))) return true;
  const base = path.posix.basename(name);
  if (
    [
      ".npmrc",
      ".pypirc",
      ".netrc",
      ".git-credentials",
      "credentials.json",
      "service-account.json",
      "secrets.yaml",
      "secrets.yml",
      "api-token.txt",
    ].includes(base) ||
    /(^|\/)\.codex\/auth\.json$/.test(name)
  )
    return true;
  return (
    (/^(\.env(?:\.|$)|\.dev\.vars|credentials$|id_(rsa|ed25519)|.*\.(pem|key)$)/i.test(base) &&
      !/\.example$/.test(base)) ||
    /(^|\/)(\.aws|\.ssh)(\/|$)/.test(name)
  );
}
export { manifest } from "./snapshot.mjs";
export function helperIdentity() {
  // Editorial updates are tracked by the installer separately from evidence compatibility.
  return sha(
    JSON.stringify(
      RUNTIME.filter((name) => name.startsWith("scripts/") || name.startsWith("schemas/")).map(
        (name) => [name, sha(fs.readFileSync(safe(path.dirname(HERE), name)))],
      ),
    ),
  );
}
export function executable(name) {
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    const candidate = path.join(dir, name);
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return fs.realpathSync(candidate);
    } catch {}
  }
  throw Error(`Missing executable ${name}`);
}
export function main(fn) {
  Promise.resolve()
    .then(fn)
    .catch((e) => {
      console.error(`VINE: ${e.message}`);
      process.exitCode = 1;
    });
}
