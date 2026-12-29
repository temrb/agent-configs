import fs from "node:fs";
import path from "node:path";
import { HERE, safe, sha } from "./common.mjs";
export const removalFeatures = ["hello", "work-items", "service-report", "all"];
export function evidenceEnv(dir, buildInput) {
  const env = { ...process.env, FOUNDATION_EVIDENCE_DIR: dir };
  delete env.VINE_INPUT_DIGEST;
  if (buildInput) env.VINE_INPUT_DIGEST = buildInput;
  return env;
}
export function command(suite, reportsDir, built, selection) {
  const argv = [
    "run",
    suite.script,
    ...suite.args.map((arg) => (arg === "{artifact}" ? (built?.path ?? "") : arg)),
    ...selection,
  ];
  const vitest = suite.reports.find((r) => r.adapter === "vitest");
  if (vitest)
    argv.push(
      "--allowOnly=false",
      "--reporter=" + path.join(HERE, "vitest-reporter.mjs"),
      "--reporter=json",
      "--outputFile=" + safe(reportsDir, vitest.path),
    );
  return argv;
}
export function artifact(root, suite) {
  const kind = suite.produces ?? suite.artifact;
  if (kind === "none") return null;
  const prefix = kind === "authority" ? "authority/" : "";
  const id = fs.readFileSync(safe(root, `${prefix}.cloudflare/build-id`), "utf8").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw Error("Invalid build identity");
  const relative = `.cloudflare/releases/${prefix}${id}`;
  const bytes = fs.readFileSync(safe(root, `${relative}/manifest.json`));
  const sealed = JSON.parse(bytes);
  if (
    sealed.version !== 1 ||
    sealed.buildId !== id ||
    !sealed.files ||
    typeof sealed.files !== "object" ||
    Array.isArray(sealed.files) ||
    !Object.keys(sealed.files).length
  )
    throw Error("Invalid sealed artifact manifest");
  const inventory = (prefix = "") =>
    fs.readdirSync(safe(root, `${relative}/${prefix}`)).flatMap((name) => {
      const file = prefix ? `${prefix}/${name}` : name;
      const location = safe(root, `${relative}/${file}`);
      const stat = fs.lstatSync(location);
      if (stat.isDirectory()) return inventory(file);
      if (!stat.isFile()) throw Error(`Non-file sealed artifact: ${file}`);
      return file === "manifest.json" ? [] : [file];
    });
  if (JSON.stringify(inventory().sort()) !== JSON.stringify(Object.keys(sealed.files).sort()))
    throw Error("Sealed artifact inventory incomplete");
  const actual = [];
  for (const name of Object.keys(sealed.files).sort()) {
    const digest = sha(fs.readFileSync(safe(root, `${relative}/${name}`)));
    if (digest !== sealed.files[name]) throw Error(`Sealed artifact changed: ${name}`);
    actual.push([name, digest]);
  }
  return {
    path: relative,
    digest: sha(bytes),
    buildId: id,
    filesDigest: sha(JSON.stringify(actual)),
    inputDigest:
      typeof sealed.vineInputDigest === "string" && /^[a-f0-9]{64}$/.test(sealed.vineInputDigest)
        ? sealed.vineInputDigest
        : null,
  };
}
