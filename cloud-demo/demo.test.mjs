import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmark, validate, findings, optimized, sampleData, groqAnalysis } from './demo.mjs';
test('fixed candidate matches display fields in four fixtures', () => assert.equal(validate(), true));
test('empty fixture', () => assert.deepEqual(optimized([]), {totalUsers:0,totalRevenue:0,totalOrders:0,conversionRate:'0%'}));
test('sample and measured decision', () => {
  assert.equal(sampleData().length, 10000);
  const m = benchmark();
  assert.ok(m.beforeMs > 0 && m.afterMs > 0 && Number.isFinite(m.improvement));
  assert.equal(m.valid, true);
  assert.equal(m.decision, m.improvement >= 5 ? 'KEEP' : 'REVERT');
});
test('scan reports actual sample findings', () => assert.equal(findings().length, 3));
test('missing key is explicit', async () => {
  delete process.env.GROQ_API_KEY;
  assert.equal((await groqAnalysis()).status, 'not_configured');
});
test('Groq provider selects supported default and returns model review', async t => {
  const oldKey = process.env.GROQ_API_KEY, oldModel = process.env.GROQ_MODEL;
  process.env.GROQ_API_KEY = 'test-only-not-a-real-key';
  delete process.env.GROQ_MODEL;
  t.after(() => {
    if (oldKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = oldModel;
  });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(body.model, 'qwen/qwen3.8-27b');
    assert.equal(body.reasoning_effort, 'none');
    return { ok: true, json: async () => ({model: body.model, choices: [{ message: {content: 'Test review'} }]}) };
  });
  assert.deepEqual(await groqAnalysis(), {status:'ready',model:'qwen/qwen3.8-27b',text:'Test review'});
});
