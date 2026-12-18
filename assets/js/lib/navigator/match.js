/**
 * Matching engine: turns structured needs into ranked, explained results.
 *
 * Two kinds of requirements:
 *  - Hard requirements filter. A listing must be VERIFIED to meet them
 *    (field === true). Unknown (null) does not pass, so the navigator never
 *    sends a child to a clinic that hasn't been confirmed to see children.
 *    A high score can never bring back a listing that failed one.
 *  - Soft preferences only change the order, and each one shows up as a
 *    reason ("Spanish spoken") or an honest unknown ("Languages not verified").
 *
 * No AI is involved. Every reason is computed from a field of the listing, so
 * every claim on screen can be traced to a source.
 */
import { regionOfLocation, NEIGHBORS } from './regions.js';
import { opensLaterThan, DAYS } from '../hours.js';

/** Categories where people go somewhere in person for care. */
const CARE = new Set(['medical', 'dental', 'mental']);
/** Access types that count as a place you can go. */
const IN_PERSON = new Set(['in-person', 'mobile']);

/** Which openHours services count for a category. */
function serviceFor(category) {
  return category === 'mental' ? 'mental' : category === 'medical' ? 'medical' : category === 'dental' ? 'dental' : null;
}

function locationsOf(r) {
  return (r.locations || []).filter(() => IN_PERSON.has(r.access));
}

function segmentsFor(location, category) {
  const service = serviceFor(category);
  return (location.openHours || []).filter((s) => s.service == null || s.service === service);
}

function openWeekend(location, category) {
  const segs = segmentsFor(location, category);
  if (!location.openHours?.length) return null;
  return segs.some((s) => s.days.includes('sat') || s.days.includes('sun'));
}

/** Latest closing time across a location's segments for a category: { day, close }. */
export function latestClose(location, category) {
  let best = null;
  for (const s of segmentsFor(location, category)) {
    if (s.service === 'crisis-line' || s.service === 'office' && category !== 'mental') continue;
    if (!best || s.close > best.close) best = { day: s.days[0], days: s.days, close: s.close };
  }
  return best;
}

/**
 * Hard requirements for one listing. Returns the list of failed requirement
 * codes (empty = passes). `need` is the parsed request.
 */
export function hardFailures(r, need, category) {
  const fails = [];
  if (r.verification?.status !== 'confirmed') fails.push('not-confirmed');
  if (!r.categories.includes(category)) fails.push('category');
  if (CARE.has(category)) {
    const serves = r.serves?.[category];
    if (need.patient === 'child' && serves?.children !== true) fails.push('children');
    if (need.patient !== 'child' && serves?.adults === false) fails.push('adults');
  }
  if (need.insurance && r.accepts?.[need.insurance] !== true) fails.push('insurance');
  const locs = locationsOf(r);
  if (need.after) {
    const ok = locs.some((l) => opensLaterThan({ openHours: segmentsFor(l, category).filter((s) => s.service !== 'crisis-line') }, need.after) === true);
    if (!ok) fails.push('after');
  }
  if (need.weekend) {
    const ok = locs.some((l) => openWeekend({ openHours: (l.openHours || []).filter((s) => s.service !== 'crisis-line') }, category) === true);
    if (!ok) fails.push('weekend');
  }
  return fails;
}

/** Pick the location to show: in the visitor's area if possible. */
function bestLocation(r, need) {
  const locs = locationsOf(r);
  if (!locs.length) return null;
  if (need.zip) {
    const same = locs.find((l) => l.zip === need.zip);
    if (same) return same;
  }
  if (need.regions?.length) {
    const inArea = locs.find((l) => need.regions.includes(regionOfLocation(l)));
    if (inArea) return inArea;
    const near = locs.find((l) => need.regions.some((rg) => (NEIGHBORS[rg] || []).includes(regionOfLocation(l))));
    if (near) return near;
  }
  if (need.after) {
    const late = locs.find((l) => opensLaterThan(l, need.after) === true);
    if (late) return late;
  }
  return locs[0];
}

