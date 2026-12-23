export const evaluateTool = {
  name: 'evaluate',
  description: 'Evaluate benchmark results against baseline',
  permission: 'read',
  async execute(args, context) {
    // Evaluation logic happens in the agent layer, but we can have a tool call for it if we want it isolated,
    // or just call the Evaluator instance directly. The agent flow requires a tool to make an observation.
    const baseline = context.state.baselineMetrics;
    const current = context.state.benchmarkResults;
    const tests = context.state.testResults;

    let decision = 'keep';
    let performanceImproved = false;

    if (baseline && current) {
      performanceImproved = current.navigation.totalLoadTime < baseline.navigation.totalLoadTime;
    }

    if (tests && !tests.passed) {
      decision = 'revert';
    } else if (!performanceImproved) {
      decision = 'revert'; // revert if no improvement
    }

    return { decision, performanceImproved };
  }
};
