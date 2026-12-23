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
