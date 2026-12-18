/**
 * Read aloud: turns a listing or a navigator answer into short sentences a
 * speech engine reads clearly. Pure functions, tested in Node.
 *
 * Phone numbers are spelled out digit by digit ("8 0 4, 3 5 8, 6 3 4 3")
 * because engines otherwise say "eight hundred four". Hours are expanded
 * ("Mon–Thu" → "Monday to Thursday"). Every word comes from the listing or the
 * navigator's own fixed wording; nothing is generated.
 */
import { reasonText, unknownText, missingText, categoryLabel, MESSAGES } from './navigator/explain.js';

const DAY_WORDS = {
  en: { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' },
};

const digits = (s) => s.replace(/\D/g, '').split('').join(' ');

/** "(804) 358-6343" → "8 0 4, 3 5 8, 6 3 4 3"; "1-855-242-8282" → "1, 8 5 5, 2 4 2, 8 2 8 2"; "988" → "9 8 8". */
export function spokenPhone(number) {
  const groups = String(number).match(/\d+/g) || [];
  return groups.map(digits).join(', ');
}

const PHONE_RE = /(?:\b1[-. ])?\(?\b\d{3}\)?[-. ]?\d{3}[-. ]\d{4}\b|\b(?:911|988|211)\b/g;

/** Spells out every phone number inside a sentence. */
export function spokenText(text) {
  return String(text ?? '').replace(PHONE_RE, (m) => spokenPhone(m));
}

/** "Mon–Thu 9 a.m.–5 p.m., Fri 9 a.m.–noon" → "Monday to Thursday, 9 a.m. to 5 p.m.; Friday, 9 a.m. to noon". */
export function spokenHours(line) {
  const days = DAY_WORDS.en;
  let out = String(line)
    .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s*[–-]\s*(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g, (_, a, b) => `${days[a]} to ${days[b]}`)
    .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g, (d) => days[d])
    .replace(/(a\.m\.|p\.m\.|\d)\s*[–-]\s*(\d|noon|midnight)/g, '$1 to $2');
  out = out.replace(/(day)\s+(\d)/g, '$1, $2').replace(/,\s+(?=(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))/g, '; ');
  return out;
}

const sentence = (s) => {
  const t = String(s ?? '').trim();
  if (!t) return '';
  return /[.!?:]$/.test(t) ? t : `${t}.`;
};

/** The lines read for one listing in the details drawer. */
export function listingScript(r) {
  const lines = [sentence(r.name)];
  if (r.verification?.status === 'unconfirmed') lines.push(sentence(`Not confirmed. ${r.verification.note || ''}`));
  if (r.alert) lines.push(sentence(r.alert));
  lines.push(sentence(r.summary));
  if (r.costNote) lines.push(sentence(r.costNote));
  if (r.eligibility?.length) lines.push('Who can go.', ...r.eligibility.map(sentence));
  if (r.howToStart?.length) lines.push('How to get started.', ...r.howToStart.map((s, i) => sentence(`Step ${i + 1}. ${s}`)));
  if (r.bring?.length) lines.push(sentence(`What to bring: ${r.bring.join('; ')}`));
  for (const l of r.locations || []) {
    const where = [l.label && l.label !== r.name ? l.label : '', [l.street, l.city].filter(Boolean).join(', ')].filter(Boolean).join(', at ');
    if (where) lines.push(sentence(`Location: ${where}`));
    for (const h of l.hours || []) lines.push(sentence(`Hours: ${spokenHours(h)}`));
    if (l.phone && l.phone !== r.phone) lines.push(sentence(`Phone for this location: ${spokenPhone(l.phone)}`));
  }
  if (r.phone) lines.push(sentence(`Main phone: ${spokenPhone(r.phone)}`));
  for (const p of r.phones || []) lines.push(sentence(`${p.label}: ${spokenPhone(p.number)}`));
  if (r.sms) lines.push(sentence(`Text: ${spokenPhone(r.sms)}`));
  lines.push('Hours and rules can change. Call before you go.');
  return lines.filter(Boolean).map(spokenText);
}

/** The lines read for a navigator answer, in its own language, from its fixed wording. */
export function navigatorScript(result, { max = 6 } = {}) {
  const lang = result.lang === 'es' ? 'es' : 'en';
  const m = MESSAGES[lang];
  const es = lang === 'es';
  const lines = [];
  if (result.type === 'emergency') {
    const selfHarm = result.emergency?.action === '988';
    lines.push(selfHarm ? m.selfHarmTitle : m.emergencyTitle, selfHarm ? m.selfHarmBody : m.emergencyBody);
    return lines.map(sentence).map(spokenText);
  }
  if (result.type === 'need-more') return [spokenText(sentence(m.needMore))];

  const card = (item, missing = null) => {
    const r = item.resource;
    const out = [sentence(r.name)];
    if (item.location?.street) out.push(sentence(`${es ? 'Dirección' : 'Address'}: ${item.location.street}, ${item.location.city || ''}`.replace(/,\s*$/, '')));
    if (r.alert) out.push(sentence(r.alert));
    const reasons = (item.reasons || []).map((x) => reasonText(x, lang)).filter(Boolean);
    if (reasons.length) out.push(sentence(m.whyTitle), ...reasons.map(sentence));
    const unknowns = (item.unknowns || []).map((x) => unknownText(x, lang)).filter(Boolean);
    if (missing) unknowns.unshift(missingText(missing, lang));
    if (unknowns.length) out.push(sentence(m.unknownTitle), ...unknowns.map(sentence));
    const phone = item.location?.phone || r.phone;
    if (phone) out.push(sentence(`${es ? 'Teléfono' : 'Phone'}: ${spokenPhone(phone)}`));
    return out;
  };

  const shown = (result.results || []).slice(0, max);
  if (shown.length) {
    lines.push(sentence(m.found(result.results.length, categoryLabel(result.category, lang))));
    shown.forEach((item) => lines.push(...card(item)));
  } else {
    lines.push(sentence(m.noMatch), sentence(m.noMatch211));
  }
  if (result.nearMisses?.length) {
    lines.push(sentence(m.nearMisses));
    result.nearMisses.forEach((item) => lines.push(...card(item, item.missing)));
  }
  return lines.filter(Boolean).map(spokenText);
}

/** BCP 47 tag for the speech engine. */
export const speechLang = (lang) => (lang === 'es' ? 'es-US' : 'en-US');
