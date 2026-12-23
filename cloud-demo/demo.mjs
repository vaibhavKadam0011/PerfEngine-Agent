import { calculateStatistics } from '../target-app/src/utils/expensiveCalculations.js';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

export const source = readFileSync(new URL('../target-app/src/utils/expensiveCalculations.js', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../target-app/src/components/Dashboard.jsx', import.meta.url), 'utf8');
const statistics = readFileSync(new URL('../target-app/src/components/Statistics.jsx', import.meta.url), 'utf8');

export function optimized(data) {
  let totalRevenue = 0, totalOrders = 0, activeUsers = 0;
  for (const user of data) {
    totalRevenue += user.revenue;
    totalOrders += user.orders;
    if (user.status === 'Active') activeUsers++;
  }
  return {
    totalUsers: data.length,
    totalRevenue,
    totalOrders,
    conversionRate: data.length ? ((activeUsers / data.length) * 100).toFixed(2) + '%' : '0%'
  };
}
export const candidate = optimized.toString();
export function displayedStats(data) {
  const { _dummy, ...visible } = calculateStatistics(data);
  return visible;
}
export function sampleData(size = 10000) {
  return Array.from({length: size}, (_, i) => ({
    revenue: ((i * 17) % 9000) / 100, orders: i % 9, status: i % 3 ? 'Active' : 'Inactive'
  }));
}
export function validate() {
  return [[], sampleData(1), sampleData(100), sampleData(10000)].every(data =>
    JSON.stringify(displayedStats(data)) === JSON.stringify(optimized(data)));
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
export function benchmark() {
  const data = sampleData();
  const valid = validate();
  for (let i = 0; i < 4; i++) { displayedStats(data); optimized(data); }
  const before = [], after = [];
  function measure(fn) {
    const start = performance.now();
    for (let i = 0; i < 10; i++) fn(data);
    return (performance.now() - start) / 10;
  }
  for (let i = 0; i < 7; i++) {
    if (i % 2 === 0) { before.push(measure(displayedStats)); after.push(measure(optimized)); }
    else { after.push(measure(optimized)); before.push(measure(displayedStats)); }
  }
  const a = median(before), b = median(after);
  const improvement = a > 0 ? (a - b) / a * 100 : 0;
  return { beforeMs: a, afterMs: b, improvement, valid, decision: valid && improvement >= 5 ? 'KEEP' : 'REVERT', rows: data.length, runs: 7, iterations: 10,
    scope: 'Node.js microbenchmark of the statistics function; not browser load time, FCP or LCP.',
    validation: 'Four fixtures compare the displayed output fields. The intentionally artificial _dummy field is unused by the sample Statistics component.'
  };
}
export function findings() {
  const results = [];
  if ((source.match(/data\.(reduce|filter)\(/g) || []).length >= 3) results.push('Repeated array traversal in calculateStatistics (two reduce calls and one filter).');
  if (/Math\.random\(\)/.test(source) && !/stats\._dummy/.test(statistics)) results.push('The intentionally artificial random-number loop produces an unused display field.');
  if (/const stats = calculateStatistics\(data\)/.test(dashboard)) results.push('Statistics are recomputed when Dashboard renders; memoization is a future candidate.');
  return results;
}
export async function groqAnalysis() {
  const key = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
  if (!key) return { status: 'not_configured', message: 'Groq API key not configured on the backend.' };
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'},
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ model, temperature: 0.2, max_completion_tokens: 600, ...(model === 'qwen/qwen3.8-27b' ? { reasoning_effort: 'none' } : {}), messages: [
        {role:'system', content:'You are a React performance reviewer. Explain the concrete issues and safe improvements in concise plain text. Distinguish artificial workload from genuine complexity. Do not claim benchmark results or execute code.'},
        {role:'user', content:'Review this fixed sample from PerfEngine-Agent.\n' + source + '\nDashboard render:\n' + dashboard + '\nVisible statistics fields:\n' + statistics}
      ]})
    });
    if (!response.ok) return {status:'unavailable', message:'Groq returned HTTP ' + response.status + '. Check model and account configuration.'};
    const body = await response.json();
    const analysis = body.choices?.[0]?.message?.content;
    if (!analysis?.trim()) return {status:'unavailable', message:'Groq returned no analysis.'};
    return {status:'ready', model:body.model || model, text:analysis.slice(0, 4500)};
  } catch {
    return {status:'unavailable', message:'Groq request failed or timed out.'};
  }
}
