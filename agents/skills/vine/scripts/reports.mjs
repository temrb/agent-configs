import fs from "node:fs";
import path from "node:path";
import { canonical, safe, sha } from "./common.mjs";
import { removalFeatures } from "./foundation.mjs";

function ensure(ok, message) {
  if (!ok) throw Error(message);
}
const text = (value) => typeof value === "string" && value.trim().length > 0;
const equalIds = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

function sourcePath(name, root, base = root) {
  ensure(text(name), "Missing test source");
  if (!root) return canonical(name);
  return canonical(path.relative(root, path.resolve(base, name)));
}

function identity(source, project, titles) {
  ensure(
    typeof project === "string" && titles.length && titles.every(text),
    "Invalid scenario identity",
  );
  const escape = (s) => s.replaceAll("%", "%25").replaceAll("/", "%2F").replaceAll(":", "%3A");
  return (
    (project ? escape(project) + "::" : "") +
    source.replaceAll("%", "%25").replaceAll(":", "%3A") +
    "/" +
    titles.map(escape).join("/")
  );
}

function vitest(data, root, record, issue) {
  ensure(
    Array.isArray(data.testResults) && typeof data.success === "boolean",
    "Invalid Vitest report",
  );
  if (!data.success) issue("suite-failed");
  let count = 0,
    failed = 0,
    passed = 0;
  for (const file of data.testResults) {
    const source = sourcePath(file.name, root);
    ensure(Array.isArray(file.assertionResults), "Invalid Vitest file result");
    if (file.status === "failed") issue("suite-failed");
    for (const r of file.assertionResults) {
      const mode = r.meta?.vine;
      ensure(
        !mode ||
          (["ordinary", "inverted"].includes(mode.expectation) && typeof mode.project === "string"),
        "Invalid Vitest metadata",
      );
      ensure(
        r.ancestorTitles === undefined || Array.isArray(r.ancestorTitles),
        "Invalid Vitest titles",
      );
      const titles = r.title !== undefined ? [...(r.ancestorTitles ?? []), r.title] : [r.fullName];
      if (r.fullName !== undefined)
        ensure(text(r.fullName) && r.fullName === titles.join(" "), "Inconsistent Vitest title");
      const id = identity(source, mode?.project ?? "", titles);
      const outcome = ["pending", "skipped", "todo", "disabled"].includes(r.status)
        ? "skipped"
        : r.status;
      ensure(["passed", "failed", "skipped"].includes(outcome), "Unknown Vitest status");
      record(id, outcome, mode?.expectation ?? "unknown", source);
      count++;
      if (outcome === "failed") failed++;
      if (outcome === "passed") passed++;
    }
  }
  for (const [key, value] of Object.entries({
    numTotalTests: count,
    numFailedTests: failed,
    numPassedTests: passed,
  })) {
    if (key in data) ensure(data[key] === value, "Inconsistent Vitest totals");
  }
  ensure(!data.success || !failed, "Contradictory Vitest success");
}

function playwright(data, root, record, issue) {
  ensure(
    Array.isArray(data.suites) && data.stats && Array.isArray(data.errors),
    "Invalid Playwright report",
  );
  const counts = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
  const base = root ? path.resolve(root, data.config?.rootDir ?? ".") : undefined;
  function visit(suites, parents = [], file = null) {
    for (const suite of suites) {
      ensure(text(suite.title), "Missing Playwright suite identity");
      const titles = parents.concat(suite.title);
      for (const spec of suite.specs ?? []) {
        const source = sourcePath(spec.file ?? suite.file ?? file, root, base);
        ensure(
          text(spec.title) && Array.isArray(spec.tests) && spec.tests.length,
          "Missing Playwright test identity",
        );
        for (const test of spec.tests) {
          const id = identity(source, test.projectName ?? "", [...titles.slice(1), spec.title]);
          const expected = test.expectedStatus,
            results = test.results;
          ensure(
            ["passed", "failed", "skipped"].includes(expected) &&
              Object.hasOwn(counts, test.status) &&
              Array.isArray(results) &&
              results.every((r) =>
                ["passed", "failed", "timedOut", "skipped", "interrupted"].includes(r.status),
              ),
            "Missing Playwright results",
          );
          counts[test.status]++;
          const skipped = !results.length || results.every((r) => r.status === "skipped");
          ensure(
            skipped === (test.status === "skipped") && (expected !== "skipped" || skipped),
            "Inconsistent Playwright skip",
          );
          const failed =
            test.status === "unexpected" ||
            test.status === "flaky" ||
            results.some((r) => r.status !== expected);
          if (
            results.some((r) => ["timedOut", "interrupted"].includes(r.status)) ||
            test.status === "flaky"
          )
            issue("runner-error");
          if (
            !skipped &&
            ((test.status === "expected" && failed) ||
              (test.status === "unexpected" && results.every((r) => r.status === expected)))
          )
            issue("inconsistent-outcome");
          record(
            id,
            skipped ? "skipped" : failed ? "failed" : "passed",
            expected === "failed" ? "inverted" : "ordinary",
            source,
          );
        }
      }
      visit(suite.suites ?? [], titles, suite.file ?? file);
    }
  }
  visit(data.suites);
  for (const [key, value] of Object.entries(counts))
    ensure(data.stats[key] === value, "Inconsistent Playwright totals");
  if (counts.unexpected || counts.flaky) issue("suite-failed");
  if (data.errors.length) issue("global-error");
}

