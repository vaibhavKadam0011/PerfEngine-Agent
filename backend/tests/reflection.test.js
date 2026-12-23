import { describe, it, expect } from 'vitest';
import { Reflection } from '../src/agent/Reflection.js';

describe('Reflection Module', () => {
  it('classifies TEST_FAILURE correctly', () => {
    const reflection = new Reflection();
    const state = {
      currentAttempt: 1,
      testResults: { success: false },
      evaluation: { decision: 'REVERT' },
      optimizationCandidates: [{ problem: { file: 'A.jsx' }, recommendation: { strategy: 'S1' } }]
    };
    const result = reflection.reflect(state);
    
    expect(result.failureType).toBe('TEST_FAILURE');
    expect(result.strategyFingerprint).toBe('A.jsx-S1');
    expect(result.attempt).toBe(1);
  });

  it('classifies PERFORMANCE_REGRESSION correctly', () => {
    const reflection = new Reflection();
    const state = {
      currentAttempt: 1,
      testResults: { success: true },
      evaluation: { regressionDetected: true },
      optimizationCandidates: [{ problem: { file: 'B.jsx' }, recommendation: { strategy: 'S2' } }]
    };
    const result = reflection.reflect(state);
    
    expect(result.failureType).toBe('PERFORMANCE_REGRESSION');
    expect(result.strategyFingerprint).toBe('B.jsx-S2');
  });

  it('classifies NO_MEANINGFUL_IMPROVEMENT correctly', () => {
    const reflection = new Reflection();
    const state = {
      currentAttempt: 1,
      testResults: { success: true },
      evaluation: { regressionDetected: false, performanceImproved: false },
      optimizationCandidates: []
    };
    const result = reflection.reflect(state);
    
    expect(result.failureType).toBe('NO_MEANINGFUL_IMPROVEMENT');
    expect(result.strategyFingerprint).toBe('unknown-strategy');
  });
});
