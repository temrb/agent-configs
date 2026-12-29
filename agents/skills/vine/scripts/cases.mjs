import fs from "node:fs";
import { isDeepStrictEqual as equal } from "node:util";
import {
  args,
  canonical,
  controls,
  git,
  main,
  manifest,
  matches,
  options,
  policy,
  readJSON,
  rootAt,
  safe,
  schema,
  secret,
  sha,
} from "./common.mjs";
import { inspect } from "./evaluate.mjs";
import { inputKind, revision } from "./snapshot.mjs";

function fixtures(c, p, current) {
  if (!Array.isArray(c.fixturePaths) || !c.fixturePaths.length)
    throw Error("Declare the final test and fixture paths");
  const files = new Map(current.entries.map((e) => [e.path, e]));
  const entries = [...c.fixturePaths].sort().map((name) => {
    if (/[*?\[\]{}]/.test(name) || secret(canonical(name), p.inputs.sensitive))
      throw Error("Case fixtures must be exact nonsensitive paths");
    const file = files.get(name);
    if (file?.kind !== "file")
      throw Error("Fixture absent from the current input manifest: " + name);
    return { path: name, digest: file.digest };
  });
  return { entries, digest: sha(JSON.stringify(entries)) };
}
function load(root, p, id) {
  if (!/^[A-Za-z0-9_-]+$/.test(id ?? "")) throw Error("Invalid attempt ID");
  const dir = safe(root, p.evidenceDir + "/" + id);
  const a = schema("attempt", readJSON(safe(dir, "attempt.json")));
  if (a.id !== id) throw Error("Case attempt ID mismatch");
  return { dir, a };
}

function inspectRed(ctx, red, dir, root) {
  const bytes = fs.readFileSync(safe(dir, "policy.json"));
  const historical = schema("project", JSON.parse(bytes));
  const pkg = fs.readFileSync(safe(dir, "package.json"));
  const script = historical.suites[red.suite]?.script;
  const digest = (name) => red.pre.entries.find((e) => e.path === name)?.digest;
  if (digest("package.json") !== sha(pkg) || !Object.hasOwn(JSON.parse(pkg).scripts ?? {}, script))
    throw Error("Red historical package script identity mismatch");
  if (digest(".vine/project.json") !== sha(bytes))
    throw Error("Red historical policy manifest mismatch");
  const problems = inspect(
    {
      ...ctx,
      root,
      p: historical,
      head: red.evaluatedRevision,
      current: red.pre,
      policyDigest: sha(bytes),
    },
    dir,
    red,
    "red",
  );
  if (problems.length) throw Error(problems.join(", "));
  return historical;
}

function discriminator(a, id, outcome, paths) {
  const matches = a.reports.flatMap((report) =>
    report.observation.scenarios
      .filter((s) => s.id === id)
      .map((s) => ({ ...s, adapter: report.adapter })),
  );
  if (
    matches.length !== 1 ||
    matches[0].outcome !== outcome ||
    matches[0].expectation !== "ordinary"
  )
    throw Error(
      (outcome === "failed" ? "Red assertion" : "Green assertion") +
        " unconfirmed or inverted: " +
        id,
    );
  const { source, adapter } = matches[0];
  if (source && !paths.includes(source))
    throw Error("Case overlay must include the test source: " + source);
  return { source, adapter };
}

function distinctImplementation(p, historical, c, red, green) {
  if (!p.inputs.implementation?.length || !historical.inputs.implementation?.length)
    throw Error("Cases require inputs.implementation globs on both states");
  const excluded = new Set([...c.fixturePaths, ...controls(p), ...controls(historical)]);
  for (const a of [red, green])
    for (const r of a.reports)
      for (const s of r.observation.scenarios) if (s.source) excluded.add(s.source);
  const entries = (a) =>
    a.pre.entries.filter(
      (e) =>
        !excluded.has(e.path) &&
        [p, historical].every(
          (policy) =>
            inputKind(policy, e.path) === "included" &&
            policy.inputs.implementation.some((pattern) => matches(e.path, pattern)),
        ),
    );
  if (equal(entries(red), entries(green)))
    throw Error("No distinct implementation input state. Red/green is inconclusive");
}

