/**
 * Printable flyers: which listings go on a flyer and what each one says.
 * Pure functions, tested in Node.
 *
 * Paper can't be corrected after it's posted, so a flyer carries only
 * confirmed listings, only fields copied word for word from the listing, the
 * date range they were checked, and a QR code back to the live list.
 */
import { CATEGORIES, CATEGORY_BY_ID, COST } from '../data/taxonomy.js';

export const FLYER_TITLES = {
  medical: { en: 'Free and low-cost doctor visits in Richmond', es: 'Consultas médicas gratis o de bajo costo en Richmond' },
  mental: { en: 'Free and low-cost mental health care in Richmond', es: 'Salud mental gratis o de bajo costo en Richmond' },
  dental: { en: 'Free and low-cost dental care in Richmond', es: 'Atención dental gratis o de bajo costo en Richmond' },
  rx: { en: 'Help paying for prescriptions in Richmond', es: 'Ayuda para pagar medicinas en Richmond' },
  food: { en: 'Free food help in Richmond', es: 'Ayuda gratis con comida en Richmond' },
  coverage: { en: 'Health coverage you may qualify for', es: 'Cobertura médica para la que podría calificar' },
  all: { en: 'Free and low-cost health care in Richmond', es: 'Atención médica gratis o de bajo costo en Richmond' },
};

export const FLYER_KINDS = [...CATEGORIES.map((c) => ({ id: c.id, label: c.label })), { id: 'all', label: 'Everything (all kinds of help)' }];

const ACCESS_ORDER = { 'in-person': 0, mobile: 1, phone: 2, online: 3, referral: 4 };

/** "https://www.vhcf.org/looking-for-help/dental-care/" → "vhcf.org/looking-for-help/dental-care" */
export function shortUrl(url) {
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}`;
  } catch {
    return '';
  }
}

function entryFor(r) {
  const phone = r.phone || null;
  const places = ['in-person', 'mobile'].includes(r.access)
    ? (r.locations || []).map((l) => ({
      label: l.label && l.label !== r.name ? l.label : '',
      address: [l.street, l.city].filter(Boolean).join(', '),
      hours: (l.hours || []).filter((h) => !/^crisis line:/i.test(h)),
      phone: l.phone && l.phone !== phone ? l.phone : null,
    }))
    : [];
  const urgentPhones = (r.phones || []).filter((p) => /24\/7|crisis|emergency/i.test(p.label)).map((p) => ({ label: p.label, number: p.number }));
  return {
    id: r.id,
    name: r.name,
    cost: COST[r.cost]?.label || '',
    who: r.eligibility?.[0] || '',
    phone,
    sms: r.sms || null,
    urgentPhones,
    places,
    how: { phone: 'By phone, text or chat', online: 'Online', referral: 'Referral only' }[r.access] || '',
    web: !places.length && r.website ? shortUrl(r.website) : '',
  };
}

/**
 * @param {Array} resources
 * @param {string} kind  a category id or 'all'
 */
export function flyerModel(resources, kind) {
  const valid = kind === 'all' || CATEGORY_BY_ID[kind];
  const k = valid ? kind : 'medical';
  const chosen = resources
    .filter((r) => r.verification?.status === 'confirmed')
    .filter((r) => k === 'all' || r.categories.includes(k))
    .sort((a, b) => (ACCESS_ORDER[a.access] ?? 9) - (ACCESS_ORDER[b.access] ?? 9) || a.name.localeCompare(b.name));
  const entries = chosen.map(entryFor);
  const dates = chosen.map((r) => r.verification.checked).filter(Boolean).sort();
  const tabs = entries.filter((e) => e.phone).slice(0, 8).map((e) => ({ name: e.name, phone: e.phone }));
  return {
    kind: k,
    title: FLYER_TITLES[k],
    entries,
    tabs,
    checkedFrom: dates[0] || null,
    checkedTo: dates.at(-1) || null,
    qr: `qr/${k}.svg`,
  };
}
