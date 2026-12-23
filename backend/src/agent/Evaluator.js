import { compareMetrics } from '../services/benchmarkService.js';

const MIN_IMPROVEMENT_PERCENT = 5;

export class Evaluator {
  evaluate(state) {
    const baseline = state.baselineMetrics;
    const current = state.benchmarkResults;
    const tests = state.testResults;

    let decision = 'KEEP';
    let performanceImproved = false;
    let regressionDetected = false;
    let reasoning = 'Optimization accepted based on improvements.';

    if (!current || current.success === false) {
      return {
        decision: 'REVERT',
        testsPassed: tests ? tests.success : false,
        buildPassed: tests ? tests.success : false,
        performanceImproved: false,
        regressionDetected: false,
        comparison: {},
        reasoning: 'Benchmark failed; performance could not be evaluated.',
        benchmarkError: current ? current.error : 'No benchmark results'
      };
    }

    const comparison = compareMetrics(baseline, current) || {};

    // Determine performance improvement based on loadTime (as primary metric for now)
    if (comparison.loadTime) {
      if (comparison.loadTime.percentageChange <= -MIN_IMPROVEMENT_PERCENT) {
        performanceImproved = true;
      } else if (comparison.loadTime.direction === 'degraded') {
        regressionDetected = true;
      }
    }

    const testsPassed = tests ? tests.success : false;

    if (!testsPassed) {
      decision = 'REVERT';
      reasoning = 'Tests or build failed after applying patch.';
    } else if (regressionDetected) {
      decision = 'REVERT';
      reasoning = 'Performance degraded.';
    } else if (!performanceImproved) {
      decision = 'REVERT'; // Defaulting to reject/revert if not explicitly reaching threshold
      reasoning = `Performance improvement did not meet minimum threshold of ${MIN_IMPROVEMENT_PERCENT}%.`;
    }

    console.log(`[Evaluator] testsPassed: ${testsPassed}, performanceImproved: ${performanceImproved}, regressionDetected: ${regressionDetected}, decision: ${decision}`);
    if (!testsPassed) {
      console.log(`[Evaluator] Test errors:`, tests ? tests.errors : 'No tests object');
    }

    return {
      decision,
      testsPassed,
      buildPassed: testsPassed, // Since run_tests runs npm build for now
      performanceImproved,
      regressionDetected,
      comparison,
      reasoning
    };
  }
}