function checkAssociation(c, red, green) {
  if (red.case !== c.id || green.case !== c.id || red.id === green.id || red.suite !== green.suite)
    throw Error("Case attempt association mismatch");
}

export function associate(ctx, c, checks, { replayRoot, task, setup }) {
  const { root, p } = ctx;
  const overlay = fixtures(c, p, ctx.current);
  if (overlay.digest !== c.testFixtureDigest) throw Error("Case final test/fixture digest changed");
  const redRoot = replayRoot ?? root;
  const { a: red, dir: redDir } = load(redRoot, p, c.redAttempt);
  const { a: green, dir: greenDir } = load(root, p, c.greenAttempt);
  checkAssociation(c, red, green);
  if ((task && green.task !== task) || (setup && green.setup !== setup))
    throw Error("Green task or setup differs");
  if (red.evaluatedRevision !== c.defectiveRevision || green.evaluatedRevision !== c.fixedRevision)
    throw Error("Case revision association mismatch");
  if (c.chronology === "unconfirmed" || !c.setupValidated)
    throw Error("Case chronology or setup unconfirmed");
  if (redRoot !== root) {
    if (
      c.chronology !== "replay" ||
      revision(redRoot, c.defectiveRevision) !== c.defectiveRevision ||
      revision(root, c.defectiveRevision) !== c.defectiveRevision
    )
      throw Error("Replay requires a shared defective commit");
    git(root, "merge-base", c.defectiveRevision, ctx.head);
  }
  if (red.project !== redRoot || red.cwd !== redRoot)
    throw Error("Red checkout differs. Use --replay-root with the original checkout for a replay.");
  for (const a of [red, green])
    for (const f of overlay.entries)
      if (a.pre.entries.find((e) => e.path === f.path)?.digest !== f.digest)
        throw Error("Final reproducer differs between red and green. Replay required.");
  const historical = inspectRed(ctx, red, redDir, redRoot);
  const problems = inspect(ctx, greenDir, green, "green");
  if (problems.length)
    throw Error("Green or surrounding obligations incomplete: " + problems.join(", "));
  for (const id of c.tests) {
    const failed = discriminator(red, id, "failed", c.fixturePaths);
    const passed = discriminator(green, id, "passed", c.fixturePaths);
    if (!equal(failed, passed)) throw Error("Case discriminator changed runner or source");
  }
  distinctImplementation(p, historical, c, red, green);
  if (c.chronology === "red-before-fix" && Date.parse(red.endedAt) > Date.parse(green.startedAt))
    throw Error("Chronology inconsistent");
  if (!checks.complete) throw Error("Green or surrounding obligations incomplete");
  return {
    case: c.id,
    association: "mechanically consistent",
    caseReview: "Verify oracle, fixture completeness, setup and chronology independently",
  };
}

// Fill only mechanical fields. Requirement, setup and chronology stay explicit.
export function makeCase(root, draft, replayRoot) {
  const p = policy(root);
  const { a: red } = load(replayRoot ?? root, p, draft.redAttempt);
  const { a: green } = load(root, p, draft.greenAttempt);
  checkAssociation(draft, red, green);
  return schema("case", {
    ...draft,
    schemaVersion: 2,
    defectiveRevision: red.evaluatedRevision,
    fixedRevision: green.evaluatedRevision,
    testFixtureDigest: fixtures(draft, p, manifest(root, p)).digest,
  });
}
if (import.meta.main)
  main(() => {
    const a = args();
    options(a, ["root", "draft", "replay-root"]);
    if (!a.draft) throw Error("Pass --draft FILE");
    console.log(
      JSON.stringify(
        makeCase(
          rootAt(a.root),
          readJSON(a.draft),
          a["replay-root"] && fs.realpathSync(a["replay-root"]),
        ),
        null,
        2,
      ),
    );
  });
