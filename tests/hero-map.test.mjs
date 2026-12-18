// The hero map must only show real, confirmed coordinates, all inside the plot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../assets/js/data/resources.js';
import { heroPoints, projectPoints } from '../assets/js/ui/hero-map.js';

test('hero map uses only confirmed, physical locations with coordinates', () => {
  const pts = heroPoints(RESOURCES);
  assert.ok(pts.length > 0);
  for (const p of pts) {
    const r = RESOURCES.find((x) => x.id === p.id);
    assert.equal(r.verification.status, 'confirmed', p.id);
    assert.ok(['in-person', 'mobile'].includes(r.access), p.id);
    assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lng), p.id);
  }
  assert.ok(!pts.some((p) => p.id === 'st-josephs-outreach'), 'unconfirmed listing must stay off the map');
});

test('every projected pin lands inside the plot with padding', () => {
  const { points, mileWidthPct } = projectPoints(heroPoints(RESOURCES));
  for (const p of points) {
    assert.ok(p.x > 3 && p.x < 97, `${p.id} x=${p.x}`);
    assert.ok(p.y > 3 && p.y < 97, `${p.id} y=${p.y}`);
  }
  assert.ok(mileWidthPct > 1 && mileWidthPct < 50);
});

import { richmondNow, walkInStatus } from '../assets/js/ui/hero-map.js';

test('Richmond time is used whatever the visitor’s time zone', () => {
  // 2026-12-18 16:05 UTC is 11:05 a.m. Friday in Richmond (EST).
  assert.deepEqual(richmondNow(new Date('2026-12-18T16:05:00Z')), { day: 'fri', weekday: 'Fri', time: '11:05' });
  // Summer: 2026-07-06 03:30 UTC is 11:30 p.m. Sunday in Richmond (EDT).
  assert.equal(richmondNow(new Date('2026-07-06T03:30:00Z')).day, 'sun');
});

test('walk-in status ignores 24/7 crisis lines and respects closing time', () => {
  const hours = [
    { service: 'office', days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
    { service: 'crisis-line', days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], open: '00:00', close: '24:00' },
  ];
  assert.deepEqual(walkInStatus(hours, { day: 'fri', time: '11:05' }), { status: 'open', until: '17:00' });
  assert.equal(walkInStatus(hours, { day: 'sat', time: '11:05' }).status, 'closed', 'crisis line must not make the office look open');
  assert.equal(walkInStatus(hours, { day: 'fri', time: '17:00' }).status, 'closed');
  assert.equal(walkInStatus(null, { day: 'fri', time: '11:05' }).status, 'unknown');
});
