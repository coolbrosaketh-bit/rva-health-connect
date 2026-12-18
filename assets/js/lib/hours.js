/**
 * Opening hours: parse the human-written hours strings in resources.js into
 * structured segments, and answer "is this place open at a given time?".
 *
 * Pure functions with no DOM access, so they run in Node for tests.
 *
 * Supported formats (anything else throws, so a new format fails `npm test`
 * instead of being silently misread):
 *   "Mon–Fri 8 a.m.–5 p.m."
 *   "Mon–Thu 8 a.m.–5 p.m., Fri 8 a.m.–12:30 p.m."
 *   "Medical: Mon–Thu 9 a.m.–5 p.m., Fri 9 a.m.–noon"
 *   "Crisis line: 24 hours, every day"
 */

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const DAY_BY_ABBR = { mon: 'mon', tue: 'tue', wed: 'wed', thu: 'thu', fri: 'fri', sat: 'sat', sun: 'sun' };

/** Service labels used before a colon in hours strings, mapped to stable keys. */
export const HOURS_SERVICES = {
  medical: 'medical',
  'mental health': 'mental',
  dental: 'dental',
  office: 'office',
  'crisis line': 'crisis-line',
};

const DASH = /\s*[–-]\s*/;

/** "9 a.m." → "09:00", "12:30 p.m." → "12:30", "noon" → "12:00". */
export function parseTime(text) {
  const t = text.trim().toLowerCase();
  if (t === 'noon') return '12:00';
  if (t === 'midnight') return '24:00';
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(a\.m\.|p\.m\.)$/);
  if (!m) throw new Error(`Unrecognized time: "${text}"`);
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  if (hour < 1 || hour > 12 || minute > 59) throw new Error(`Invalid time: "${text}"`);
  if (m[3] === 'a.m.' && hour === 12) hour = 0;
  if (m[3] === 'p.m.' && hour !== 12) hour += 12;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** "Mon–Thu" → ['mon','tue','wed','thu']; "Fri" → ['fri']. */
export function parseDays(text) {
  const parts = text.trim().toLowerCase().split(DASH);
  const first = DAY_BY_ABBR[parts[0]];
  if (!first) throw new Error(`Unrecognized day: "${text}"`);
  if (parts.length === 1) return [first];
  const last = DAY_BY_ABBR[parts[1]];
  if (!last || parts.length > 2) throw new Error(`Unrecognized day range: "${text}"`);
  const a = DAYS.indexOf(first);
  const b = DAYS.indexOf(last);
  if (b < a) throw new Error(`Day range runs backwards: "${text}"`);
  return DAYS.slice(a, b + 1);
}

/**
 * Parse one hours string into structured segments:
 *   [{ service: 'medical' | null, days: ['mon', …], open: '09:00', close: '17:00' }]
 */
export function parseHoursLine(line) {
  let service = null;
  let rest = line.trim();
  const colon = rest.indexOf(':');
  // A colon before the first digit is a service label ("Medical: …"), not a time.
  if (colon > 0 && !/\d/.test(rest.slice(0, colon))) {
    const label = rest.slice(0, colon).trim().toLowerCase();
    service = HOURS_SERVICES[label];
    if (!service) throw new Error(`Unrecognized hours label: "${label}"`);
    rest = rest.slice(colon + 1).trim();
  }

  if (/^24 hours, every day$/i.test(rest)) {
    return [{ service, days: [...DAYS], open: '00:00', close: '24:00' }];
  }

  return rest.split(/,\s*/).map((chunk) => {
    const m = chunk.match(/^([A-Za-z]{3}(?:\s*[–-]\s*[A-Za-z]{3})?)\s+(.+)$/);
    if (!m) throw new Error(`Unrecognized hours: "${chunk}" in "${line}"`);
    const [openText, closeText, extra] = m[2].split(DASH);
    if (!closeText || extra) throw new Error(`Unrecognized time range: "${m[2]}" in "${line}"`);
    const open = parseTime(openText);
    const close = parseTime(closeText);
    if (close <= open) throw new Error(`Closing time is not after opening time in "${line}"`);
    return { service, days: parseDays(m[1]), open, close };
  });
}

/** Parse every hours string for a location. */
export function parseLocationHours(hours = []) {
  return hours.flatMap(parseHoursLine);
}

/**
 * Is the location open on `day` (e.g. 'mon') at `time` ('HH:MM')?
 * Returns true, false, or null when the location has no structured hours.
 * `service` limits the check to segments for that service (plus unlabeled ones).
 */
export function isOpenAt(location, day, time, service = null) {
  const segments = location.openHours;
  if (!Array.isArray(segments) || segments.length === 0) return null;
  return segments.some(
    (s) =>
      (service == null || s.service == null || s.service === service) &&
      s.days.includes(day) &&
      s.open <= time &&
      time < s.close,
  );
}

/**
 * Does the location have any opening at or after `time` on any day?
 * Used for requests like "somewhere open after 6 p.m.". null = no structured hours.
 */
export function opensLaterThan(location, time, service = null) {
  const segments = location.openHours;
  if (!Array.isArray(segments) || segments.length === 0) return null;
  return segments.some((s) => (service == null || s.service == null || s.service === service) && s.close > time);
}
