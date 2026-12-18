/**
 * The week at a glance: how many checked, in-person locations are open at each
 * hour of the week, from their listed hours. Pure functions, tested in Node.
 *
 * Rules (the same as the live "open now" status on the hero map):
 *  - Only confirmed, mappable locations count (the hero map's set).
 *  - Crisis-line hours don't count: a 24/7 phone line doesn't open a door.
 *  - Each hour is sampled at half past ("6 p.m." means open at 6:30 p.m.).
 *  - Locations with no listed hours are counted separately, never as open.
 */
import { DAYS } from './hours.js';

export const FIRST_HOUR = 7;   // 7 a.m.
export const LAST_HOUR = 20;   // the 8 p.m. hour (sampled at 8:30 p.m.)
export const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
export const DAY_SHORT = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

const doorSegments = (openHours) => (openHours || []).filter((s) => s.service !== 'crisis-line');
const pad = (n) => String(n).padStart(2, '0');

/** "18:30" for hour 18. */
export const sampleTime = (hour) => `${pad(hour)}:30`;

/** The segment(s) open on `day` at `time`, or [] (end times are exclusive). */
function openSegments(openHours, day, time) {
  return doorSegments(openHours).filter((s) => s.days.includes(day) && s.open <= time && time < s.close);
}

/**
 * @param {Array<{id:string, name:string, label?:string, locIndex:number, openHours:Array|null}>} points
 * @returns {{ days: Array<{ day, cells: Array<{ hour, time, open: Array<{ point, until }> }> }>, max: number, unlisted: Array }}
 */
export function weekGrid(points, { first = FIRST_HOUR, last = LAST_HOUR } = {}) {
  const listed = points.filter((p) => doorSegments(p.openHours).length);
  const unlisted = points.filter((p) => !doorSegments(p.openHours).length);
  let max = 0;
  const days = DAYS.map((day) => {
    const cells = [];
    for (let hour = first; hour <= last; hour += 1) {
      const time = sampleTime(hour);
      const open = [];
      for (const point of listed) {
        const segs = openSegments(point.openHours, day, time);
        if (segs.length) open.push({ point, until: segs.map((s) => s.close).sort().at(-1) });
      }
      max = Math.max(max, open.length);
      cells.push({ hour, time, open });
    }
    return { day, cells };
  });
  return { days, max, unlisted, listedCount: listed.length };
}

/** Headline facts, counted from the listed hours. */
export function weekFacts(points) {
  const listed = points.filter((p) => doorSegments(p.openHours).length);
  const key = (p) => `${p.id}#${p.locIndex}`;
  const evening = new Set();
  const weekend = new Set();
  for (const p of listed) {
    for (const s of doorSegments(p.openHours)) {
      if (s.close > '17:00' && s.days.some((d) => ['mon', 'tue', 'wed', 'thu', 'fri'].includes(d))) evening.add(key(p));
      if (s.days.some((d) => d === 'sat' || d === 'sun')) weekend.add(key(p));
    }
  }
  return {
    total: points.length,
    listed: listed.length,
    unlisted: points.length - listed.length,
    eveningCount: evening.size,
    weekendCount: weekend.size,
  };
}

/** Which cell to select first: the current Richmond hour if it's on the chart, else Tuesday 6 p.m. */
export function defaultCell(now, { first = FIRST_HOUR, last = LAST_HOUR } = {}) {
  const hour = now && now.time ? Number(now.time.slice(0, 2)) : NaN;
  if (now && DAYS.includes(now.day) && hour >= first && hour <= last) return { day: now.day, hour, isNow: true };
  return { day: 'tue', hour: 18, isNow: false };
}

/** "6 p.m." style label for an hour row. */
export function hourLabel(hour) {
  if (hour === 12) return 'Noon';
  const h12 = ((hour + 11) % 12) + 1;
  return `${h12} ${hour < 12 ? 'a.m.' : 'p.m.'}`;
}
