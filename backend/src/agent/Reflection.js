export class Reflection {
  reflect(state) {
    const evaluation = state.evaluation;
    const patch = state.patch;
    const testResults = state.testResults;
    const candidate = state.optimizationCandidates[state.optimizationCandidates.length - 1];

    let failureType = 'UNKNOWN_FAILURE';
    let reason = 'Failed for unknown reasons.';

    if (!testResults || !testResults.success) {
      failureType = 'TEST_FAILURE'; // Or BUILD_FAILURE depending on what failed
      reason = 'Application failed to build or tests did not pass.';
    } else if (evaluation.regressionDetected) {
      failureType = 'PERFORMANCE_REGRESSION';
      reason = 'Performance degraded after applying the patch.';
    } else if (!evaluation.performanceImproved) {
      failureType = 'NO_MEANINGFUL_IMPROVEMENT';
      reason = 'The optimization did not produce a measurable or meaningful improvement.';
    }

    const strategyFingerprint = candidate ? `${candidate.problem?.file || 'unknown'}-${candidate.recommendation?.strategy || 'unknown'}` : 'unknown-strategy';

    return {
      attempt: state.currentAttempt,
      patchId: patch ? patch.patchId : 'none',
      strategyFingerprint,
      failureType,
      reason,
      metrics: state.benchmarkResults || null,
      timestamp: new Date().toISOString()
    };
  }
}
