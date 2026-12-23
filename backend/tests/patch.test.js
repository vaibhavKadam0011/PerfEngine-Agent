import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateSyntax } from '../src/services/patchService.js';
import { Evaluator } from '../src/agent/Evaluator.js';

describe('Patch Service', () => {
  it('validates correct syntax', () => {
    const validCode = `
      import React from 'react';
      function App() { return <div>Hello</div>; }
    `;
    const result = validateSyntax(validCode);
    expect(result.valid).toBe(true);
  });

  it('rejects invalid syntax', () => {
    const invalidCode = `
      function App() { return <div>Hello</div>
      // missing brace
    `;
    const result = validateSyntax(invalidCode);
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });
});

describe('Evaluator', () => {
  let evaluator;

  beforeEach(() => {
    evaluator = new Evaluator();
  });

  it('decides KEEP if performance improved and tests passed', () => {
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 800 } },
      testResults: { success: true }
    };
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('KEEP');
    expect(result.performanceImproved).toBe(true);
    expect(result.regressionDetected).toBe(false);
  });

  it('decides REVERT if tests failed', () => {
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 800 } },
      testResults: { success: false }
    };
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('REVERT');
  });

  it('decides REVERT if performance degraded', () => {
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 1200 } },
      testResults: { success: true }
    };
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('REVERT');
    expect(result.performanceImproved).toBe(false);
    expect(result.regressionDetected).toBe(true);
  });
});
