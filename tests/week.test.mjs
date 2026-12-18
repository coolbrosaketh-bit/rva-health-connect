// The week chart must count only listed door hours, from the real data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../assets/js/data/resources.js';
import { heroPoints } from '../assets/js/ui/hero-map.js';
import { weekGrid, weekFacts, defaultCell, hourLabel, sampleTime, FIRST_HOUR, LAST_HOUR } from '../assets/js/lib/week.js';
import { heatLevel, ledeText } from '../assets/js/ui/week-chart.js';

const seg = (days, open, close, service = null) => ({ service, days, open, close });
const pt = (id, openHours) => ({ id, name: id, locIndex: 0, openHours });

test('a cell counts places open at half past the hour; closing time is exclusive', () => {
  const g = weekGrid([pt('a', [seg(['mon'], '09:00', '17:00')]), pt('b', [seg(['mon'], '09:00', '17:30')])]);
  const mon = g.days.find((d) => d.day === 'mon').cells;
  const at = (h) => mon.find((c) => c.hour === h).open.map((o) => o.point.id);
  assert.deepEqual(at(8), []);
  assert.deepEqual(at(9), ['a', 'b']);
  assert.deepEqual(at(16), ['a', 'b']);
  assert.deepEqual(at(17), [], '17:30 is not before a 17:30 close');
  assert.equal(sampleTime(17), '17:30');
});

test('crisis-line hours never make a door count as open', () => {
  const g = weekGrid([pt('line', [seg(['sat', 'sun'], '00:00', '24:00', 'crisis-line')])]);
  for (const d of g.days) for (const c of d.cells) assert.equal(c.open.length, 0);
  assert.equal(g.unlisted.length, 1, 'only a crisis line = no listed door hours');
});

test('reports the latest closing time when two services overlap', () => {
  const g = weekGrid([pt('hb', [seg(['tue'], '09:00', '17:00', 'medical'), seg(['tue'], '09:00', '20:00', 'mental')])]);
  const cell = g.days.find((d) => d.day === 'tue').cells.find((c) => c.hour === 10);
  assert.equal(cell.open[0].until, '20:00');
});

test('facts from the real directory match a direct count', () => {
  const points = heroPoints(RESOURCES);
  const f = weekFacts(points);
  assert.equal(f.total, points.length);
  assert.equal(f.listed + f.unlisted, f.total);
  const door = (p) => (p.openHours || []).filter((s) => s.service !== 'crisis-line');
  const evening = points.filter((p) => door(p).some((s) => s.close > '17:00' && s.days.some((d) => !['sat', 'sun'].includes(d))));
  assert.equal(f.eveningCount, evening.length);
  const weekend = points.filter((p) => door(p).some((s) => s.days.includes('sat') || s.days.includes('sun')));
  assert.equal(f.weekendCount, weekend.length);
});

test('every listed opening hour in the data falls inside the chart’s range', () => {
  for (const p of heroPoints(RESOURCES)) {
    for (const s of (p.openHours || []).filter((x) => x.service !== 'crisis-line')) {
      assert.ok(Number(s.open.slice(0, 2)) >= FIRST_HOUR, `${p.id} opens before the chart starts`);
      assert.ok(s.close <= `${String(LAST_HOUR + 1).padStart(2, '0')}:00`, `${p.id} closes after the chart ends`);
    }
  }
});

test('the real grid never counts more places than have listed hours', () => {
  const g = weekGrid(heroPoints(RESOURCES));
  assert.equal(g.days.length, 7);
  assert.equal(g.days[0].cells.length, LAST_HOUR - FIRST_HOUR + 1);
  assert.ok(g.max > 0 && g.max <= g.listedCount);
});

test('the lede is worded from the counts, including zero weekend hours', () => {
  assert.equal(ledeText({ listed: 13, eveningCount: 4, weekendCount: 0 }),
    'Of the 13 checked locations that list their hours, 4 stay open past 5 p.m. on a weekday, and none lists weekend hours.');
  assert.match(ledeText({ listed: 5, eveningCount: 1, weekendCount: 1 }), /1 stays open.*1 opens on a weekend/);
});

test('heat levels: 0 only for nothing open, 4 at the busiest hour', () => {
  assert.equal(heatLevel(0, 9), 0);
  assert.equal(heatLevel(1, 9), 1);
  assert.equal(heatLevel(9, 9), 4);
  assert.equal(heatLevel(3, 0), 0);
});

test('starts on the current Richmond hour when it is on the chart, otherwise Tuesday 6 p.m.', () => {
  assert.deepEqual(defaultCell({ day: 'wed', time: '14:05' }), { day: 'wed', hour: 14, isNow: true });
  assert.deepEqual(defaultCell({ day: 'wed', time: '23:10' }), { day: 'tue', hour: 18, isNow: false });
  assert.deepEqual(defaultCell(null), { day: 'tue', hour: 18, isNow: false });
  assert.equal(hourLabel(7), '7 a.m.');
  assert.equal(hourLabel(12), 'Noon');
  assert.equal(hourLabel(20), '8 p.m.');
});
