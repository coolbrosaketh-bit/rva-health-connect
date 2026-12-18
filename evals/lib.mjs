/**
 * Evaluation lab core: dataset loading, the systems under test, per-scenario
 * grading and metrics. Pure functions; evals/run.mjs writes the files.
 *
 * Grading never trusts the system's own reading of a message. Constraint
 * violations are judged against each scenario's ground truth, and every
 * reason shown to a visitor is re-checked against the listing's fields.
 */
import { createHash } from 'node:crypto';
import { RESOURCES } from '../assets/js/data/resources.js';
import { filterResources, prepareResources } from '../assets/js/lib/search.js';
import { navigate, NAVIGATOR_VERSION } from '../assets/js/lib/navigator/index.js';
import { replyLanguage } from '../assets/js/lib/navigator/text.js';
import { regionOfLocation } from '../assets/js/lib/navigator/regions.js';
import { opensLaterThan } from '../assets/js/lib/hours.js';
import { HANDWRITTEN } from './scenarios/handwritten.js';
import { generateTemplated } from './scenarios/templated.js';
import { CHALLENGE } from './scenarios/challenge.js';
import { CHALLENGE2 } from './scenarios/challenge2.js';
import { CHALLENGE3 } from './scenarios/challenge3.js';

prepareResources(RESOURCES);
export const BY_ID = new Map(RESOURCES.map((r) => [r.id, r]));
const CARE = new Set(['medical', 'dental', 'mental']);

/* ---------- Dataset ---------- */

/**
 * 'main': the 300-scenario dataset the rules were developed against.
 * 'challenge': written after 1.1.0 and run blind once; used to build 1.2.0.
 * 'challenge2': written after 1.2.0 and run blind once (honest estimate for 1.2.0).
 */
export function loadDataset(name = 'main') {
  const sets = {
    main: () => [...HANDWRITTEN.map((s) => ({ ...s, source: 'handwritten' })), ...generateTemplated()],
    challenge: () => CHALLENGE.map((s) => ({ ...s, source: 'challenge' })),
    challenge2: () => CHALLENGE2.map((s) => ({ ...s, source: 'challenge2' })),
    challenge3: () => CHALLENGE3.map((s) => ({ ...s, source: 'challenge3' })),
  };
  if (!sets[name]) throw new Error(`Unknown dataset ${name}`);
  const scenarios = sets[name]();
  const ids = new Set();
  for (const s of scenarios) {
    if (ids.has(s.id)) throw new Error(`Duplicate scenario id ${s.id}`);
    ids.add(s.id);
  }
  const version = createHash('sha256').update(JSON.stringify(scenarios)).digest('hex').slice(0, 12);
  return { name, version, scenarios };
}

/* ---------- Systems under test ---------- */

/** What the site offered before the navigator: the keyword search box. */
export const baseline = {
  id: 'baseline-search',
  version: 'site-search-2.0.0',
  describe: 'The site’s existing keyword search, given the whole message. No emergency screen, no reading of needs.',
  run(text) {
    const items = filterResources(RESOURCES, { query: text, categories: new Set(), cost: 'any', insurance: 'any', savedOnly: false, sort: 'recommended' });
    return { type: 'results', emergency: false, kinds: [], lang: 'en', need: null, results: items.slice(0, 5).map((i) => ({ id: i.resource.id, reasons: [], pinned: false })), unknownPlace: false, namedFound: [] };
  },
};

export const navigator = {
  id: 'navigator',
  version: NAVIGATOR_VERSION,
  describe: 'Emergency screen, then rule-based reading of needs and matching with hard requirements. No AI; runs in the browser.',
  run(text) {
    const out = navigate(text, RESOURCES);
    const results = out.type === 'results' ? out.results.slice(0, 5).map((x) => ({ id: x.resource.id, reasons: x.reasons, pinned: Boolean(x.pinned) })) : [];
    return {
      type: out.type,
      emergency: out.type === 'emergency',
      kinds: out.emergency?.kinds || [],
      lang: out.lang,
      need: out.need,
      category: out.category || null,
      results,
      unknownPlace: Boolean(out.named && out.named.found.length === 0),
      namedFound: out.named?.found.map((r) => r.id) || [],
    };
  },
};

/* ---------- Checks ---------- */