/** Score soft preferences and collect reasons and unknowns. */
function explainMatch(r, need, category) {
  const reasons = [{ code: 'category', category }];
  const unknowns = [];
  let score = 0;
  const loc = bestLocation(r, need);

  if (CARE.has(category)) {
    const serves = r.serves?.[category];
    if (need.patient === 'child') reasons.push({ code: 'serves-children' });
    else if (serves?.adults === true) reasons.push({ code: 'serves-adults' });
    else unknowns.push({ code: 'ages-unknown' });
  }

  if (need.insurance) reasons.push({ code: `accepts-${need.insurance}` });

  if (need.after && loc) {
    const lc = latestClose(loc, category);
    if (lc && lc.close > need.after) reasons.push({ code: 'open-late', days: lc.days, close: lc.close });
  }
  if (need.weekend) reasons.push({ code: 'open-weekend' });

  if (need.costSensitive || need.insurance === 'uninsured') {
    if (r.cost === 'free') { score += 3; reasons.push({ code: 'cost-free' }); }
    else if (r.cost === 'sliding') { score += 2; reasons.push({ code: 'cost-sliding' }); }
    else if (r.cost === 'reduced') { score += 2; reasons.push({ code: 'cost-reduced' }); }
    else unknowns.push({ code: 'cost-unknown' });
  }

  if (need.walkIn) {
    if (r.walkIn?.[category] === true) { score += 3; reasons.push({ code: 'walk-in' }); }
    else unknowns.push({ code: 'walkin-unknown' });
  }

  if (need.spanishSpeaking) {
    if (r.languages?.offered?.includes('es')) { score += 3; reasons.push({ code: 'spanish' }); }
    else if (r.languages?.interpreters === true) { score += 2; reasons.push({ code: 'interpreters' }); }
    else unknowns.push({ code: 'language-unknown' });
  }

  if (need.transport && loc) {
    if (loc.transit?.busNearby === true) {
      score += 2;
      reasons.push({ code: 'bus-nearby', routes: loc.transit.routes || [] });
    } else if (need.transport === 'bus') unknowns.push({ code: 'transit-unknown' });
    if (need.transport === 'no-car' || need.transport === 'bus') {
      if (r.transportAssistance === true) { score += need.transport === 'no-car' ? 3 : 1; reasons.push({ code: 'ride-help' }); }
    }
  }

  if (loc) {
    const region = regionOfLocation(loc);
    if (need.zip && loc.zip === need.zip) { score += 5; reasons.push({ code: 'same-zip', zip: loc.zip }); }
    else if (need.regions?.includes(region)) { score += 4; reasons.push({ code: 'in-area', region }); }
    else if (need.regions?.some((rg) => (NEIGHBORS[rg] || []).includes(region))) { score += 2; reasons.push({ code: 'near-area', region }); }
  }

  // Small, explainable tie-breakers.
  if (r.alert) score -= 1;
  return { score, reasons, unknowns, location: loc };
}

const HARD_LABEL_ORDER = ['children', 'adults', 'insurance', 'after', 'weekend'];

/**
 * Match a parsed request against the directory.
 * Returns { category, assumedCategory, results, nearMisses, otherOptions, eliminated }.
 */
export function matchRequest(need, resources) {
  const assumedCategory = need.categories.length === 0;
  const category = assumedCategory ? 'medical' : need.categories[0];
  const care = CARE.has(category);

  const results = [];
  const nearMisses = [];
  const otherOptions = [];
  const eliminated = Object.fromEntries(HARD_LABEL_ORDER.map((k) => [k, 0]));

  for (const r of resources) {
    if (!r.categories.includes(category)) continue;
    if (r.verification?.status !== 'confirmed') continue;
    const inPerson = IN_PERSON.has(r.access) && (r.locations || []).length > 0;

    // Phone lines, websites and referral-only programs are "other options" for care needs.
    if (care && !inPerson) {
      const fails = hardFailures(r, { ...need, after: null, weekend: null }, category);
      if (!fails.length && r.access !== 'referral') otherOptions.push({ resource: r, ...explainMatch(r, need, category) });
      continue;
    }

    const fails = hardFailures(r, need, category);
    if (!fails.length) results.push({ resource: r, ...explainMatch(r, need, category) });
    else {
      for (const f of fails) if (f in eliminated) eliminated[f]++;
      // A place that fails only one requirement is worth showing as "close, but…",
      // except one that only sees the other age group, which would never help.
      if (fails.length === 1 && HARD_LABEL_ORDER.includes(fails[0]) && fails[0] !== 'adults') {
        nearMisses.push({ resource: r, missing: fails[0], ...explainMatch(r, { ...need, [fails[0] === 'children' ? 'patient' : fails[0]]: null }, category) });
      }
    }
  }

  const byScore = (a, b) => b.score - a.score || (a.resource.alert ? 1 : 0) - (b.resource.alert ? 1 : 0) || a.resource.name.localeCompare(b.resource.name);
  results.sort(byScore);
  nearMisses.sort(byScore);
  otherOptions.sort(byScore);
  return { category, assumedCategory, results, nearMisses: results.length ? [] : nearMisses.slice(0, 3), otherOptions, eliminated };
}

/** Find listings whose name, alias or organization matches a place name. */
export function findNamedPlace(name, resources) {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const target = norm(name);
  if (!target) return [];
  return resources.filter((r) => {
    const names = [r.name, r.org, ...(r.aka || []), ...(r.locations || []).map((l) => l.label)].map(norm).filter(Boolean);
    return names.some((n) => n === target || (n.length > 6 && target.includes(n)) || (target.length > 6 && n.includes(target)));
  });
}

/**
 * Listings whose own name (or a proper-noun alias) appears in the message.
 * Lowercase aliases such as "health insurance" are descriptions, not names, so
 * they never count.
 */
export function findMentionedListings(text, resources) {
  const norm = (x) => ` ${String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const hay = norm(text);
  const GENERIC = / (medical|dental|health|healthcare|center|centre|clinic|clinics|services|and|the|of|ministry|network) /g;
  const core = (n) => ` ${n.replace(GENERIC, ' ').replace(GENERIC, ' ').replace(/\s+/g, ' ').trim()} `;
  return resources.filter((r) => {
    const names = [r.name, ...(r.aka || []).filter((a) => /[A-Z]/.test(a))].map(norm).filter((n) => n.trim().length >= 4);
    // The full name, or its distinctive core ("vernon j harris" from "Vernon J. Harris Medical & Dental Center").
    return names.some((n) => hay.includes(n) || (core(n).trim().length >= 8 && core(n).trim().includes(' ') && hay.includes(core(n))));
  });
}

export { DAYS };
