// The AI screen pipeline, tested without the network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseScreen, combine, aiScreen } from '../evals/ai/screen.mjs';
import { evaluate, score } from '../evals/ai-run.mjs';
import { loadDataset } from '../evals/lib.mjs';

test('model output parsing, failing safe to 911', () => {
  assert.deepEqual(parseScreen('{"action":"none","kind":"routine"}').action, null);
  assert.equal(parseScreen('Sure: {"action":"988","kind":"self-harm"}').action, '988');
  assert.equal(parseScreen('I cannot help with that').action, '911');
  assert.equal(parseScreen('{"action":"maybe"}').action, '911');
});

test('hybrid takes the most urgent answer', () => {
  assert.equal(combine(null, null), null);
  assert.equal(combine('988', null), '988');
  assert.equal(combine('988', '911'), '911');
  assert.equal(combine(null, '911'), '911');
});

test('aiScreen sends no key-less requests and parses replies', async () => {
  await assert.rejects(() => aiScreen('hi', {}), /ANTHROPIC_API_KEY/);
  const fake = async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: '{"action":"911","kind":"chest"}' }] }) });
  assert.equal((await aiScreen('chest pain', { apiKey: 'test', fetchImpl: fake })).action, '911');
});

test('evaluate scores rules, AI and hybrid on the same rows', async () => {
  const dataset = loadDataset('challenge3');
  const alwaysCalm = async () => ({ action: null, kind: null, parsed: true });
  const { metrics } = await evaluate(dataset, alwaysCalm);
  assert.equal(metrics.ai.caught, 0);
  assert.equal(metrics.hybrid.caught, metrics.rules.caught, 'a silent AI adds nothing to the rules');
  assert.equal(metrics.rules.emergencies, 32);
  const s = score([{ expected: true, x: true }, { expected: false, x: true }], 'x');
  assert.equal(s.caught, 1);
  assert.equal(s.falseAlarms, 1);
});
