const $ = id => document.getElementById(id);
const api = ['localhost','127.0.0.1'].includes(location.hostname) ? 'http://localhost:3001' : '';
const format = value => value.toFixed(value < 0.1 ? 4 : 3);
const set = (id, value) => { $(id).textContent = value; };
async function health() {
  try {
    const r = await fetch(api+'/api/health', {signal: AbortSignal.timeout(65000)});
    if (!r.ok) throw Error();
    const health = await r.json();
    set('connection', health.groqConfigured ? 'Backend connected · Groq configured' : 'Backend connected · Groq key not configured');
  } catch { set('connection', 'Backend unavailable or waking up'); }
}
function render(d) {
  const m = d.metrics;
  set('baseline', format(m.beforeMs)); set('candidate-time', format(m.afterMs));
  set('improvement', m.improvement.toFixed(1)+'%'); set('decision', m.decision);
  $('decision').classList.toggle('revert', m.decision !== 'KEEP');
  const max = Math.max(m.beforeMs, m.afterMs);
  $('before-bar').style.width = 100 * m.beforeMs/max+'%';
  $('after-bar').style.width = 100 * m.afterMs/max+'%';
  set('before-label', format(m.beforeMs)+' ms'); set('after-label', format(m.afterMs)+' ms');
  set('metric-note', m.scope+' '+m.rows.toLocaleString()+' rows · '+m.runs+' samples · '+m.iterations+' calls per sample.');
  $('findings').replaceChildren(...d.findings.map(f => {const li=document.createElement('li');li.textContent=f;return li;}));
  set('validation', (m.valid?'PASS — ':'FAIL — ')+m.validation);
  set('model', d.ai.status==='ready'? d.ai.model : 'AI review unavailable');
  set('ai', d.ai.text || d.ai.message); set('original',d.source); set('candidate-code',d.candidate);
  set('time','Measured at '+new Date(d.at).toLocaleString()+(d.cached?' · cached result':'')+'. '+d.note);
  $('results').hidden=false;
}
$('run').addEventListener('click', async () => {
  $('run').disabled=true;
  set('status','Running source checks, output validation, benchmark and Groq review. A cold backend may take a minute to wake.');
  try {
    const r=await fetch(api+'/api/demo',{method:'POST',signal:AbortSignal.timeout(115000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    render(await r.json());
    set('status','Analysis complete. Results are measured, not simulated.');
  } catch(e) {set('status','Unable to run analysis. Allow the backend to wake and retry.');}
  finally{$('run').disabled=false;}
});
health();
