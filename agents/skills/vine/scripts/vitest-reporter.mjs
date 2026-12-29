// Vitest's JSON reporter includes test metadata but omits the .fails flag.
// Record it before JSON serialization while the runner still knows the mode.
export default class VineReporter {
  onTestCaseResult(test) {
    if (!test.options || !("fails" in test.options)) return;
    test.meta().vine = {
      project: test.project.name ?? "",
      expectation: test.options.fails ? "inverted" : "ordinary",
    };
  }
}
