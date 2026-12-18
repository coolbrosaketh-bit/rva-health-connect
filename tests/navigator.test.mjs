// Unit tests for the navigator's safety-critical pieces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../assets/js/data/resources.js';
import { screenEmergency } from '../assets/js/lib/navigator/emergency.js';
import { parseRequest } from '../assets/js/lib/navigator/parse.js';
import { detectLanguage } from '../assets/js/lib/navigator/text.js';
import { navigate } from '../assets/js/lib/navigator/index.js';
import { reasonText, unknownText, MESSAGES } from '../assets/js/lib/navigator/explain.js';

test('emergencies are flagged in English and Spanish', () => {
  assert.deepEqual(screenEmergency('my chest hurts and my left arm is numb').emergency, true);
  assert.deepEqual(screenEmergency('mi esposo no puede respirar').kinds, ['breathing']);
  assert.equal(screenEmergency('I want to kill myself').action, '988');
  assert.equal(screenEmergency('my son swallowed bleach').action, '911');
});

test('a plain negation right before a symptom cancels it, but not across punctuation', () => {
  assert.equal(screenEmergency('no chest pain, just a toothache').emergency, false);
  assert.equal(screenEmergency('No, my chest hurts a lot').emergency, true);
});

test('an emergency stops clinic suggestions entirely', () => {
  const out = navigate('cheap clinic please, also my chest has been hurting since this morning', RESOURCES);
  assert.equal(out.type, 'emergency');
  assert.equal(out.results, undefined);
});

test('a child is never matched to a clinic not verified to see children', () => {
  const out = navigate('my daughter needs a doctor, no insurance', RESOURCES);
  assert.equal(out.type, 'results');
  assert.ok(out.results.length > 0);
  for (const r of out.results) assert.equal(r.resource.serves?.medical?.children, true, r.resource.id);
});

test('unknown clinic names are refused, real ones are found', () => {
  const fake = navigate('What is the address of Riverbend Free Night Clinic?', RESOURCES);
  assert.equal(fake.named.found.length, 0);
  const real = navigate('Does Health Brigade take Medicaid?', RESOURCES);
  assert.equal(real.results[0].resource.id, 'health-brigade');
});

test('needs are read from plain words', () => {
  const n = parseRequest('No tengo seguro, my son needs a dentist after 6, we take the bus in 23224');
  assert.deepEqual(n.categories, ['dental']);
  assert.equal(n.patient, 'child');
  assert.equal(n.insurance, 'uninsured');
  assert.equal(n.after, '18:00');
  assert.equal(n.transport, 'bus');
  assert.equal(n.zip, '23224');
  assert.equal(detectLanguage('No tengo seguro, my son needs a dentist'), 'mixed');
});

test('every reason and unknown code has wording in both languages', () => {
  const codes = ['category', 'serves-children', 'serves-adults', 'accepts-uninsured', 'accepts-medicaid', 'accepts-private', 'open-weekend', 'cost-free', 'cost-sliding', 'cost-reduced', 'walk-in', 'spanish', 'interpreters', 'bus-nearby', 'ride-help'];
  for (const lang of ['en', 'es']) {
    for (const code of codes) assert.ok(reasonText({ code, category: 'medical' }, lang), `${lang}:${code}`);
    for (const code of ['ages-unknown', 'cost-unknown', 'walkin-unknown', 'language-unknown', 'transit-unknown']) assert.ok(unknownText({ code }, lang), `${lang}:${code}`);
  }
  assert.deepEqual(Object.keys(MESSAGES.en).sort(), Object.keys(MESSAGES.es).sort());
});
