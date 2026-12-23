import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock puppeteer
vi.mock('puppeteer', () => ({
  default: {
    launch: vi.fn()
  }
}));

import puppeteer from 'puppeteer';
import { runBenchmark } from './puppeteerService.js';

describe('puppeteerService', () => {
  let mockBrowser;
  let mockPage;

  beforeEach(() => {
    mockPage = {
      setViewport: vi.fn(),
      evaluateOnNewDocument: vi.fn(),
      goto: vi.fn(),
      metrics: vi.fn().mockResolvedValue({
        ScriptDuration: 0.1,
        TaskDuration: 0.2,
        LayoutDuration: 0.05,
        RecalcStyleDuration: 0.01,
        Nodes: 100,
        JSHeapUsedSize: 1024,
        JSHeapTotalSize: 2048
      }),
      evaluate: vi.fn().mockResolvedValue({
        fcp: 50,
        lcp: 100,
        loadTime: 200
      }),
      close: vi.fn().mockResolvedValue()
    };

    mockBrowser = {
      newPage: vi.fn().mockResolvedValue(mockPage),
      close: vi.fn().mockResolvedValue()
    };

    puppeteer.launch.mockResolvedValue(mockBrowser);
  });

  it('runs benchmark the specified number of times and returns median metrics', async () => {
    const result = await runBenchmark('http://localhost:5174', 3);
    
    expect(puppeteer.launch).toHaveBeenCalled();
    // 1 preflight + 3 runs
    expect(mockBrowser.newPage).toHaveBeenCalledTimes(4);
    expect(mockPage.goto).toHaveBeenCalledTimes(4);
    
    expect(result.runs.length).toBe(3);
    expect(result.targetUrl).toBe('http://localhost:5174');
    expect(result.median).toBeDefined();
    expect(result.median.fcp).toBe(50);
    expect(result.median.lcp).toBe(100);
    expect(result.median.loadTime).toBe(200);
    
    // Check conversions
    expect(result.median.scriptDuration).toBe(100); // 0.1 * 1000
    expect(result.median.taskDuration).toBe(200); // 0.2 * 1000
  });

  it('returns failure object on errors', async () => {
    mockPage.goto.mockRejectedValue(new Error('Navigation timeout'));
    
    const result = await runBenchmark('http://localhost:5174', 1);
    expect(result.success).toBe(false);
    expect(result.stage).toBe('BROWSER_PREFLIGHT');
    expect(result.error).toContain('Navigation timeout');
    expect(mockBrowser.close).toHaveBeenCalled();
  });
});
