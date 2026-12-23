import { runBenchmark } from '../services/puppeteerService.js';

export const benchmarkTool = {
  name: 'benchmark',
  description: 'Re-run the profiler to measure current performance',
  permission: 'read',
  async execute(args, context) {
    // Only allow configured localhost URL for security
    const targetUrl = args.url || 'http://localhost:5174';
    if (!targetUrl.startsWith('http://localhost:5174')) {
      throw new Error(`Invalid URL: ${targetUrl}. Only localhost:5174 is permitted for security.`);
    }

    try {
      const results = await runBenchmark(targetUrl, 5);
      return results;
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
};