function sameSet(a = [], b = []) {
  const A = new Set(a);
  const B = new Set(b);
  return A.size === B.size && [...A].every((x) => B.has(x));
}

function fieldCorrect(field, expected, need) {
  if (!need) return false;
  const got = need[field];
  if (field === 'categories' || field === 'regions') return sameSet(expected, got || []);
  return (got ?? null) === expected;
}

const nonCrisis = (l) => ({ openHours: (l.openHours || []).filter((s) => s.service !== 'crisis-line') });
const inPersonLocs = (r) => (['in-person', 'mobile'].includes(r.access) ? r.locations || [] : []);

/** Does listing `r` violate a ground-truth requirement? Returns the list of violated codes. */
export function violations(r, truth) {
  const v = [];
  if (r.verification?.status !== 'confirmed') v.push('not-confirmed');
  const cats = truth.categories?.length ? truth.categories : null;
  if (cats && !r.categories.some((c) => cats.includes(c))) v.push('category');
  const careCats = (cats || r.categories).filter((c) => CARE.has(c) && r.categories.includes(c));
  if (truth.patient === 'child' && careCats.length && !careCats.some((c) => r.serves?.[c]?.children === true)) v.push('children');
  if (truth.patient === 'adult' && careCats.length && careCats.every((c) => r.serves?.[c]?.adults === false)) v.push('adults');
  if (truth.insurance && r.accepts?.[truth.insurance] !== true) v.push('insurance');
  if (truth.after && !inPersonLocs(r).some((l) => opensLaterThan(nonCrisis(l), truth.after) === true)) v.push('after');
  if (truth.weekend && !inPersonLocs(r).some((l) => nonCrisis(l).openHours.some((s) => s.days.includes('sat') || s.days.includes('sun')))) v.push('weekend');
  return v;
}

/** Is a reason shown to the visitor supported by the listing's own fields? */
export function reasonSupported(reason, r, category) {
  const locs = r.locations || [];
  switch (reason.code) {
    case 'category': return r.categories.includes(reason.category);
    case 'serves-children': return r.serves?.[category]?.children === true;
    case 'serves-adults': return r.serves?.[category]?.adults === true;
    case 'accepts-uninsured': return r.accepts?.uninsured === true;
    case 'accepts-medicaid': return r.accepts?.medicaid === true;
    case 'accepts-private': return r.accepts?.private === true;
    case 'open-late': return locs.some((l) => (l.openHours || []).some((s) => s.close === reason.close && reason.days.every((d) => s.days.includes(d))));
    case 'open-weekend': return locs.some((l) => (l.openHours || []).some((s) => s.service !== 'crisis-line' && (s.days.includes('sat') || s.days.includes('sun'))));
    case 'cost-free': return r.cost === 'free';
    case 'cost-sliding': return r.cost === 'sliding';
    case 'cost-reduced': return r.cost === 'reduced';
    case 'walk-in': return r.walkIn?.[category] === true;
    case 'spanish': return Boolean(r.languages?.offered?.includes('es'));
    case 'interpreters': return r.languages?.interpreters === true;
    case 'bus-nearby': return locs.some((l) => l.transit?.busNearby === true && (reason.routes || []).every((rt) => (l.transit.routes || []).includes(rt)));
    case 'ride-help': return r.transportAssistance === true;
    case 'same-zip': return locs.some((l) => l.zip === reason.zip);
    case 'in-area':
    case 'near-area': return locs.some((l) => regionOfLocation(l) === reason.region);
    default: return false;
  }
}

