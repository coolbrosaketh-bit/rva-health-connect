/**
 * Read-aloud buttons, using the browser's built-in speech (speechSynthesis).
 *
 * Privacy: some browsers offer cloud voices that send the text to a server.
 * This only ever uses voices that run on the device (`localService`), so the
 * navigator's promise holds: nothing leaves the browser. If there's no
 * on-device voice for a language, its read-aloud buttons stay hidden.
 *
 * Buttons are rendered `hidden` with `data-speak-lang`; `sync()` reveals the
 * ones the device can speak. Everything is guarded: no speech support means
 * no buttons, never an error.
 */
import { speechLang } from '../lib/speech.js';

const VOLUME = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></svg>';
const STOP = '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';

const LABELS = {
  en: { read: 'Read aloud', stop: 'Stop reading' },
  es: { read: 'Leer en voz alta', stop: 'Dejar de leer' },
};

/** The best on-device voice for a language, or null. Never a network voice. */
export function pickVoice(voices, lang) {
  const tag = speechLang(lang).toLowerCase();
  const base = tag.slice(0, 2);
  const local = (voices || []).filter((v) => v && v.localService && typeof v.lang === 'string');
  const norm = (v) => v.lang.toLowerCase().replace('_', '-');
  return local.find((v) => norm(v) === tag && v.default)
    || local.find((v) => norm(v) === tag)
    || local.find((v) => norm(v).startsWith(`${base}-`) || norm(v) === base)
    || null;
}

export function speakButton(lang = 'en', extraClass = '') {
  const l = LABELS[lang] || LABELS.en;
  return `<button class="btn btn--quiet speak-btn ${extraClass}" type="button" data-speak data-speak-lang="${lang}" aria-pressed="false" hidden>${VOLUME}<span>${l.read}</span></button>`;
}

export function createSpeaker(win = globalThis) {
  const synth = win && win.speechSynthesis;
  const Utterance = win && win.SpeechSynthesisUtterance;
  const supported = Boolean(synth && Utterance);
  let voices = [];
  let activeButton = null;
  let runId = 0;
  const roots = new Set();

  const loadVoices = () => { try { voices = synth.getVoices() || []; } catch { voices = []; } };

  function setButton(btn, speaking) {
    if (!btn) return;
    const l = LABELS[btn.dataset.speakLang] || LABELS.en;
    btn.setAttribute('aria-pressed', String(speaking));
    btn.innerHTML = `${speaking ? STOP : VOLUME}<span>${speaking ? l.stop : l.read}</span>`;
  }

  function stop() {
    runId += 1;
    if (supported) { try { synth.cancel(); } catch { /* ignore */ } }
    setButton(activeButton, false);
    activeButton = null;
  }

  /** Reveal the read-aloud buttons inside `root` whose language has an on-device voice. */
  function sync(root) {
    if (!root) return;
    roots.add(root);
    root.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.hidden = !(supported && pickVoice(voices, btn.dataset.speakLang));
    });
  }

  /** Reads `lines` aloud, or stops if this button is already reading. */
  function toggle(btn, lines, lang = 'en') {
    if (!supported) return false;
    if (activeButton === btn) { stop(); return false; }
    stop();
    const voice = pickVoice(voices, lang);
    if (!voice || !lines.length) return false;
    const id = runId;
    activeButton = btn;
    setButton(btn, true);
    lines.forEach((text, i) => {
      const u = new Utterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.95;
      if (i === lines.length - 1) {
        u.onend = () => { if (id === runId) { setButton(activeButton, false); activeButton = null; } };
      }
      u.onerror = () => { if (id === runId) { setButton(activeButton, false); activeButton = null; } };
      synth.speak(u);
    });
    return true;
  }

  if (supported) {
    loadVoices();
    try {
      synth.addEventListener?.('voiceschanged', () => { loadVoices(); roots.forEach(sync); });
    } catch { /* older engines: voices are already loaded or never will be */ }
    // Don't keep talking after the visitor leaves.
    try { win.addEventListener?.('pagehide', stop); } catch { /* ignore */ }
  }

  return { supported, sync, toggle, stop, get voices() { return voices; } };
}
