/** Small, shared render helpers used by cards, popups and the detail drawer. */
import { CATEGORY_BY_ID, COST, ACCESS, ACCEPTS_LABELS } from '../data/taxonomy.js';
import { richmondNow, walkInStatus } from './hero-map.js';
import { formatClock } from '../lib/navigator/explain.js';
import { esc, telHref, fullAddress, directionsUrl, formatDate, formatMiles } from '../lib/format.js';
import { costLabel } from '../lib/search.js';
import { mappableLocations } from '../lib/geo.js';
import { t, getLang } from '../lib/i18n.js';
import { icon } from './icons.js';

/** Category name in the interface language. */
export const catLabel = (id) => t(`cat.${id}`, CATEGORY_BY_ID[id]?.label || id);

/** Vertical "route spine" — one color band per category (kept for the drawer). */
export function spineFor(resource) {
  const colors = resource.categories.map((c) => CATEGORY_BY_ID[c].color);
  if (colors.length === 1) return colors[0];
  const step = 100 / colors.length;
  const stops = colors.map((c, i) => `${c} ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function categoryTags(resource) {
  return resource.categories
    .map((id) => {
      const c = CATEGORY_BY_ID[id];
      return `<span class="cat-tag" style="--c:${c.color}">${icon(c.icon, { size: 15 })}${esc(catLabel(id))}</span>`;
    })
    .join('');
}

/** Cost in words. A listing's own costLabel is listing text, so it stays as written. */
export function costText(resource) {
  if (resource.costLabel) return resource.costLabel;
  return COST[resource.cost] ? t(`cost.${resource.cost}`, COST[resource.cost].label) : costLabel(resource);
}

export function costBadge(resource) {
  const tone = COST[resource.cost]?.tone || 'neutral';
  return `<span class="badge badge--${tone}">${esc(costText(resource))}</span>`;
}

/** "No insurance · Medicaid · Private insurance": only what the listing confirms. */
export function takesText(resource) {
  const short = { uninsured: 'No insurance', medicaid: 'Medicaid', private: 'Private insurance' };
  return Object.keys(ACCEPTS_LABELS)
    .filter((key) => resource.accepts?.[key] === true)
    .map((key) => t(`accepts.${key}`, short[key]));
}

export function acceptsBadges(resource) {
  return takesText(resource)
    .map((label) => `<span class="badge badge--accepts">${icon('check', { size: 13 })}${esc(label)}</span>`)
    .join('');
}

export function callButton(phone, { label = t('card.call', 'Call'), compact = false } = {}) {
  if (!phone) return '';
  const text = compact ? label : `${label} <span class="nowrap">${esc(phone)}</span>`;
  return `<a class="btn btn--call" href="${telHref(phone)}" aria-label="${esc(t('card.call', 'Call'))} ${esc(phone)}">${icon('phone', { size: 18 })}<span>${text}</span></a>`;
}

export function directionsButton(location, { label = t('card.directions', 'Directions') } = {}) {
  if (!location?.street) return '';
  return `<a class="btn" href="${directionsUrl(location)}" target="_blank" rel="noopener" aria-label="${esc(label)}: ${esc(fullAddress(location))} (Google Maps)">${icon('navigation', { size: 18 })}${esc(label)}</a>`;
}

export function websiteButton(url, { label = t('card.website', 'Website') } = {}) {
  if (!url) return '';
  return `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${icon('external-link', { size: 18 })}${esc(label)}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
}

/** Where to get the service, as plain text plus an icon name. */
export function whereParts(resource, item = {}) {
  const locs = resource.locations || [];
  const access = ACCESS[resource.access];
  const accessText = access ? t(`access.${resource.access}`, access.label) : '';
  if (resource.access === 'in-person' || resource.access === 'mobile') {
    const loc = item.nearest || locs[0];
    if (!loc) return { icon: access.icon, html: `<span>${esc(accessText)}</span>` };
    const more = locs.length > 1
      ? ` <span class="more">${esc(t('card.more', `and ${locs.length - 1} more location${locs.length > 2 ? 's' : ''}`, { n: locs.length - 1 }))}</span>`
      : '';
    const area = loc.area ? ` (${esc(loc.area)})` : '';
    return { icon: resource.access === 'mobile' ? 'bus' : 'map-pin', html: `<span><strong>${esc(loc.street)}</strong>, ${esc(loc.city)} ${esc(loc.zip)}${area}${more}</span>` };
  }
  return { icon: access?.icon || 'info', html: `<span><strong>${esc(accessText)}</strong></span>` };
}

/** One-line description of where/how to get the service. */
export function whereLine(resource, item = {}) {
  const w = whereParts(resource, item);
  return `${icon(w.icon, { size: 16 })}${w.html}`;
}

export function distanceLine(item) {
  if (item.distance == null) return '';
  return `${icon('locate-fixed', { size: 16 })}<span><span class="distance">${esc(formatMiles(item.distance))}</span> ${esc(t('card.fromYou', 'from you'))}</span>`;
}

export function hoursText(resource) {
  const locs = resource.locations || [];
  if (locs.length > 1) return t('card.hoursMany', 'Varies by location. See details.');
  return locs[0]?.hours?.[0] || '';
}

export function hoursLine(resource) {
  const loc = (resource.locations || [])[0];
  const first = loc?.hours?.[0];
  if (!first || (resource.locations || []).length > 1) return '';
  return `${icon('clock', { size: 16 })}<span>${esc(first)}</span>`;
}

export function verifiedLine(resource) {
  const v = resource.verification;
  if (v.status === 'unconfirmed') {
    return `<span class="unverified">${icon('triangle-alert', { size: 14 })} ${esc(t('verified.unconfirmed', 'Not confirmed — call before you go'))}</span>`;
  }
  const date = formatDate(v.checked, { short: true, lang: getLang() });
  return `<span class="verified">${icon('badge-check', { size: 14 })} ${esc(t('verified.checked', `Checked ${date}`, { date }))}</span>`;
}

export function primaryLocation(resource) {
  return mappableLocations(resource)[0] || (resource.locations || [])[0] || null;
}

/* ---------- Live status and practical details ---------- */

/** "Open now · until 5 p.m." / "Closed now" / "Open 24/7", from structured hours only. */
export function statusBadge(resource, now = richmondNow()) {
  if (resource.alwaysOpen) return `<span class="card__status card__status--always">${esc(t('status.always', 'Open 24/7'))}</span>`;
  const statuses = (resource.locations || []).map((l) => walkInStatus(l.openHours, now));
  const open = statuses.filter((s) => s.status === 'open');
  if (open.length) {
    const time = formatClock(open.map((s) => s.until).sort().at(-1));
    // An office that needs an appointment is open for calls, not for walking in.
    const walkIn = resource.walkIn && typeof resource.walkIn === 'object' && Object.values(resource.walkIn).some((v) => v === true);
    if (resource.appointmentRequired === true && !walkIn) {
      return `<span class="card__status card__status--office">${esc(t('status.office', `Office open · until ${time} · call first`, { time }))}</span>`;
    }
    return `<span class="card__status card__status--open">${esc(t('status.open', `Open now · until ${time}`, { time }))}</span>`;
  }
  if (statuses.some((s) => s.status === 'closed')) return `<span class="card__status card__status--closed">${esc(t('status.closed', 'Closed now'))}</span>`;
  return '';
}

const CAT_WORD = { dental: 'dental', mental: 'mental health', medical: 'doctor visits' };

/** Only details the listing confirms. Unknown means nothing is shown. */
export function featureLine(resource) {
  const out = [];
  if (resource.walkIn && typeof resource.walkIn === 'object') {
    const ids = Object.entries(resource.walkIn).filter(([, v]) => v === true).map(([k]) => k);
    if (ids.length) {
      const en = ids.map((k) => CAT_WORD[k] || k).join(' and ');
      const es = ids.map((k) => catLabel(k).toLowerCase()).join(' y ');
      out.push([t('feature.walkin', `Walk-ins for ${en}`, { kinds: es }), 'map-pin']);
    }
  }
  if (resource.appointmentRequired === true) out.push([t('feature.appt', 'Appointment needed'), 'clock']);
  if (resource.transportAssistance === true) out.push([t('feature.rides', 'Rides for patients'), 'bus']);
  if (resource.languages?.interpreters) out.push([t('feature.interp', 'Interpreters'), 'messages-square']);
  if (resource.languages?.offered?.includes('es')) out.push(['Español', 'messages-square']);
  if (!out.length) return '';
  return `<p class="card__features">${out.map(([text, i]) => `<span class="card__feature">${icon(i, { size: 14 })}${esc(text)}</span>`).join('')}</p>`;
}

/** "Who can go" and "First step", taken word for word from the listing. */
export function eligibilityLine(resource) {
  const who = (resource.eligibility || [])[0];
  return who ? `<p class="card__line"><span class="card__line-label">${esc(t('card.who', 'Who can go'))}</span><span class="card__line-text">${esc(who)}</span></p>` : '';
}
export function firstStepLine(resource) {
  const step = (resource.howToStart || [])[0];
  return step ? `<p class="card__line"><span class="card__line-label">${esc(t('card.firstStep', 'First step'))}</span><span class="card__line-text">${esc(step)}</span></p>` : '';
}
