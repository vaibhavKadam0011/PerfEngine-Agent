export class Planner {
  decide(state) {
    if (state.status === 'finished' || state.status === 'error') {
      return { action: 'finish', reason: 'Task complete or errored', arguments: {} };
    }

    if (state.currentAttempt > state.maxAttempts) {
      return { action: 'finish', reason: 'Maximum attempts reached', arguments: {} };
    }

    if (!state.baselineMetrics) {
      return { action: 'profile_app', reason: 'No baseline exists', arguments: { url: 'http://localhost:5174' } };
    }

    if (!state.astFindings || state.astFindings.length === 0) {
      return { action: 'analyze_ast', reason: 'No AST findings', arguments: { files: [state.projectPath + '/src/components/Dashboard.jsx'] } };
    }

    if (!state.optimizationCandidates || state.optimizationCandidates.length < state.currentAttempt) {
      return { action: 'optimize', reason: 'Need optimization candidate for current attempt', arguments: {} };
    }

    if (!state.patch) {
      return { action: 'patch_code', reason: 'Patch not applied', arguments: { file: 'target-app/src/components/Dashboard.jsx', newCode: '/* new code */' } };
    }

    if (!state.testResults) {
      return { action: 'run_tests', reason: 'Tests not run', arguments: {} };
    }

    if (!state.benchmarkResults && state.testResults.success) {
      return { action: 'benchmark', reason: 'Benchmark not run', arguments: { url: 'http://localhost:5174' } };
    }

    if (!state.evaluation) {
      return { action: 'evaluate', reason: 'Evaluation pending', arguments: {} };
    }

    // Step 8: Rejection Path Loop
    if (state.evaluation.decision === 'REVERT') {
      if (!state.reverted) {
        return { action: 'revert_patch', reason: 'Evaluation decided to revert', arguments: { backupPath: state.patch.backupPath, originalFile: state.patch.originalPath } };
      }
      
      // We reverted, but did we reflect?
      // Since reflection creates a failedAttempt, we can check if failedAttempts length equals currentAttempt
      if (state.failedAttempts.length < state.currentAttempt) {
        return { action: 'reflect', reason: 'Need to classify failure', arguments: {} };
      }

      // If reflected, time to replan for the next attempt
      return { action: 'replan', reason: 'Prepare for next attempt', arguments: {} };
    }

    // If KEEP
    return { action: 'finish', reason: 'Optimization successful.', arguments: {} };
  }
}
