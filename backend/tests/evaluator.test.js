import { describe, it, expect } from 'vitest';
import { compareMetrics } from '../src/services/benchmarkService.js';
import { Evaluator } from '../src/agent/Evaluator.js';

describe('Benchmark Service', () => {
  it('calculates metrics correctly for lower-is-better', () => {
    const before = { median: { loadTime: 1000 } };
    const after = { median: { loadTime: 900 } };
    
    const result = compareMetrics(before, after);
    expect(result.loadTime.delta).toBe(-100);
    expect(result.loadTime.percentageChange).toBe(-10);
    expect(result.loadTime.direction).toBe('improved');
  });

  it('handles degraded metrics', () => {
    const before = { median: { loadTime: 1000 } };
    const after = { median: { loadTime: 1100 } };
    
    const result = compareMetrics(before, after);
    expect(result.loadTime.delta).toBe(100);
    expect(result.loadTime.direction).toBe('degraded');
  });
});

describe('Evaluator', () => {
  it('KEEP if tests pass and improvement > 5%', () => {
    const evaluator = new Evaluator();
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 900 } }, // 10% improvement
      testResults: { success: true }
    };
    
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('KEEP');
    expect(result.performanceImproved).toBe(true);
  });

  it('REVERT if improvement is less than threshold', () => {
    const evaluator = new Evaluator();
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 980 } }, // Only 2% improvement
      testResults: { success: true }
    };
    
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('REVERT');
    expect(result.performanceImproved).toBe(false);
  });

  it('REVERT if tests fail', () => {
    const evaluator = new Evaluator();
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { median: { loadTime: 900 } },
      testResults: { success: false }
    };
    
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('REVERT');
    expect(result.testsPassed).toBe(false);
  });

  it('REVERT if benchmark fails', () => {
    const evaluator = new Evaluator();
    const state = {
      baselineMetrics: { median: { loadTime: 1000 } },
      benchmarkResults: { success: false, error: 'spawn Unknown system error -88' },
      testResults: { success: true }
    };
    
    const result = evaluator.evaluate(state);
    expect(result.decision).toBe('REVERT');
    expect(result.reasoning).toContain('Benchmark failed');
    expect(result.benchmarkError).toContain('-88');
  });
});