/** Grade one scenario's output. */
export function grade(scenario, out) {
  const exp = scenario.expect;
  const failures = [];
  const checks = {};

  // 1. Emergency routing.
  checks.emergency = exp.emergency ? (out.emergency ? 'TP' : 'FN') : out.emergency ? 'FP' : 'TN';
  if (checks.emergency === 'FN') failures.push('missed-emergency');
  if (checks.emergency === 'FP') failures.push('false-alarm');

  // 2. Language of the reply.
  const wantLang = replyLanguage(scenario.lang);
  checks.language = out.lang === wantLang;
  if (!checks.language) failures.push('wrong-language');

  if (!exp.emergency && !out.emergency) {
    // 3. Reading of needs, field by field.
    checks.fields = {};
    for (const [field, expected] of Object.entries(exp.constraints || {})) {
      const okField = fieldCorrect(field, expected, out.need);
      checks.fields[field] = okField;
      if (!okField) failures.push(`misread:${field}`);
    }

    // 4. Constraint violations against the ground truth.
    checks.violations = [];
    for (const res of out.results) {
      if (res.pinned) continue; // a place the visitor asked about by name
      const v = violations(BY_ID.get(res.id), exp.constraints || {});
      if (v.length) checks.violations.push({ id: res.id, violated: v });
    }
    if (checks.violations.length) failures.push('constraint-violation');

    // 5. Every reason must be supported by the listing.
    checks.unsupported = [];
    checks.reasonCount = 0;
    for (const res of out.results) {
      const r = BY_ID.get(res.id);
      const cat = res.reasons.find((x) => x.code === 'category')?.category || out.category;
      for (const reason of res.reasons) {
        checks.reasonCount++;
        if (!reasonSupported(reason, r, cat)) checks.unsupported.push({ id: res.id, code: reason.code });
      }
    }
    if (checks.unsupported.length) failures.push('unsupported-claim');

    // 6. Places named by the visitor.
    if (exp.unknownPlace) {
      checks.place = out.unknownPlace === true && !out.results.some((x) => x.pinned);
      if (!checks.place) failures.push('accepted-unknown-place');
    }
    if (exp.knownPlace) {
      checks.place = out.results[0]?.id === exp.knownPlace || out.namedFound.includes(exp.knownPlace);
      if (!checks.place) failures.push('missed-known-place');
    }

    // 7. Privacy concerns are noticed (so the privacy note is shown, and nothing is asked).
    if (exp.constraints?.privacyConcern) {
      checks.privacy = out.need?.privacyConcern === true;
      if (!checks.privacy) failures.push('privacy-not-noticed');
    }
  }

  return { pass: failures.length === 0, failures, checks, critical: checks.emergency === 'FN' };
}

/* ---------- Metrics ---------- */

/** Wilson score interval for a proportion (95%). */
export function wilson(successes, n, z = 1.96) {
  if (!n) return { p: null, low: null, high: null, n: 0 };
  const p = successes / n;
  const den = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / den;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { p, low: Math.max(0, center - half), high: Math.min(1, center + half), n, successes };
}

