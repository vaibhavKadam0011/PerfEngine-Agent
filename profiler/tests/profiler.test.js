import { describe, it, expect } from 'vitest';
import { profileApplication } from '../src/browser/browser.js';

describe('Profiler Module', () => {
  it('should expose profileApplication function', () => {
    expect(typeof profileApplication).toBe('function');
  });

  // We skip actual browser launch in basic test to avoid hanging without a target server running
  it.skip('should return expected structure', async () => {
    const result = await profileApplication('http://example.com');
    expect(result).toHaveProperty('url');
    expect(result).toHaveProperty('navigation');
    expect(result.navigation).toHaveProperty('domContentLoaded');
    expect(result).toHaveProperty('webVitals');
    expect(result).toHaveProperty('javascript');
  }, 10000);
});
