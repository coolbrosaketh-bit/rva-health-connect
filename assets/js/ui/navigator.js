/**
 * "Describe what you need" — the care navigator chat.
 *
 * The person types in their own words; the Supabase Edge Function picks matching listings.
 * Contact details on the result cards come from the directory data, never from AI text.
 * Nothing typed here is saved: the conversation lives in this dialog and is cleared on close.
 */
import { NAVIGATOR } from '../config.js';
import { esc, telHref } from '../lib/format.js';
import { icon } from './icons.js';

const EXAMPLES = [
  'My tooth hurts and I don’t have insurance',
  'I have Medicaid and want to talk to a therapist',
  'I can’t afford my prescriptions',
  'My son needs a checkup',
];
const MAX_CHARS = 600;

export function createNavigator(dialog, { onOpenListing, fetchImpl = (...a) => fetch(...a) }) {
  // If the page's HTML is older than this script (a browser cache mid-update), there is no
  // dialog to attach to. Do nothing rather than throw: the navigator must never break the
  // rest of the directory.
  if (!dialog || typeof dialog.showModal !== 'function') return { open() {}, send() {}, available: false };

  let history = []; // [{ role, content }] sent back for context; never stored
  let busy = false;

  function shell() {
    dialog.innerHTML = `
      <div class="nav-chat">
        <div class="guide__top nav-chat__top">
          <h2 class="nav-chat__title" id="navigator-title">${icon('messages-square', { size: 22 })}Describe what you need</h2>
          <button class="icon-btn" type="button" data-close aria-label="Close">${icon('x')}</button>
        </div>
        <p class="nav-chat__note">Tell us in your own words and we’ll suggest places from this directory. This tool can’t give medical advice. Messages aren’t saved, so please leave out your name and other personal details.</p>
        <p class="nav-chat__urgent">${icon('siren', { size: 18 })}<span>Emergency? <a href="tel:911">Call 911</a>. Crisis? <a href="tel:988">Call or text 988</a>.</span></p>
        <div class="nav-chat__log" data-log role="log" aria-live="polite" aria-relevant="additions">
          <div class="nav-chat__examples" data-examples>
            <p>For example:</p>
            <ul>${EXAMPLES.map((x) => `<li><button class="pill" type="button" data-example="${esc(x)}">${esc(x)}</button></li>`).join('')}</ul>
          </div>
        </div>
        <form class="nav-chat__form" data-form>
          <label class="visually-hidden" for="navigator-input">What kind of help do you need?</label>
          <textarea id="navigator-input" rows="2" maxlength="${MAX_CHARS}" placeholder="What kind of help do you need?" data-input></textarea>
          <button class="btn btn--primary" type="submit" data-send>Send</button>
        </form>
      </div>`;
  }

  const $ = (sel) => dialog.querySelector(sel);

  function bubble(role, html) {
    $('[data-examples]')?.remove();
    const div = document.createElement('div');
    div.className = `nav-msg nav-msg--${role}`;
    div.innerHTML = html;
    $('[data-log]').append(div);
    div.scrollIntoView({ block: 'end', behavior: 'smooth' });
    return div;
  }

  function cardHtml(c, urgent) {
    // In a crisis, lead with the urgent line (e.g. RBHA's 24/7 crisis number).
    const urgentPhones = (c.phones || []).filter((p) => p.urgent);
    const primary = urgent === 'crisis' && urgentPhones.length ? urgentPhones[0] : c.phone ? { label: 'Call', number: c.phone } : null;
    const loc = c.locations?.[0];
    return `
      <li class="nav-card">
        <h3 class="nav-card__name">${esc(c.name)}</h3>
        <p class="nav-card__kind">${esc(c.kind)}${c.verified ? '' : ' · <strong>Not confirmed</strong>'}</p>
        ${c.alert ? `<p class="nav-card__alert">${icon('triangle-alert', { size: 16 })}${esc(c.alert)}</p>` : ''}
        ${loc?.street ? `<p class="nav-card__loc">${icon('map-pin', { size: 16 })}${esc(loc.street)}, ${esc(loc.city || '')}${c.locations.length > 1 ? ` and ${c.locations.length - 1} more` : ''}</p>` : ''}
        <div class="nav-card__actions">
          ${primary ? `<a class="btn btn--primary btn--sm" href="${telHref(primary.number)}">${icon('phone', { size: 16 })}${esc(primary.label === 'Call' ? `Call ${primary.number}` : `${primary.label}: ${primary.number}`)}</a>` : ''}
          <button class="btn btn--sm" type="button" data-listing="${esc(c.id)}">Details</button>
        </div>
      </li>`;
  }

  async function send(text) {
    const message = text.trim();
    if (!message || busy) return;
    busy = true;
    $('[data-send]').disabled = true;
    bubble('user', `<p>${esc(message)}</p>`);
    const pending = bubble('bot', '<p class="nav-msg__typing">Looking through the directory…</p>');

    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), NAVIGATOR.timeoutMs);
      const res = await fetchImpl(NAVIGATOR.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${NAVIGATOR.anonKey}`, apikey: NAVIGATOR.anonKey },
        body: JSON.stringify({ message, history }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'unavailable');

      history.push({ role: 'user', content: message }, { role: 'assistant', content: data.reply });
      history = history.slice(-12);

      pending.classList.toggle('nav-msg--urgent', Boolean(data.urgent));
      pending.innerHTML = `
        ${data.urgent === 'emergency' ? `<a class="btn btn--danger btn--lg nav-msg__911" href="tel:911">${icon('phone', { size: 18 })}Call 911</a>` : ''}
        <p>${esc(data.reply)}</p>
        ${data.resources?.length ? `<ul class="nav-cards">${data.resources.map((c) => cardHtml(c, data.urgent)).join('')}</ul>` : ''}`;
    } catch (err) {
      pending.innerHTML = `<p>${esc(err.message && err.message !== 'unavailable' && err.name !== 'AbortError'
        ? err.message
        : 'Sorry — the navigator isn’t available right now. You can still search the directory, or dial 211 for help finding services, any time.')}</p>`;
    } finally {
      busy = false;
      $('[data-send]').disabled = false;
      $('[data-input]').focus();
    }
  }

  dialog.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('[data-input]');
    const text = input.value;
    input.value = '';
    send(text);
  });
  dialog.addEventListener('keydown', (e) => {
    // Enter sends; Shift+Enter adds a new line.
    if (e.key === 'Enter' && !e.shiftKey && e.target.matches('[data-input]')) {
      e.preventDefault();
      $('[data-form]').requestSubmit();
    }
  });
  dialog.addEventListener('click', (e) => {
    const ex = e.target.closest('[data-example]');
    if (ex) return send(ex.dataset.example);
    const listing = e.target.closest('[data-listing]');
    if (listing) { dialog.close(); return onOpenListing(listing.dataset.listing); }
    if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => { history = []; dialog.innerHTML = ''; });

  return {
    open(prefill = '') {
      history = [];
      shell();
      dialog.showModal();
      const input = $('[data-input]');
      if (prefill) input.value = prefill;
      input.focus();
    },
    send, // exposed for tests
    available: true,
  };
}
