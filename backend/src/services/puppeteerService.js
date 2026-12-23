import puppeteer from 'puppeteer';

// Helper to calculate median
function getMedian(arr) {
  if (arr.length === 0) return 0;
  arr.sort((a, b) => a - b);
  const mid = Math.floor(arr.length / 2);
  return arr.length % 2 !== 0 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
}

// Helper to aggregate runs
function aggregateRuns(runs) {
  if (!runs || runs.length === 0) return {};

  const keys = Object.keys(runs[0]);
  const aggregated = { median: {}, min: {}, max: {}, mean: {} };

  keys.forEach(key => {
    const values = runs.map(run => run[key]).filter(v => typeof v === 'number' && !isNaN(v));
    if (values.length > 0) {
      aggregated.median[key] = getMedian([...values]);
      aggregated.min[key] = Math.min(...values);
      aggregated.max[key] = Math.max(...values);
      aggregated.mean[key] = values.reduce((a, b) => a + b, 0) / values.length;
    } else {
      aggregated.median[key] = null;
      aggregated.min[key] = null;
      aggregated.max[key] = null;
      aggregated.mean[key] = null;
    }
  });

  return aggregated;
}

const MACOS_CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const LINUX_CHROME_PATH = '/usr/bin/google-chrome';

export async function runPreflightCheck(url = 'about:blank') {
  let browser;
  let usedPath = undefined;
  
  const tryLaunch = async (executablePath) => {
    return await puppeteer.launch({
      headless: 'new',
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
  };

  try {
    // 1. Try default downloaded Chromium
    try {
      browser = await tryLaunch(undefined);
      usedPath = 'puppeteer-default';
    } catch (err) {
      if (err.message.includes('-88') || err.message.includes('Could not find Chrome')) {
        console.warn(`[Puppeteer Preflight] Default launch failed (${err.message}). Trying fallback paths...`);
        // 2. Try macOS local Chrome
        try {
          browser = await tryLaunch(MACOS_CHROME_PATH);
          usedPath = MACOS_CHROME_PATH;
        } catch (macErr) {
          // 3. Try Linux local Chrome
          browser = await tryLaunch(LINUX_CHROME_PATH);
          usedPath = LINUX_CHROME_PATH;
        }
      } else {
        throw err;
      }
    }

    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await browser.close();
    
    return { success: true, executablePath: usedPath };
  } catch (error) {
    if (browser) await browser.close().catch(() => {});
    return {
      success: false,
      stage: 'BROWSER_PREFLIGHT',
      error: error.message,
      browser: {
        executablePath: usedPath || 'unknown',
        architecture: process.arch,
        headless: true
      }
    };
  }
}

export async function runBenchmark(url, runs = 5) {
  console.log(`[Puppeteer] Starting benchmark for ${url} with ${runs} runs...`);
  
  // 1. Preflight Check
  const preflight = await runPreflightCheck(url);
  if (!preflight.success) {
    console.error(`[Puppeteer] Preflight failed: ${preflight.error}`);
    return preflight; // Returns the { success: false, stage: 'BROWSER_PREFLIGHT', ... } object
  }
  
  const results = [];
  let browser;
  
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      executablePath: preflight.executablePath !== 'puppeteer-default' ? preflight.executablePath : undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    for (let i = 0; i < runs; i++) {
      console.log(`[Puppeteer] Run ${i + 1}/${runs}`);
      const page = await browser.newPage();
      
      // We want consistent viewport
      await page.setViewport({ width: 1280, height: 800 });

      // Inject PerformanceObserver before navigation
      await page.evaluateOnNewDocument(() => {
        window.__perfMetrics = {};
        
        try {
          new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries();
            if (entries.length > 0) {
              window.__perfMetrics.fcp = entries[0].startTime;
            }
          }).observe({ type: 'paint', buffered: true });
        } catch (e) {
          console.error("Failed to observe paint", e);
        }

        try {
          new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries();
            if (entries.length > 0) {
              const lastEntry = entries[entries.length - 1];
              window.__perfMetrics.lcp = lastEntry.startTime;
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch (e) {
          console.error("Failed to observe LCP", e);
        }
      });

      // Navigate to the target page and wait for network idle to ensure everything is loaded
      await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

      // Fetch the metrics from Puppeteer
      const metrics = await page.metrics();
      
      // Evaluate custom metrics from the window object
      const customMetrics = await page.evaluate(() => {
        let loadTime = null;
        if (window.performance && window.performance.timing) {
          const t = window.performance.timing;
          loadTime = t.loadEventEnd - t.navigationStart;
        }
        return {
          fcp: window.__perfMetrics.fcp || null,
          lcp: window.__perfMetrics.lcp || null,
          loadTime
        };
      });

      // Puppeteer metrics are often in seconds for duration, we convert to ms where appropriate
      // ScriptDuration, TaskDuration, LayoutDuration, RecalcStyleDuration
      const runResult = {
        loadTime: customMetrics.loadTime,
        fcp: customMetrics.fcp,
        lcp: customMetrics.lcp,
        scriptDuration: (metrics.ScriptDuration || 0) * 1000,
        taskDuration: (metrics.TaskDuration || 0) * 1000,
        layoutDuration: (metrics.LayoutDuration || 0) * 1000,
        recalcStyleDuration: (metrics.RecalcStyleDuration || 0) * 1000,
        domNodes: metrics.Nodes || 0,
        jsHeapUsed: metrics.JSHeapUsedSize || 0,
        jsHeapTotal: metrics.JSHeapTotalSize || 0
      };

      results.push(runResult);
      await page.close();
    }
  } catch (error) {
    console.error(`[Puppeteer] Benchmark failed:`, error);
    return {
      success: false,
      stage: 'BENCHMARK',
      error: `Failed to benchmark application: ${error.message}`
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }

  const aggregated = aggregateRuns(results);
  
  return {
    success: true,
    runs: results,
    median: aggregated.median,
    mean: aggregated.mean,
    min: aggregated.min,
    max: aggregated.max,
    targetUrl: url,
    timestamp: new Date().toISOString(),
    config: {
      runs,
      viewport: '1280x800',
      networkThrottling: 'none',
      cpuThrottling: 'none'
    }
  };
}
