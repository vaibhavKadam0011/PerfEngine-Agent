import http from 'node:http';
import { source, candidate, benchmark, findings, groqAnalysis } from './demo.mjs';

let cache, pending, lastGroqRequest = 0;
let cachedAnalysis;
const hour = 60 * 60 * 1000;
async function run() {
  const metrics = benchmark();
  const now = Date.now();
  if (!cachedAnalysis || now - lastGroqRequest >= hour) {
    lastGroqRequest = now;
    cachedAnalysis = await groqAnalysis();
  }
  return { sample: 'React dashboard statistics', at: new Date().toISOString(),
    findings: findings(), source, candidate, metrics, ai: cachedAnalysis,
    note: 'Safe public demo: the optimization is a reviewed, fixed candidate. Groq reviews bundled source only; its output is never executed.' };
}
const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  function send(code, body) { res.writeHead(code); res.end(JSON.stringify(body)); }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.method === 'GET' && ['/healthz', '/api/health'].includes(req.url)) {
    return send(200, {status: 'ok', groqConfigured: Boolean(process.env.GROQ_API_KEY), mode:'fixed-sample'});
  }
  if (req.url !== '/api/demo' || req.method !== 'POST') return send(404, {error:'Not found'});
  if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] || 0) !== 0) {
    res.setHeader('Connection','close'); return send(400, {error:'This demo accepts no user input.'});
  }
  try {
    if (cache && Date.now() - cache.time < 60000) return send(200, {...cache.result, cached:true});
    if (!pending) pending = run().then(result => { cache = {time:Date.now(), result}; return result; }).finally(() => {pending = undefined;});
    return send(200, {...await pending, cached:false});
  } catch { return send(500, {error:'Demo execution failed.'}); }
});
server.requestTimeout = 30000;
server.headersTimeout = 10000;
server.listen(Number(process.env.PORT || 3001), '0.0.0.0', () => console.log('PerfEngine fixed-sample API listening'));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
