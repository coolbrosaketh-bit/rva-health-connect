/**
 * Benefits screener and hospital bill helper (page side). All logic lives in
 * assets/js/lib/benefits.js; this file reads the form and renders. Nothing is
 * stored (no localStorage, no cookies) and nothing is sent.
 */
import { MEDICAID_LIMITS_2026 } from '../assets/js/data/resources.js';
import {
  normalizeIncome, screenBenefits, hospitalHelp, requestLetter, povertyPercent,
  POVERTY_2026, SNAP_VA, WIC, HOSPITALS,
} from '../assets/js/lib/benefits.js';
import { esc, formatDate, telHref } from '../assets/js/lib/format.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

let writeLetter = null;

const STATUS_CLASS = { may: 'is-may', might: 'is-might', over: 'is-over', ask: 'is-ask' };
const tel = (n) => `<a href="${telHref(n)}">${esc(n)}</a>`;
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}<span class="visually-hidden"> (opens in a new tab)</span></a>`;

const NEXT = {
  medicaid: `<p><strong>How to apply:</strong> ${ext('https://commonhelp.virginia.gov/', 'apply online at CommonHelp')} or call Cover Virginia at ${tel('1-855-242-8282')} (Monday to Friday, 8 a.m. to 7 p.m.). Health Brigade and CrossOver can help their patients apply.</p>`,
  snap: `<p><strong>How to apply:</strong> ${ext(SNAP_VA.apply.online.url, 'apply online at CommonHelp')}, call ${tel(SNAP_VA.apply.phone)}, or visit ${esc(SNAP_VA.apply.inPerson)}.</p>`,
  wic: `<p><strong>How to apply:</strong> ${ext(WIC.apply.online.url, WIC.apply.online.label)} or call a Richmond WIC office: ${WIC.apply.offices.map((o) => `${esc(o.name)}, ${esc(o.address)}, ${tel(o.phone)}`).join('; ')}.</p>`,
};

function readHousehold() {
  const size = Number($('[data-bn-size]').value) || 1;
  const raw = $('[data-bn-amount]').value.trim();
  const { annual, monthly } = normalizeIncome(raw, $('[data-bn-period]').value);
  const people = Object.fromEntries($$('[data-bn-person]').map((c) => [c.dataset.bnPerson, c.checked]));
  const gets = Object.fromEntries($$('[data-bn-gets]').map((c) => [c.dataset.bnGets, c.checked]));
  return { size, annual, monthly, people, gets, entered: raw !== '' };
}

function renderResults(h, today) {
  const box = $('[data-bn-results]');
  if (!h.entered) { box.innerHTML = '<p class="bn-empty">Enter your household size and income to see results.</p>'; return; }
  const pct = povertyPercent(h.annual, h.size);
  const cards = screenBenefits(h, { medicaidLimits: MEDICAID_LIMITS_2026, today });
  box.innerHTML = `
    <p class="bn-summary">A household of ${h.size} with about <strong>$${Math.round(h.annual).toLocaleString('en-US')} a year</strong> is at about <strong>${Math.round(pct)}%</strong> of the 2026 federal poverty guideline.</p>
    <ul class="bn-cards">${cards.map((c) => `
      <li class="bn-card ${STATUS_CLASS[c.status]}">
        <div class="bn-card__head">
          <h3>${esc(c.name)}</h3>
          <span class="bn-pill">${esc(c.headline)}</span>
        </div>
        ${c.expired ? '<p class="bn-warn">These limits may be out of date. Check the source below.</p>' : ''}
        ${c.details.map((d) => `<p>${esc(d)}</p>`).join('')}
        ${c.status !== 'over' || c.id === 'medicaid' ? NEXT[c.id] : `<p class="bn-quiet">Not sure? You can still apply, and it’s free. ${NEXT[c.id].replace('<p>', '').replace('</p>', '')}</p>`}
      </li>`).join('')}
    </ul>
    <p class="bn-help">Programs count income and household members in their own ways, so the real answer can differ. When in doubt, apply.</p>`;
}

function renderBill(h, today) {
  const out = $('[data-bn-bill-out]');
  const key = $('[data-bn-hospital]').value;
  const kept = Object.fromEntries($$('[data-bn-l]', out).map((i) => [i.dataset.bnL, i.value]));
  const wasOpen = Boolean($('[data-bn-letter]', out)?.open);
  writeLetter = null;
  if (!key) { out.innerHTML = ''; return; }
  if (!h.entered) { out.innerHTML = '<p class="bn-empty">Enter your household size and income above to see what this hospital’s policy says.</p>'; return; }
  const help = hospitalHelp({
    hospitalKey: key,
    annual: h.annual,
    size: h.size,
    uninsured: $('[data-bn-ins]:checked')?.value === 'no',
    gets: h.gets,
    billDate: $('[data-bn-billdate]').value || null,
    serviceDate: $('[data-bn-service]').value || null,
    today,
  });
  if (!help) { out.innerHTML = ''; return; }
  const p = help.policy;
  const deadline = help.deadline
    ? (help.deadline.daysLeft >= 0
      ? `<p class="bn-deadline"><strong>${help.deadline.daysLeft} days left</strong> to apply under the policy’s 240-day window (by ${esc(formatDate(help.deadline.by))}).</p>`
      : `<p class="bn-deadline bn-deadline--late">The policy’s 240-day window may have passed (${esc(formatDate(help.deadline.by))}). Call anyway: ask whether they can still review your account.</p>`)
    : '';
  out.innerHTML = `
    <div class="bn-card bn-card--bill ${help.discount === 100 || help.presumptive.length ? 'is-may' : help.discount ? 'is-might' : 'is-ask'}">
      <div class="bn-card__head">
        <h3>${esc(p.system)}${help.hospitalName && p.id !== 'vcu' ? `: ${esc(help.hospitalName)}` : ''}</h3>
        <span class="bn-pill">${help.presumptive.length ? 'You may not need an income check' : help.discount === 100 ? 'You may qualify for free care' : help.discount ? `You may qualify for a ${help.discount}% discount` : 'Ask about help'}</span>
      </div>
      ${help.presumptive.length ? `<p>You said your household has: ${esc(help.presumptive.join(', '))}. ${esc(p.presumptive)}</p>` : ''}
      <p>${esc(help.discountText)}</p>
      ${help.note ? `<p>${esc(help.note)}</p>` : ''}
      <p>${esc(p.catastrophic)}</p>
      <p class="bn-quiet">${esc(p.assets)}${p.medicaidRule ? ` ${esc(p.medicaidRule)}` : ''}</p>
      <p><strong>Deadline:</strong> ${esc(p.deadline.text)}</p>
      ${deadline}
      ${p.collectionsPause ? `<p>${esc(p.collectionsPause)}</p>` : ''}
      <h4>How to apply</h4>
      <ul class="bn-list">
        <li>Call ${tel(p.apply.phone)}${p.apply.phoneHours ? ` (${esc(p.apply.phoneHours)})` : ''} or ${tel(p.apply.tollFree)}.</li>
        <li>${ext(p.apply.form.url, p.apply.form.label)}${p.apply.formEs ? ` · <span lang="es">${ext(p.apply.formEs.url, p.apply.formEs.label)}</span>` : ''}</li>
        <li>Mail: ${esc(p.apply.mail)}</li>
        ${p.apply.inPerson ? `<li>${esc(p.apply.inPerson)}</li>` : ''}
      </ul>
      ${p.apply.bring ? `<h4>What to send</h4><ul class="bn-list">${p.apply.bring.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      <p class="bn-quiet">From ${esc(p.policy)}, effective ${esc(formatDate(p.effective))}.</p>
    </div>
    <details class="bn-letter" data-bn-letter>
      <summary>Write a request letter to send with your application</summary>
      <p class="bn-help">Fill in what you like; anything left blank stays as a blank to write in by hand. The letter asks the hospital to review your account and hold collections. It doesn’t replace the hospital’s form, so send both.</p>
      <div class="bn-letter__fields">
        <label class="bn-field"><span>Your name</span><input type="text" autocomplete="off" data-bn-l="name"></label>
        <label class="bn-field"><span>Mailing address</span><input type="text" autocomplete="off" data-bn-l="address"></label>
        <label class="bn-field"><span>Phone</span><input type="text" autocomplete="off" inputmode="tel" data-bn-l="phone"></label>
        <label class="bn-field"><span>Account number (on your bill)</span><input type="text" autocomplete="off" data-bn-l="account"></label>
      </div>
      <label class="bn-field"><span>Your letter</span><textarea rows="16" readonly data-bn-letter-text></textarea></label>
      <div class="bn-actions">
        <button type="button" class="bn-btn" data-bn-copy>Copy letter</button>
        <button type="button" class="bn-btn bn-btn--quiet" data-bn-download>Download as a text file</button>
        <button type="button" class="bn-btn bn-btn--quiet" data-bn-printletter>Print letter</button>
      </div>
      <p class="bn-help" role="status" data-bn-letter-status></p>
      <pre class="bn-letter-print" aria-hidden="true" data-bn-letter-print></pre>
    </details>`;
  $$('[data-bn-l]', out).forEach((i) => { i.value = kept[i.dataset.bnL] || ''; });
  if (wasOpen) $('[data-bn-letter]', out).open = true;
  writeLetter = () => {
    const vals = Object.fromEntries($$('[data-bn-l]', out).map((i) => [i.dataset.bnL, i.value]));
    const text = requestLetter({ help, size: h.size, annual: h.annual, serviceDate: $('[data-bn-service]').value, today: formatDate(today), ...vals });
    $('[data-bn-letter-text]', out).value = text;
    $('[data-bn-letter-print]', out).textContent = text;
  };
  writeLetter();
}

