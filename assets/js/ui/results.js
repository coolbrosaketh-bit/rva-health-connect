/** Result list: flyer cards with tear-off tabs, count and empty state. */
import { esc, telHref, smsHref, directionsUrl, fullAddress } from '../lib/format.js';
import { isMappable } from '../lib/geo.js';
import { CATEGORY_BY_ID } from '../data/taxonomy.js';
import { t } from '../lib/i18n.js';
import { icon } from './icons.js';
import {
  categoryTags, costText, takesText, whereParts, distanceLine, hoursText, verifiedLine, primaryLocation, statusBadge, featureLine, catLabel,
} from './render.js';

function field(label, valueHtml) {
  if (!valueHtml) return '';
  return `<div class="field"><dt>${esc(label)}</dt><dd>${valueHtml}</dd></div>`;
}

function tabsHTML(r, loc, mappable) {
  const tabs = [];
  if (r.phone) {
    tabs.push(`<a class="tab tab--call" href="${telHref(r.phone)}" aria-label="${esc(t('card.call', 'Call'))} ${esc(r.name)}, ${esc(r.phone)}">${icon('phone', { size: 18 })}<span class="tab__label">${esc(t('card.call', 'Call'))}</span><span class="tab__sub nowrap">${esc(r.phone)}</span></a>`);
  }
  if (r.sms) {
    tabs.push(`<a class="tab" href="${smsHref(r.sms)}">${icon('messages-square', { size: 18 })}<span class="tab__label">${esc(t('card.text', 'Text'))}</span><span class="tab__sub nowrap">${esc(r.sms)}</span></a>`);
  }
  if (mappable && loc?.street) {
    tabs.push(`<a class="tab" href="${directionsUrl(loc)}" target="_blank" rel="noopener" aria-label="${esc(t('card.directions', 'Directions'))}: ${esc(fullAddress(loc))} (Google Maps)">${icon('navigation', { size: 18 })}<span class="tab__label">${esc(t('card.directions', 'Directions'))}</span></a>`);
  } else if (r.website) {
    const label = r.access === 'online' ? t('card.openWebsite', 'Open website') : t('card.website', 'Website');
    tabs.push(`<a class="tab" href="${esc(r.website)}" target="_blank" rel="noopener">${icon('external-link', { size: 18 })}<span class="tab__label">${esc(label)}</span><span class="visually-hidden"> (opens in a new tab)</span></a>`);
  }
  tabs.push(`<button class="tab" type="button" data-open="${esc(r.id)}" aria-describedby="t-${esc(r.id)}">${icon('info', { size: 18 })}<span class="tab__label">${esc(t('card.details', 'Details'))}</span></button>`);
  return `<div class="card__tabs" style="--tabs:${tabs.length}">${tabs.join('')}</div>`;
}

function cardHTML(item, state, index) {
  const r = item.resource;
  const saved = state.saved.has(r.id);
  const unconfirmed = r.verification.status === 'unconfirmed';
  const loc = item.nearest || primaryLocation(r);
  const mappable = isMappable(r);
  const primary = CATEGORY_BY_ID[r.categories[0]];
  const tapes = r.categories.map((c) => CATEGORY_BY_ID[c].color);
  const where = whereParts(r, item);
  const takes = takesText(r);
  const who = (r.eligibility || [])[0];
  const hours = hoursText(r);
  const dist = distanceLine(item);
  const saveLabel = saved ? t('card.unsave', `Remove ${r.name} from saved places`, { name: r.name }) : t('card.save', `Save ${r.name}`, { name: r.name });

  return `
  <li class="card${unconfirmed ? ' is-unconfirmed' : ''}${state.selectedId === r.id ? ' is-selected' : ''}" data-id="${esc(r.id)}" style="--c:${primary.color}; --i:${Math.min(index, 8)}">
    <span class="card__tape" aria-hidden="true" style="background:${tapes.length > 1 ? `linear-gradient(90deg, ${tapes.map((c, i) => `${c} ${(i * 100) / tapes.length}% ${((i + 1) * 100) / tapes.length}%`).join(', ')})` : tapes[0]}"></span>
    <div class="card__top">
      <div class="card__heading">
        <p class="card__cats">${categoryTags(r)}</p>
        <h3 class="card__title" id="t-${esc(r.id)}"><a href="?r=${encodeURIComponent(r.id)}" data-open="${esc(r.id)}">${esc(r.name)}</a></h3>
        <p class="card__kind">${esc(r.kind)}${r.org ? `, ${esc(r.org)}` : ''}</p>
      </div>
      <button class="icon-btn pin-btn" type="button" data-save="${esc(r.id)}" aria-pressed="${saved}" aria-label="${esc(saveLabel)}">
        ${icon('pin', { size: 20 })}
      </button>
    </div>
    ${statusBadge(r) ? `<p class="card__stickers">${statusBadge(r)}</p>` : ''}
    ${r.alert ? `<p class="card__alert">${icon('triangle-alert', { size: 18 })}<span>${esc(r.alert)}</span></p>` : ''}
    <dl class="card__fields">
      ${field(t('card.who', 'Who can go'), who ? esc(who) : '')}
      ${field(t('card.cost', 'Cost'), `<strong>${esc(costText(r))}</strong>${takes.length ? ` · ${esc(t('card.takesPrefix', 'takes'))} ${esc(takes.map((x) => x.replace(/^(No|Private|Sin|Seguro)\b/, (m) => m.toLowerCase())).join(', '))}` : ` · <span class="muted">${esc(t('card.takesUnknown', 'ask about insurance when you call'))}</span>`}`)}
      ${field(t('card.where', 'Where'), `${where.html}${hours ? `<span class="card__hours">${esc(hours)}</span>` : ''}${dist ? `<span class="card__dist">${dist}</span>` : ''}`)}
    </dl>
    ${featureLine(r)}
    ${tabsHTML(r, loc, mappable)}
    <div class="card__foot">${verifiedLine(r)}${mappable ? `<button class="link-btn" type="button" data-locate="${esc(r.id)}">${icon('map', { size: 16 })}${esc(t('card.onMap', 'Show on map'))}</button>` : ''}</div>
    ${r.phone || r.website ? `<p class="print-only">${[r.phone, r.website].filter(Boolean).map(esc).join('  ')}</p>` : ''}
  </li>`;
}

