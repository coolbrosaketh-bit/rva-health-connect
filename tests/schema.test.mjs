// Validates every listing against the JSON Schema and checks the generated
// data/resources.json and the structured fields against their sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { RESOURCES } from '../assets/js/data/resources.js';
import { parseLocationHours, isOpenAt, opensLaterThan } from '../assets/js/lib/hours.js';
import { buildData, OUTPUT } from '../scripts/build-data.mjs';

const schema = JSON.parse(await readFile(new URL('../data/schema/resource.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
const validate = ajv.compile(schema);

for (const r of RESOURCES) {
  test(`${r.id}: matches the JSON Schema`, () => {
    const ok = validate(JSON.parse(JSON.stringify(r)));
    assert.ok(ok, ajv.errorsText(validate.errors, { separator: '\n' }));
  });

  test(`${r.id}: structured hours match the written hours`, () => {
    for (const l of r.locations || []) {
      if (!l.hours) {
        assert.equal(l.openHours, undefined, `${l.label}: openHours without hours`);
        continue;
      }
      assert.ok(l.openHours, `${l.label}: has hours but no openHours`);
      assert.deepEqual(l.openHours, parseLocationHours(l.hours), `${l.label}: openHours disagree with hours`);
    }
  });

  test(`${r.id}: structured fields only describe the listing's own categories`, () => {
    for (const key of Object.keys(r.serves || {})) assert.ok(r.categories.includes(key), `serves.${key} is not a category of this listing`);
    for (const key of Object.keys(r.walkIn || {})) assert.ok(r.categories.includes(key), `walkIn.${key} is not a category of this listing`);
  });

  test(`${r.id}: structured fields record how they were filled in`, () => {
    const s = r.verification.structured;
    assert.ok(s, 'verification.structured is required');
    assert.ok(s.date >= r.verification.checked, 'structured fields cannot predate the listing check');
  });
}

test('generated data/resources.json is up to date', async () => {
  const current = await readFile(OUTPUT, 'utf8').catch(() => '');
  assert.equal(current, buildData(), 'data/resources.json is out of date. Run: npm run build:data');
});

test('generated JSON validates against the schema', async () => {
  const doc = JSON.parse(await readFile(OUTPUT, 'utf8'));
  assert.equal(doc.count, doc.resources.length);
  for (const r of doc.resources) assert.ok(validate(r), `${r.id}: ${ajv.errorsText(validate.errors)}`);
});

test('the schema rejects a misspelled field and a guessed value', () => {
  const sample = JSON.parse(JSON.stringify(RESOURCES[0]));
  assert.equal(validate({ ...sample, walkin: { medical: true } }), false, 'unknown field should fail');
  assert.equal(validate({ ...sample, appointmentRequired: 'yes' }), false, 'non-boolean should fail');
  assert.equal(validate({ ...sample, serves: { surgery: { adults: true } } }), false, 'unknown category should fail');
});

test('hours helpers answer open-at questions from structured hours', () => {
  const brigade = RESOURCES.find((r) => r.id === 'health-brigade').locations[0];
  assert.equal(isOpenAt(brigade, 'mon', '18:30', 'mental'), true);
  assert.equal(isOpenAt(brigade, 'mon', '18:30', 'medical'), false);
  assert.equal(isOpenAt(brigade, 'sat', '10:00'), false);
  const henrico = RESOURCES.find((r) => r.id === 'crossover').locations[1];
  assert.equal(opensLaterThan(henrico, '18:00'), true);
  const richmond = RESOURCES.find((r) => r.id === 'crossover').locations[0];
  assert.equal(opensLaterThan(richmond, '18:00'), false);
  assert.equal(isOpenAt({ label: 'no hours' }, 'mon', '10:00'), null, 'unknown hours stay unknown');
});
