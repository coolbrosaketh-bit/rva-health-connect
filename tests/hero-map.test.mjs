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