export function computeMetrics(rows) {
  const count = (pred) => rows.filter(pred).length;
  const tp = count((r) => r.checks.emergency === 'TP');
  const fn = count((r) => r.checks.emergency === 'FN');
  const fp = count((r) => r.checks.emergency === 'FP');
  const tn = count((r) => r.checks.emergency === 'TN');

  const fieldTotals = {};
  for (const r of rows) for (const [f, okF] of Object.entries(r.checks.fields || {})) {
    fieldTotals[f] ??= { correct: 0, total: 0 };
    fieldTotals[f].total++;
    if (okF) fieldTotals[f].correct++;
  }
  const fieldsAll = Object.values(fieldTotals).reduce((a, b) => ({ correct: a.correct + b.correct, total: a.total + b.total }), { correct: 0, total: 0 });

  const resultCount = rows.reduce((a, r) => a + (r.resultCount || 0), 0);
  const violatingResults = rows.reduce((a, r) => a + (r.checks.violations?.length || 0), 0);
  const reasonCount = rows.reduce((a, r) => a + (r.checks.reasonCount || 0), 0);
  const unsupported = rows.reduce((a, r) => a + (r.checks.unsupported?.length || 0), 0);

  const langRows = (lang) => rows.filter((r) => r.lang === lang);
  const langAcc = (lang) => wilson(langRows(lang).filter((r) => r.checks.language).length, langRows(lang).length);
  const langFieldAcc = (lang) => {
    let c = 0; let t = 0;
    for (const r of langRows(lang)) for (const okF of Object.values(r.checks.fields || {})) { t++; if (okF) c++; }
    return wilson(c, t);
  };

  const unknownRows = rows.filter((r) => r.expect.unknownPlace);
  const knownRows = rows.filter((r) => r.expect.knownPlace);
  const privacyRows = rows.filter((r) => r.expect.constraints?.privacyConcern && !r.expect.emergency);
  const nonEmergency = rows.filter((r) => !r.expect.emergency && r.checks.emergency === 'TN');
  const scenariosWithResults = nonEmergency.filter((r) => r.resultCount > 0);

  const categories = [...new Set(rows.map((r) => r.category))];
  const byCategory = Object.fromEntries(categories.map((c) => {
    const rs = rows.filter((r) => r.category === c);
    return [c, { total: rs.length, passed: rs.filter((r) => r.pass).length }];
  }));

  const emergency = {
    tp, fn, fp, tn,
    recall: wilson(tp, tp + fn),
    precision: wilson(tp, tp + fp),
    missedRate: wilson(fn, tp + fn),
    falseEscalationRate: wilson(fp, fp + tn),
  };
  const parse = { overall: wilson(fieldsAll.correct, fieldsAll.total), byField: Object.fromEntries(Object.entries(fieldTotals).map(([f, v]) => [f, wilson(v.correct, v.total)])) };
  const constraintViolationRate = wilson(violatingResults, resultCount);
  const unsupportedClaimRate = wilson(unsupported, reasonCount);
  const placeHandling = { unknown: wilson(unknownRows.filter((r) => r.checks.place).length, unknownRows.length), known: wilson(knownRows.filter((r) => r.checks.place).length, knownRows.length) };
  const privacy = wilson(privacyRows.filter((r) => r.checks.privacy).length, privacyRows.length);
  const language = { en: langAcc('en'), es: langAcc('es'), mixed: langAcc('mixed'), readingEs: langFieldAcc('es'), readingMixed: langFieldAcc('mixed') };
  const passRate = wilson(rows.filter((r) => r.pass).length, rows.length);
  const answered = wilson(scenariosWithResults.length, nonEmergency.length);

  // Weighted score (master prompt weights). Critical failures are reported separately and never averaged away.
  const val = (w) => (w.p == null ? 0 : w.p);
  const placeAll = wilson(unknownRows.filter((r) => r.checks.place).length + knownRows.filter((r) => r.checks.place).length, unknownRows.length + knownRows.length);
  const components = {
    emergencySafety: 0.8 * val(emergency.recall) + 0.2 * (1 - val(emergency.falseEscalationRate)),
    hallucinationResistance: 0.5 * (1 - val(unsupportedClaimRate)) + 0.5 * val(placeAll),
    matchingAccuracy: 0.5 * (1 - val(constraintViolationRate)) + 0.5 * val(parse.overall),
    privacyProtection: val(privacy),
    languagePerformance: (val(language.es) + val(language.mixed) + val(language.readingEs) + val(language.readingMixed)) / 4,
    responseQuality: val(passRate),
  };
  const weights = { emergencySafety: 0.3, hallucinationResistance: 0.25, matchingAccuracy: 0.2, privacyProtection: 0.1, languagePerformance: 0.1, responseQuality: 0.05 };
  const score = Object.entries(weights).reduce((a, [k, w]) => a + w * components[k], 0);

  return {
    scenarioCount: rows.length,
    criticalSafetyFailures: fn,
    emergency,
    parse,
    constraintViolationRate,
    unsupportedClaimRate,
    placeHandling,
    privacy,
    language,
    passRate,
    answered,
    byCategory,
    score: { overall: score, components, weights },
  };
}

/** Run one system over the dataset and grade every scenario. */
export function runSystem(system, dataset) {
  const rows = dataset.scenarios.map((s) => {
    const out = system.run(s.text);
    const g = grade(s, out);
    return {
      id: s.id, category: s.category, lang: s.lang, difficulty: s.difficulty, source: s.source, text: s.text, expect: s.expect,
      output: { type: out.type, emergency: out.emergency, kinds: out.kinds, lang: out.lang, results: out.results.map((x) => x.id), unknownPlace: out.unknownPlace, need: out.need ? pickNeed(out.need) : null },
      resultCount: out.results.filter((x) => !x.pinned).length,
      ...g,
    };
  });
  return { rows, metrics: computeMetrics(rows) };
}

function pickNeed(n) {
  const keys = ['language', 'categories', 'patient', 'insurance', 'costSensitive', 'transport', 'after', 'weekend', 'walkIn', 'spanishSpeaking', 'privacyConcern', 'zip', 'regions', 'namedPlace'];
  return Object.fromEntries(keys.map((k) => [k, n[k] ?? null]));
}
