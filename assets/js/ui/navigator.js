/**
 * "Describe what you need" — the navigator panel.
 *
 * Everything runs in the browser: the message is never sent anywhere. The
 * emergency screen runs on every keystroke pause and again on submit, and a
 * red-flag checklist is always visible because the rules can miss emergencies
 * worded in ways they haven't seen (see lab/ for the measured miss rate).
 */
import { navigate, NAVIGATOR_VERSION } from '../lib/navigator/index.js';
import { screenEmergency } from '../lib/navigator/emergency.js';
import { replyLanguage, detectLanguage } from '../lib/navigator/text.js';
import { reasonText, unknownText, missingText, understoodChips, categoryLabel, MESSAGES, formatClock } from '../lib/navigator/explain.js';
import { esc, telHref } from '../lib/format.js';
import { directionsButton } from './render.js';
import { icon } from './icons.js';
import { speakButton } from './speak.js';
import { navigatorScript } from '../lib/speech.js';
import { getLang } from '../lib/i18n.js';

const EXAMPLES = [
  { lang: 'en', text: 'No insurance, my son has a fever, we live in Southside and take the bus' },
  { lang: 'en', text: 'Dentist for my daughter, we have Medicaid' },
  { lang: 'es', text: 'Necesito un médico barato, no tengo seguro y hablo español' },
  { lang: 'en', text: 'Counseling for anxiety in Chesterfield, I don’t have a car' },
];

const MAX_RESULTS = 6;

function emergencyHtml(result, lang) {
  const m = MESSAGES[lang];
  const kinds = result.emergency.kinds;
  const selfHarmOnly = result.emergency.action === '988';
  const poison = kinds.includes('overdose');
  const title = selfHarmOnly ? m.selfHarmTitle : m.emergencyTitle;
  const body = selfHarmOnly ? m.selfHarmBody : m.emergencyBody;
  const actions = selfHarmOnly
    ? `<a class="btn btn--sos" href="tel:988">${icon('phone', { size: 20 })}${lang === 'es' ? 'Llamar al 988' : 'Call 988'}</a>
       <a class="btn btn--sos-2" href="sms:988">${icon('messages-square', { size: 20 })}${lang === 'es' ? 'Enviar texto al 988' : 'Text 988'}</a>
       <a class="btn btn--sos-2" href="tel:911">${icon('siren', { size: 20 })}${lang === 'es' ? 'Peligro inmediato: 911' : 'In danger now: 911'}</a>`
    : `<a class="btn btn--sos" href="tel:911">${icon('siren', { size: 20 })}${lang === 'es' ? 'Llamar al 911' : 'Call 911'}</a>
       ${poison ? `<a class="btn btn--sos-2" href="tel:+18002221222">${icon('phone', { size: 20 })}Poison Help 1-800-222-1222</a>` : ''}`;
  return `
    <div class="ask-alert" role="alert" lang="${lang}">
      <h3 class="ask-alert__title" tabindex="-1" data-ask-focus>${esc(title)}</h3>
      <div class="ask-alert__actions">${actions}</div>
      <p>${esc(body)}</p>
      ${poison && !selfHarmOnly ? `<p>${esc(m.poisonLine)}</p>` : ''}
      <p class="ask-alert__note">${lang === 'es'
        ? 'Pausamos las sugerencias de clínicas para este mensaje. Si no está en peligro, puede <a href="#find">volver a la lista de lugares</a>.'
        : 'We’ve paused clinic suggestions for this message. If you’re not in danger, you can <a href="#find">go back to the list of places</a>.'}</p>
    </div>`;
}

function chipHtml(chip, lang) {
  if (chip.key === 'category') return `<li><span class="ask-chip ask-chip--fixed">${esc(chip.label)}</span></li>`;
  const label = lang === 'es' ? `Quitar: ${chip.label}` : `Remove: ${chip.label}`;
  return `<li><button class="ask-chip" type="button" data-ask-remove="${esc(chip.key)}" aria-label="${esc(label)}">${esc(chip.label)}${icon('x', { size: 14 })}</button></li>`;
}

function hoursFor(location) {
  return location?.hours?.length ? `<p class="ask-card__line">${icon('clock', { size: 16 })}<span>${location.hours.map(esc).join('<br>')}</span></p>` : '';
}

function whereFor(r, location, lang) {
  if (location) {
    const area = location.area ? ` (${esc(location.area)})` : '';
    return `<p class="ask-card__line">${icon(r.access === 'mobile' ? 'bus' : 'map-pin', { size: 16 })}<span><strong>${esc(location.street)}</strong>, ${esc(location.city)} ${esc(location.zip)}${area}</span></p>`;
  }
  const how = { phone: lang === 'es' ? 'Por teléfono, texto o chat' : 'By phone, text or chat', online: lang === 'es' ? 'En línea' : 'Online', referral: lang === 'es' ? 'Solo con referido' : 'Referral only' }[r.access];
  return how ? `<p class="ask-card__line">${icon(r.access === 'phone' ? 'phone' : 'globe', { size: 16 })}<span>${esc(how)}</span></p>` : '';
}

