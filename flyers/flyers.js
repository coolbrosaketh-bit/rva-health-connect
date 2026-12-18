/**
 * Flyer maker: renders a one-page, printable flyer from the directory.
 * Everything on it comes from resources.js through flyerModel(); the QR codes
 * are pre-built SVGs (scripts/build-flyers.mjs) so printing needs no network.
 */
import { RESOURCES } from '../assets/js/data/resources.js';
import { flyerModel, FLYER_KINDS } from '../assets/js/lib/flyer.js';
import { esc, formatDate, telHref } from '../assets/js/lib/format.js';

const SITE_SHORT = 'coolbrosaketh-bit.github.io/rva-health-connect';
const $ = (s) => document.querySelector(s);

const localIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function entryHtml(e) {
  const places = e.places.map((p) => `
    <li>
      ${p.label ? `<strong>${esc(p.label)}</strong> · ` : ''}${esc(p.address)}
      ${p.hours.length ? `<span class="entry__hours">${p.hours.map(esc).join(' · ')}</span>` : ''}
      ${p.phone ? `<span class="entry__hours">Phone: ${esc(p.phone)}</span>` : ''}
    </li>`).join('');
  return `
    <li class="entry">
      <h3 class="entry__name">${esc(e.name)}</h3>
      <p class="entry__meta">${[e.cost, e.how].filter(Boolean).map(esc).join(' · ')}</p>
      ${e.phone ? `<p class="entry__phone"><a href="${telHref(e.phone)}">${esc(e.phone)}</a>${e.sms ? ` <span class="entry__sms">or text ${esc(e.sms)}</span>` : ''}</p>` : ''}
      ${e.urgentPhones.map((p) => `<p class="entry__urgent">${esc(p.label)}: <strong>${esc(p.number)}</strong></p>`).join('')}
      ${e.who ? `<p class="entry__who"><span>Who can go:</span> ${esc(e.who)}</p>` : ''}
      ${places ? `<ul class="entry__places">${places}</ul>` : ''}
      ${e.web ? `<p class="entry__web">${esc(e.web)}</p>` : ''}
    </li>`;
}

export function sheetHtml(model, { tabs = true, printed = new Date() } = {}) {
  const range = model.checkedFrom === model.checkedTo
    ? formatDate(model.checkedFrom)
    : `${formatDate(model.checkedFrom)} and ${formatDate(model.checkedTo)}`;
  return `
    <header class="sheet__head">
      <div>
        <p class="sheet__brand">RVA Health Connect</p>
        <h2 class="sheet__title">${esc(model.title.en)}</h2>
        <p class="sheet__es" lang="es">${esc(model.title.es)}</p>
      </div>
      <figure class="sheet__qr">
        <img src="${esc(model.qr)}" alt="QR code that opens this list online" width="112" height="112">
        <figcaption>Scan for the full, current list</figcaption>
      </figure>
    </header>
    <ol class="sheet__list">${model.entries.map(entryHtml).join('')}</ol>
    <aside class="sheet__urgent">
      <p><strong>Emergency: call 911.</strong> Mental health crisis: call or text <strong>988</strong>. Help finding other services: dial <strong>211</strong> (people answer weekdays 9 a.m.–5 p.m.).</p>
      <p lang="es"><strong>Emergencia: llame al 911.</strong> Crisis de salud mental: llame o envíe un texto al <strong>988</strong> (marque 2 para español).</p>
    </aside>
    <footer class="sheet__foot">
      <p>Every listing was checked against official sources between ${esc(range)}. Printed ${esc(formatDate(localIso(printed)))}. Hours and rules change, so call before you go. RVA Health Connect is an independent community directory and doesn’t give medical advice. Full list: <strong>${SITE_SHORT}</strong></p>
    </footer>
    ${tabs && model.tabs.length ? `<div class="sheet__tabs" aria-label="Tear-off phone tabs">${model.tabs.map((t) => `<div class="tab"><div class="tab__inner"><span class="tab__name">${esc(t.name)}</span><span class="tab__phone">${esc(t.phone)}</span></div></div>`).join('')}</div>` : ''}`;
}

function init() {
  const select = $('[data-fly-kind]');
  const tabs = $('[data-fly-tabs]');
  const sheet = $('[data-fly-sheet]');
  if (!select || !sheet) return;
  select.innerHTML = FLYER_KINDS.map((k) => `<option value="${k.id}">${esc(k.label)}</option>`).join('');
  const fromUrl = new URLSearchParams(location.search).get('cat');
  if (FLYER_KINDS.some((k) => k.id === fromUrl)) select.value = fromUrl;

  const render = () => {
    const model = flyerModel(RESOURCES, select.value);
    sheet.innerHTML = sheetHtml(model, { tabs: tabs?.checked !== false });
    sheet.dataset.kind = model.kind;
    document.title = `${model.title.en} — flyer — RVA Health Connect`;
    const url = new URL(location.href);
    url.searchParams.set('cat', model.kind);
    history.replaceState(null, '', url);
  };
  select.addEventListener('change', render);
  tabs?.addEventListener('change', render);
  $('[data-fly-print]')?.addEventListener('click', () => window.print());
  render();
}

try { init(); } catch (err) {
  console.error(err);
  const sheet = $('[data-fly-sheet]');
  if (sheet) sheet.innerHTML = '<p>Sorry, the flyer couldn’t be made. Please use the main directory.</p>';
}
