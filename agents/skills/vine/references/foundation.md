# Foundation example and runner contracts

## Try a complete case locally

Use an **empty disposable directory** with Git, Node 24.19.0 or later
and Bun 1.4.2 or later. The `runtime` values in a policy are minimums.
Set `VINE` to the absolute path of the managed skill or verified Foundation
source directory. This example uses a Node fixture
that emits the workerd report shape. It does not launch a Worker. The
[policy](project.example.json) belongs to this example. Review and adapt its
inputs, routing, scripts and reports before adopting it elsewhere.

```sh
set -eu
test -z "$(ls -A)"
git init -q
mkdir .vine src tests
cp "$VINE/references/project.example.json" .vine/project.json
cat > .gitignore <<'EOF'
.cloudflare/
.vine/install.json
node_modules/
EOF
cat > package.json <<'EOF'
{"scripts":{"test":"node tests/price.mjs","check":"node --check src/price.mjs"}}
EOF
echo 'export const price = cents => cents - 100;' > src/price.mjs
cat > tests/price.mjs <<'EOF'
import fs from "node:fs";
import {price} from "../src/price.mjs";
const results = [[50, 0], [200, 100]].map(([input, expected]) => {
  const actual = price(input);
  console.log({input, expected, actual});
  return {name: "price-" + input, source: "tests/price.mjs",
    status: actual === expected ? "passed" : "failed"};
});
const failed = results.some(r => r.status === "failed");
fs.writeFileSync(process.env.FOUNDATION_EVIDENCE_DIR + "/results.json",
  JSON.stringify({schemaVersion: 1, discovery: "completed-dispatch",
    status: failed ? "failed" : "passed", results}));
process.exitCode = failed ? 1 : 0;
EOF
git add .
git -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm baseline
mkdir -p .cloudflare/vine-local
out=.cloudflare/vine-local
runner="$VINE/scripts/run-check.mjs"
verify="$VINE/scripts/verify-evidence.mjs"
if node "$runner" --suite unit --task prices --case floor > "$out/red"; then
  echo "Expected a failure on the old implementation" >&2
  exit 1
fi
cat "$out/red"
```

Confirm the test reached the price assertion. An input of 50 cents returned
−50 instead of 0. The 200-cent control returned 100. In the same shell,
fix the lower bound and check the required suites.

```sh
echo 'export const price = cents => Math.max(0, cents - 100);' > src/price.mjs
node "$runner" --suite unit --task prices --case floor > "$out/green"
if node "$verify" --scope task --base HEAD --diagnostic true > "$out/partial.json"; then
  echo "Expected the pricing boundary to require syntax" >&2
  exit 1
fi
node "$runner" --suite syntax --task prices
red=$(sed -n 's/^VINE attempt \([^:]*\):.*/\1/p' "$out/red")
green=$(sed -n 's/^VINE attempt \([^:]*\):.*/\1/p' "$out/green")
cat > "$out/draft.json" <<EOF
{
  "id": "floor",
  "requirement": "A coupon cannot create a negative price",
  "oracle": "The minimum price is zero",
  "assertion": "price(50) equals 0",
  "tests": ["price-50"],
  "fixturePaths": ["tests/price.mjs"],
  "redAttempt": "$red",
  "greenAttempt": "$green",
  "surroundingSuites": [],
  "setupValidated": true,
  "chronology": "red-before-fix",
  "approval": null
}
EOF
node "$VINE/scripts/cases.mjs" --draft "$out/draft.json" > "$out/case.json"
node "$verify" --diagnostic true --base HEAD --case "$out/case.json"
```

The partial result lists `syntax` under `missing`. The final result lists
`unit` and `syntax` under `satisfied`, `complete: true` and `association:
"mechanically consistent"`. The successful control belongs in the suite,
outside the case's list of failed discriminators. The example grants no
independent approval.

## Native runner requirements

Project package scripts own execution. Each attempt gets a new absolute
`FOUNDATION_EVIDENCE_DIR` for native reports. Keep configured report paths
relative to it. Paths must be unique within a suite. `command` checks may use
just process status or `json-status` with a passed status. `behavioral` checks
require a scenario adapter.

- **workerd** uses the report shape above. Full coverage requires
  `completed-dispatch`, no filter, no skips and at least one executed scenario.
  Use stable unique names and provide project-relative `source` where available.
- **Vitest** uses one JSON path per suite. VINE supplies the output path, JSON
  reporter, [expectation reporter](../scripts/vitest-reporter.mjs) and
  `--allowOnly=false`. Use a script such as `vitest run` that forwards arguments.
- **Playwright** needs the project's JSON reporter configured to write under
  `FOUNDATION_EVIDENCE_DIR`. Enforce `forbidOnly` in the project. Retries that
  produce flakes, global errors, contradictory totals and missing titles fail.
- **Vitest and Playwright** need a reviewed `expectedTests` array on the report
  for a full obligation. For example, use
  `{"adapter":"vitest","path":"unit.json","expectedTests":["tests/price.test.mjs/floor"]}`.
  IDs include the project name followed by `::` when present, the relative
  file and the suite and test titles separated by slashes. Within titles and
  project names, percent, slash and colon use `%25`, `%2F` and `%3A`. Check
  `observation.scenarios` on an exploratory run and compare it with independent
  discovery for the intended projects, files and shards. Never approve the
  observed subset automatically. A missing or mismatched inventory leaves
  selection unknown. Skips and unknown expectation modes cannot satisfy full
  obligations.
- **removal** needs all four Foundation scenarios with successful isolated
  static and build results, covering `hello`, `work-items`, `service-report`
  and `all`.

## Built artifacts

Declare a command suite with `artifact: "none"` and
`produces: "application"` or `"authority"`. Its build must place the provided
`VINE_INPUT_DIGEST` into the freshly produced seal as `vineInputDigest`.
Include build settings, dependencies and lockfiles in the project inputs.
The successful producer attempt records those inputs, the runtime, command
and seal identity. Never relabel an existing release with a new digest.

The smoke suite names the producer in `buildSuite`, sets the corresponding
`artifact`, and declares nonempty `expectedBoundaries`. Use `{artifact}` as a
whole argument for the sealed path. Run the producer before the smoke check.
The [Foundation adapter](../scripts/foundation.mjs) checks the build ID,
complete release inventory, file digests and seal. The `built` report needs
`status: "passed"`, `buildId`, `manifestSHA256` and exactly the approved
`boundaries`. Optional `exclusions` are nonempty strings for review. A seal
without a source link or an eligible preceding build leaves verification
incomplete. Owners remain responsible for the build command and dependency
closure.
