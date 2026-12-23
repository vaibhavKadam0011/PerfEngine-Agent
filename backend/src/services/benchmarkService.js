export function compareMetrics(before, after) {
  if (!before || !after || !before.median || !after.median) {
    return null;
  }

  const comparison = {};

  const calculate = (b, a, lowerIsBetter) => {
    if (typeof b !== 'number' || typeof a !== 'number') return null;
    const delta = a - b;
    const percentageChange = b === 0 ? 0 : (delta / b) * 100;
    
    let direction = 'unchanged';
    if (delta !== 0) {
      const improved = lowerIsBetter ? delta < 0 : delta > 0;
      direction = improved ? 'improved' : 'degraded';
    }

    return { before: b, after: a, delta, percentageChange, direction };
  };

  const bMed = before.median;
  const aMed = after.median;

  comparison.loadTime = calculate(bMed.loadTime, aMed.loadTime, true);
  comparison.fcp = calculate(bMed.fcp, aMed.fcp, true);
  comparison.lcp = calculate(bMed.lcp, aMed.lcp, true);
  comparison.scriptDuration = calculate(bMed.scriptDuration, aMed.scriptDuration, true);
  comparison.taskDuration = calculate(bMed.taskDuration, aMed.taskDuration, true);
  comparison.layoutDuration = calculate(bMed.layoutDuration, aMed.layoutDuration, true);
  comparison.recalcStyleDuration = calculate(bMed.recalcStyleDuration, aMed.recalcStyleDuration, true);
  comparison.domNodes = calculate(bMed.domNodes, aMed.domNodes, true);
  comparison.jsHeapUsed = calculate(bMed.jsHeapUsed, aMed.jsHeapUsed, true);

  // Remove null comparisons
  Object.keys(comparison).forEach(key => {
    if (comparison[key] === null) delete comparison[key];
  });

  return comparison;
}
