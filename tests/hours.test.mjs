import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTime, parseDays, parseHoursLine } from '../assets/js/lib/hours.js';

test('parseTime handles a.m., p.m., noon and minutes', () => {
  assert.equal(parseTime('8 a.m.'), '08:00');
  assert.equal(parseTime('4:30 p.m.'), '16:30');
  assert.equal(parseTime('12:30 p.m.'), '12:30');
  assert.equal(parseTime('12 a.m.'), '00:00');
  assert.equal(parseTime('noon'), '12:00');
  assert.throws(() => parseTime('8am'));
  assert.throws(() => parseTime('13 p.m.'));
});

test('parseDays expands ranges in order', () => {
  assert.deepEqual(parseDays('Mon–Thu'), ['mon', 'tue', 'wed', 'thu']);
  assert.deepEqual(parseDays('Fri'), ['fri']);
  assert.deepEqual(parseDays('Tue-Thu'), ['tue', 'wed', 'thu']);
  assert.throws(() => parseDays('Fri–Mon'));
  assert.throws(() => parseDays('Weekdays'));
});

test('parseHoursLine reads labels, several ranges and 24-hour lines', () => {
  assert.deepEqual(parseHoursLine('Medical: Mon–Thu 9 a.m.–5 p.m., Fri 9 a.m.–noon'), [
    { service: 'medical', days: ['mon', 'tue', 'wed', 'thu'], open: '09:00', close: '17:00' },
    { service: 'medical', days: ['fri'], open: '09:00', close: '12:00' },
  ]);
  assert.deepEqual(parseHoursLine('Crisis line: 24 hours, every day'), [
    { service: 'crisis-line', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], open: '00:00', close: '24:00' },
  ]);
});

test('parseHoursLine refuses formats it does not understand', () => {
  assert.throws(() => parseHoursLine('Weekdays 9 to 5'));
  assert.throws(() => parseHoursLine('Pharmacy: Mon–Fri 9 a.m.–5 p.m.'), /Unrecognized hours label/);
  assert.throws(() => parseHoursLine('Mon–Fri 5 p.m.–9 a.m.'), /not after/);
});
