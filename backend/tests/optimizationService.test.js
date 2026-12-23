import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analyzePerformance } from '../src/services/optimizationService.js';
import * as ollama from '../src/llm/ollama.js';

describe('Optimization Service', () => {
  const dummyEvidence = {
    project: { name: "TestApp", framework: "React" },
    performance: {},
    astFindings: [],
    sourceContext: []
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles invalid evidence', async () => {
    const result = await analyzePerformance(null);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Invalid evidence');
  });

  it('handles connection error', async () => {
    vi.spyOn(ollama, 'generate').mockResolvedValue({ response: null, error: 'Network Error' });
    const result = await analyzePerformance(dummyEvidence);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Network Error');
  });

  it('parses valid json', async () => {
    const validJson = JSON.stringify({
      status: "optimization_candidate",
      problem: { type: "test" },
      recommendation: { strategy: "test" }
    });
    vi.spyOn(ollama, 'generate').mockResolvedValue({ response: validJson, error: null });
    
    const result = await analyzePerformance(dummyEvidence);
    expect(result.success).toBe(true);
    expect(result.candidate.status).toBe('optimization_candidate');
  });

  it('extracts markdown-wrapped JSON', async () => {
    const validJson = JSON.stringify({
      status: "optimization_candidate",
      problem: { type: "test" },
      recommendation: { strategy: "test" }
    });
    const wrapped = `Here is your JSON:\n\`\`\`json\n${validJson}\n\`\`\``;
    
    vi.spyOn(ollama, 'generate').mockResolvedValue({ response: wrapped, error: null });
    
    const result = await analyzePerformance(dummyEvidence);
    expect(result.success).toBe(true);
    expect(result.candidate.problem.type).toBe('test');
  });

  it('handles malformed JSON gracefully', async () => {
    vi.spyOn(ollama, 'generate').mockResolvedValue({ response: '{ bad json', error: null });
    
    const result = await analyzePerformance(dummyEvidence);
    expect(result.success).toBe(false);
    expect(result.error).toContain('Failed to parse JSON');
  });

  it('validates required fields', async () => {
    const incompleteJson = JSON.stringify({ status: "test" }); // missing problem, recommendation
    vi.spyOn(ollama, 'generate').mockResolvedValue({ response: incompleteJson, error: null });
    
    const result = await analyzePerformance(dummyEvidence);
    expect(result.success).toBe(false);
    expect(result.error).toContain('missing required structured fields');
  });
});