export function parseReport(dir, spec, root = null) {
  const { adapter, path: filename } = spec;
  const result = { path: filename, adapter, status: "missing", issues: [], limitations: [] };
  const issue = (code) => {
    if (!result.issues.includes(code)) result.issues.push(code);
  };
  try {
    const file = safe(dir, filename);
    if (!fs.existsSync(file)) return { ...result, limitations: ["Required native report absent"] };
    const bytes = fs.readFileSync(file);
    result.digest = sha(bytes);
    const data = JSON.parse(bytes);
    const o = {
      executed: [],
      skipped: [],
      failed: [],
      expectedFailure: [],
      scenarios: [],
      discovery: "observed",
      selection: "full",
    };
    const ids = new Set();
    function record(id, outcome, expectation = "ordinary", source = null) {
      ensure(text(id) && !ids.has(id), "Missing or duplicate scenario identity");
      ids.add(id);
      o.scenarios.push({ id, source, expectation, outcome });
      if (outcome === "skipped") o.skipped.push(id);
      else {
        o.executed.push(id);
        if (outcome === "failed") o.failed.push(id);
        if (expectation === "inverted") o.expectedFailure.push(id);
      }
    }
    if (adapter === "workerd") {
      ensure(
        data.schemaVersion === 1 &&
          ["passed", "failed", "filtered"].includes(data.status) &&
          Array.isArray(data.results),
        "Invalid workerd completion report",
      );
      for (const r of data.results) {
        ensure(["passed", "skipped", "failed"].includes(r.status), "Invalid scenario result");
        record(
          r.name,
          r.status,
          "ordinary",
          r.source === undefined ? null : sourcePath(r.source, root),
        );
      }
      if (data.status === "failed") issue("suite-failed");
      if (data.status === "passed" && o.failed.length) issue("inconsistent-outcome");
      if (data.discovery !== "completed-dispatch") {
        o.discovery = "unknown";
        o.selection = "unknown";
        result.limitations.push("Dispatch incomplete or unobserved");
      }
      if (data.status === "filtered" || data.filter) o.selection = "filtered";
    } else if (adapter === "vitest" || adapter === "playwright") {
      (adapter === "vitest" ? vitest : playwright)(data, root, record, issue);
      if (!spec.expectedTests || !equalIds(ids, spec.expectedTests)) {
        o.selection = "unknown";
        result.limitations.push(
          spec.expectedTests
            ? "Scenario inventory differs from expectedTests"
            : "Full selection needs approved expectedTests",
        );
      }
      if (o.scenarios.some((s) => s.expectation === "unknown" && s.outcome !== "skipped"))
        result.limitations.push("Expectation mode unavailable for one or more scenarios");
    } else if (adapter === "built") {
      ensure(
        data.status === "passed" &&
          text(data.buildId) &&
          text(data.manifestSHA256) &&
          /^[0-9a-f]{64}$/.test(data.manifestSHA256) &&
          Array.isArray(data.boundaries) &&
          data.boundaries.length,
        "Invalid built smoke report",
      );
      if ("exclusions" in data) {
        ensure(
          Array.isArray(data.exclusions) && data.exclusions.every(text),
          "Invalid built exclusions",
        );
        result.limitations = [...new Set(data.exclusions)];
      }
      result.seal = { buildId: data.buildId, manifestSHA256: data.manifestSHA256 };
      for (const id of data.boundaries) record(id, "passed");
    } else if (adapter === "removal") {
      ensure(
        Array.isArray(data.results) &&
          equalIds(
            data.results.map((r) => r.feature),
            removalFeatures,
          ),
        "Incomplete removal report",
      );
      for (const r of data.results) {
        ensure(
          r.status === "Passed" && r.isolatedStaticAndBuild === true,
          "Incomplete removal report",
        );
        record(r.feature, "passed");
      }
    } else if (adapter === "json-status") {
      ensure(
        ["passed", "Passed"].includes(data.status),
        "Native status does not establish completion",
      );
      o.discovery = "unknown";
      o.selection = "unknown";
      result.limitations.push("Scenario discovery unavailable");
    } else throw Error("Unknown report adapter");
    for (const key of ["executed", "skipped", "failed", "expectedFailure"]) o[key].sort();
    return { ...result, status: "valid", observation: o };
  } catch (e) {
    return {
      ...result,
      status: "malformed",
      limitations: [e instanceof SyntaxError ? "Invalid native JSON" : e.message],
    };
  }
}