function renderSources() {
  const all = [
    { name: 'Poverty guidelines', checked: POVERTY_2026.checked, sources: POVERTY_2026.sources },
    { name: 'Medicaid (adults 19 to 64)', checked: MEDICAID_LIMITS_2026.asOf, sources: [{ label: 'Cover Virginia: coverage for adults 19 to 64', url: MEDICAID_LIMITS_2026.source }], prefix: 'Limits as of' },
    { name: `SNAP (${SNAP_VA.effective})`, checked: SNAP_VA.checked, sources: SNAP_VA.sources },
    { name: `WIC (${WIC.effective})`, checked: WIC.checked, sources: WIC.sources },
    ...HOSPITALS.map((x) => ({ name: x.system, checked: x.checked, sources: x.sources })),
  ];
  $('[data-bn-sources]').innerHTML = `<ul class="bn-list">${all.map((g) => `<li><strong>${esc(g.name)}</strong> (${esc(g.prefix || 'checked')} ${esc(formatDate(g.checked))}): ${g.sources.map((s) => ext(s.url, s.label)).join('; ')}</li>`).join('')}</ul>`;
}

function init() {
  const form = $('[data-bn-form]');
  const bill = $('[data-bn-bill]');
  if (!form || !bill) return;
  const today = todayIso();
  let timer;
  const update = (billOnly = false) => {
    const h = readHousehold();
    if (!billOnly) renderResults(h, today);
    renderBill(h, today);
  };
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => update(), 200); });
  form.addEventListener('change', () => update());
  form.addEventListener('submit', (e) => e.preventDefault());
  bill.addEventListener('change', () => update(true));
  bill.addEventListener('submit', (e) => e.preventDefault());

  const out = $('[data-bn-bill-out]');
  out.addEventListener('input', (e) => { if (e.target.matches('[data-bn-l]')) writeLetter?.(); });
  out.addEventListener('click', async (e) => {
    const text = $('[data-bn-letter-text]', out)?.value || '';
    const status = $('[data-bn-letter-status]', out);
    if (e.target.closest('[data-bn-copy]')) {
      try { await navigator.clipboard.writeText(text); if (status) status.textContent = 'Letter copied.'; } catch { $('[data-bn-letter-text]', out).select(); if (status) status.textContent = 'Select all and copy the letter.'; }
    } else if (e.target.closest('[data-bn-download]')) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      a.download = 'financial-assistance-request.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      if (status) status.textContent = 'Letter downloaded.';
    } else if (e.target.closest('[data-bn-printletter]')) {
      document.body.classList.add('is-printing-letter');
      window.print();
      document.body.classList.remove('is-printing-letter');
    }
  });

  renderSources();
  update();
}

try { init(); } catch (err) {
  console.error(err);
  const box = document.querySelector('[data-bn-results]');
  if (box) box.innerHTML = '<p>Sorry, this check couldn’t load. Call 211 (weekdays 9 a.m.–5 p.m.) for help with benefits.</p>';
}