function emptyHTML(state) {
  const bits = [];
  if (state.query.trim()) bits.push(`“${esc(state.query.trim())}”`);
  if (state.categories.size) bits.push([...state.categories].map((c) => esc(catLabel(c))).join(' / '));
  const what = bits.length ? ` (${bits.join(', ')})` : '';
  if (state.savedOnly) {
    return `<div class="empty">
      <h3>${esc(t('empty.savedTitle', 'No saved places yet'))}</h3>
      <p>${esc(t('empty.savedText', 'Tap the pin on any place to keep it here. Saved places stay on this device only.'))}</p>
      <div class="empty__actions"><button class="btn btn--primary" type="button" data-action="show-all">${esc(t('empty.showAll', 'Show all places'))}</button></div>
    </div>`;
  }
  const canDescribe = state.query.trim().length > 0;
  return `<div class="empty">
    <h3>${t('empty.title', `No places match${what}`, { what })}</h3>
    <p>${esc(t('empty.text', 'Try a shorter search like “dentist” or “therapy”, or remove a filter. 211 Virginia can search hundreds more services for you: call on weekdays from 9 a.m. to 5 p.m., or use its online search any time.'))}</p>
    <div class="empty__actions">
      ${canDescribe ? `<button class="btn btn--primary" type="button" data-action="describe-query">${icon('pen-line', { size: 18 })}${esc(t('empty.describe', 'Describe it in your own words'))}</button>` : ''}
      <button class="btn${canDescribe ? '' : ' btn--primary'}" type="button" data-action="reset-filters">${esc(t('empty.clear', 'Clear search and filters'))}</button>
      <a class="btn" href="tel:211">${icon('phone', { size: 18 })}${esc(t('empty.dial', 'Dial 211'))}</a>
    </div>
  </div>`;
}

let lastKey = '';
let rendered = false; // the first render shows cards at once; later changes get the short entrance

/** Render cards only when the visible set or its order/state actually changed. */
export function renderResults({ list, empty, count }, items, state, total) {
  const key = JSON.stringify([
    items.map((i) => `${i.resource.id}:${i.distance?.toFixed(2) ?? ''}`),
    [...state.saved].sort(),
    state.savedOnly,
    state.lang || 'en',
  ]);
  if (key !== lastKey) {
    lastKey = key;
    list.innerHTML = items.map((i, n) => cardHTML(i, state, n)).join('');
    list.classList.remove('is-entering');
    if (rendered) {
      void list.offsetWidth; // restart the entrance
      list.classList.add('is-entering');
    }
    rendered = true;
    if (items.length) {
      empty.hidden = true;
      empty.innerHTML = '';
    } else {
      empty.innerHTML = emptyHTML(state);
      empty.hidden = false;
    }
  }
  count.textContent = items.length === total
    ? t('count.all', `Showing all ${total} places`, { n: total })
    : t('count.some', `Showing ${items.length} of ${total} places`, { n: items.length, total });
}

/** Update only the selected highlight (no full re-render, so focus is kept). */
export function markSelected(list, id) {
  list.querySelectorAll('.card.is-selected').forEach((el) => el.classList.remove('is-selected'));
  if (id) list.querySelector(`.card[data-id="${CSS.escape(id)}"]`)?.classList.add('is-selected');
}

export function forceRerender() {
  lastKey = '';
}
