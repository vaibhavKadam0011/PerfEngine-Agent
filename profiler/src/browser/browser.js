import puppeteer from 'puppeteer';

export async function profileApplication(url) {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  // Enable Performance domains
  const client = await page.target().createCDPSession();
  await client.send('Performance.enable');

  const result = {
    url,
    timestamp: new Date().toISOString(),
    navigation: {
      domContentLoaded: 0,
      loadComplete: 0,
      totalLoadTime: 0
    },
    webVitals: {
      lcp: null,
      cls: null
    },
    javascript: {
      scriptCount: 0,
      totalTransferSize: 0,
      longTasks: 0
    }
  };

  try {
    // Collect Long Tasks
    let longTasksCount = 0;
    await page.evaluateOnNewDocument(() => {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__LONG_TASKS_COUNT = (window.__LONG_TASKS_COUNT || 0) + 1;
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    });

    await page.goto(url, { waitUntil: 'networkidle0' });

    // Collect Navigation metrics
    const perfTiming = await page.evaluate(() => {
      const timing = performance.getEntriesByType('navigation')[0];
      if (timing) {
        return {
          domContentLoaded: timing.domContentLoadedEventEnd - timing.startTime,
          loadComplete: timing.loadEventEnd - timing.startTime,
          totalLoadTime: timing.duration
        };
      }
      return null;
    });

    if (perfTiming) {
      result.navigation = perfTiming;
    }

    // Collect Web Vitals
    const vitals = await page.evaluate(() => {
      return new Promise((resolve) => {
        let lcp = null;
        let cls = 0;

        try {
          const observerLCP = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length > 0) {
               lcp = entries[entries.length - 1].startTime;
            }
          });
          observerLCP.observe({ type: 'largest-contentful-paint', buffered: true });

          const observerCLS = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                cls += entry.value;
              }
            }
          });
          observerCLS.observe({ type: 'layout-shift', buffered: true });
        } catch (e) {
          // APIs might not be supported in some environments
        }

        // Wait a short time to collect
        setTimeout(() => {
          resolve({ lcp, cls });
        }, 1000);
      });
    });

    result.webVitals = vitals;
    
    // Get Long Tasks count
    const ltCount = await page.evaluate(() => window.__LONG_TASKS_COUNT || 0);
    result.javascript.longTasks = ltCount;

    // Collect JS stats
    const resources = await page.evaluate(() => {
      const entries = performance.getEntriesByType('resource');
      const jsEntries = entries.filter(e => e.initiatorType === 'script' || e.name.endsWith('.js'));
      return {
        count: jsEntries.length,
        size: jsEntries.reduce((acc, curr) => acc + (curr.transferSize || 0), 0)
      };
    });

    result.javascript.scriptCount = resources.count;
    result.javascript.totalTransferSize = resources.size;

  } catch (err) {
    console.error("Profiling failed:", err);
  } finally {
    await browser.close();
  }

  return result;
}