function cardHtml(item, lang, { missing = null, compact = false } = {}) {
  const r = item.resource;
  const m = MESSAGES[lang];
  const phone = item.location?.phone || r.phone;
  const reasons = item.reasons.map((x) => reasonText(x, lang)).filter(Boolean);
  const unknowns = item.unknowns.map((x) => unknownText(x, lang)).filter(Boolean);
  if (missing) unknowns.unshift(missingText(missing, lang));
  return `
    <li class="ask-card${compact ? ' ask-card--compact' : ''}">
      <div class="ask-card__head">
        <h4 class="ask-card__title"><button type="button" class="ask-card__name" data-open="${esc(r.id)}">${esc(r.name)}</button></h4>
        ${r.org ? `<p class="ask-card__org">${esc(r.org)}</p>` : ''}
      </div>
      ${whereFor(r, item.location, lang)}
      ${compact ? '' : hoursFor(item.location)}
      ${r.alert ? `<p class="ask-card__alert">${icon('triangle-alert', { size: 16 })}<span>${esc(r.alert)}</span></p>` : ''}
      ${reasons.length ? `<div class="ask-why"><p class="ask-why__title">${esc(m.whyTitle)}</p><ul>${reasons.map((t) => `<li>${icon('check', { size: 15 })}<span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}
      ${unknowns.length ? `<div class="ask-unknown"><p class="ask-why__title">${esc(m.unknownTitle)}</p><ul>${unknowns.map((t) => `<li><span class="ask-dot" aria-hidden="true"></span><span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}
      <div class="ask-card__actions">
        ${phone ? `<a class="btn btn--call" href="${telHref(phone)}">${icon('phone', { size: 18 })}<span>${lang === 'es' ? 'Llamar' : 'Call'} <span class="nowrap">${esc(phone)}</span></span></a>` : ''}
        ${item.location ? directionsButton(item.location, { label: lang === 'es' ? 'Cómo llegar' : 'Directions' }) : ''}
        ${!phone && r.website ? `<a class="btn" href="${esc(r.website)}" target="_blank" rel="noopener">${icon('external-link', { size: 18 })}${lang === 'es' ? 'Sitio web' : 'Website'}</a>` : ''}
        <button class="btn btn--quiet" type="button" data-open="${esc(r.id)}">${lang === 'es' ? 'Detalles' : 'Details'}</button>
      </div>
    </li>`;
}

function resultsHtml(result, lang) {
  const m = MESSAGES[lang];
  const chips = understoodChips(result.need, lang, { assumedCategory: result.assumedCategory, category: result.category });
  const parts = [];
  parts.push(`<div class="ask-understood"><p class="ask-understood__label">${lang === 'es' ? 'Entendimos' : 'We understood'}</p><ul class="ask-chips">${chips.map((c) => chipHtml(c, lang)).join('')}</ul></div>`);
  if (result.need.privacyConcern) parts.push(`<p class="ask-note ask-note--privacy">${icon('shield-check', { size: 18 })}<span>${esc(m.privacy)}</span></p>`);
  if (result.named) {
    parts.push(result.named.found.length
      ? `<p class="ask-note">${icon('badge-check', { size: 18 })}<span>${esc(m.knownPlace(result.named.name))}</span></p>`
      : `<p class="ask-note ask-note--warn">${icon('triangle-alert', { size: 18 })}<span>${esc(m.unknownPlace(result.named.name))}</span></p>`);
  }
  if (result.assumedCategory && !result.named?.found.length) parts.push(`<p class="ask-note">${icon('info', { size: 18 })}<span>${esc(m.assumed)}</span></p>`);

  const shown = result.results.slice(0, MAX_RESULTS);
  if (shown.length) {
    parts.push(`<h3 class="ask-summary" tabindex="-1" data-ask-focus>${esc(m.found(result.results.length, categoryLabel(result.category, lang)))}</h3>`);
    parts.push(`<ol class="ask-list">${shown.map((x) => cardHtml(x, lang)).join('')}</ol>`);
    if (result.results.length > shown.length) parts.push(`<p class="ask-more">${lang === 'es' ? `Y ${result.results.length - shown.length} más en el directorio de abajo.` : `And ${result.results.length - shown.length} more in the directory below.`}</p>`);
  } else {
    parts.push(`<h3 class="ask-summary" tabindex="-1" data-ask-focus>${esc(m.noMatch)}</h3><p class="ask-note">${icon('phone', { size: 18 })}<span>${esc(m.noMatch211)} <a href="tel:211">211</a></span></p>`);
  }
  if (result.nearMisses.length) {
    parts.push(`<h3 class="ask-subhead">${esc(m.nearMisses)}</h3><ol class="ask-list">${result.nearMisses.map((x) => cardHtml(x, lang, { missing: x.missing, compact: true })).join('')}</ol>`);
  }
  if (result.otherOptions.length) {
    parts.push(`<h3 class="ask-subhead">${esc(m.otherOptions)}</h3><ol class="ask-list">${result.otherOptions.slice(0, 3).map((x) => cardHtml(x, lang, { compact: true })).join('')}</ol>`);
  }
  return parts.join('');
}

function footerHtml(lang) {
  return `<p class="ask-footer">${lang === 'es'
    ? `Resultados según reglas fijas (${NAVIGATOR_VERSION}), sin IA. Solo muestra datos verificados del directorio. <a href="lab/">Cómo lo probamos</a>`
    : `Matched with fixed rules (${NAVIGATOR_VERSION}), no AI. It only shows verified directory data. <a href="lab/">See how it’s tested</a>`}</p>`;
}

export function createNavigator(root, { resources, onOpen, speaker = null }) {
  const form = root.querySelector('[data-ask-form]');
  const input = root.querySelector('#ask-text');
  const output = root.querySelector('[data-ask-output]');
  const examples = root.querySelector('[data-ask-examples]');
  let overrides = {};
  let lastText = '';
  let lastResult = null;
  let liveTimer;

  examples.innerHTML = EXAMPLES.map((e) => `<li><button type="button" class="ask-example" lang="${e.lang}" data-ask-example="${esc(e.text)}">${esc(e.text)}</button></li>`).join('');

  function render(result, { focus = true } = {}) {
    const lang = result.lang;
    let html;
    if (result.type === 'emergency') html = emergencyHtml(result, lang);
    else if (result.type === 'need-more') html = `<h3 class="ask-summary" tabindex="-1" data-ask-focus>${esc(MESSAGES[lang].needMore)}</h3>`;
    else html = resultsHtml(result, lang);
    const speak = `<div class="ask-speak">${speakButton(lang)}</div>`;
    // Read aloud sits under an emergency alert (never above the 911 button) and above other answers.
    output.innerHTML = result.type === 'emergency'
      ? `<div lang="${lang}">${html}${speak}</div>`
      : `<div lang="${lang}">${speak}${html}${footerHtml(lang)}</div>`;
    output.hidden = false;
    lastResult = result;
    try { speaker?.stop(); speaker?.sync(output); } catch (err) { console.error(err); }
    if (focus) {
      const target = output.querySelector('[data-ask-focus]');
      target?.focus({ preventScroll: true });
      // An emergency message goes to the top of the screen, so its call button is in view.
      const alertBox = output.querySelector('.ask-alert');
      (alertBox || target)?.scrollIntoView({ block: alertBox ? 'start' : 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  function run(text, { focus = true } = {}) {
    lastText = text;
    if (!text.trim()) {
      // An empty submit used to do nothing at all; say what to do instead.
      const es = getLang() === 'es';
      output.innerHTML = `<p class="ask-empty" role="alert" lang="${es ? 'es' : 'en'}">${es ? 'Escriba unas palabras sobre lo que necesita, o toque uno de los ejemplos.' : 'Write a few words about what you need, or tap one of the examples.'}</p>`;
      output.hidden = false;
      input.focus();
      return;
    }
    render(navigate(text, resources, overrides), { focus });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    overrides = {};
    run(input.value);
  });

  // Screen for emergencies while typing, so a warning never waits for "submit".
  input.addEventListener('input', () => {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      const screen = screenEmergency(input.value);
      if (screen.emergency) {
        const lang = replyLanguage(detectLanguage(input.value));
        render({ type: 'emergency', lang, emergency: screen }, { focus: false });
      } else if (output.querySelector('.ask-alert') && lastText !== input.value) {
        output.hidden = true;
      }
    }, 350);
  });

  root.addEventListener('click', (e) => {
    const sp = e.target.closest('[data-speak]');
    if (sp && speaker && lastResult) {
      speaker.toggle(sp, navigatorScript(lastResult, { max: MAX_RESULTS }), lastResult.lang);
      return;
    }
    const ex = e.target.closest('[data-ask-example]');
    if (ex) {
      input.value = ex.dataset.askExample;
      overrides = {};
      run(input.value);
      return;
    }
    const rm = e.target.closest('[data-ask-remove]');
    if (rm) {
      const key = rm.dataset.askRemove;
      const cleared = { patient: null, insurance: null, costSensitive: false, after: null, weekend: false, walkIn: false, transport: null, spanishSpeaking: false, zip: null, regions: null };
      overrides = { ...overrides, [key]: cleared[key] };
      if (key === 'zip') overrides.regions = null;
      run(lastText);
      return;
    }
    const open = e.target.closest('[data-open]');
    if (open && root.contains(open)) {
      e.preventDefault();
      e.stopPropagation();
      onOpen(open.dataset.open, open);
    }
  });

  return { run };
}

export { formatClock };
