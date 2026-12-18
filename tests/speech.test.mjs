// Read aloud: clear phone numbers and hours, words only from the data, and
// never a network voice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RESOURCES } from '../assets/js/data/resources.js';
import { spokenPhone, spokenText, spokenHours, listingScript, navigatorScript, speechLang } from '../assets/js/lib/speech.js';
import { pickVoice, createSpeaker, speakButton } from '../assets/js/ui/speak.js';
import { navigate } from '../assets/js/lib/navigator/index.js';

test('phone numbers are spelled out digit by digit', () => {
  assert.equal(spokenPhone('(804) 358-6343'), '8 0 4, 3 5 8, 6 3 4 3');
  assert.equal(spokenPhone('1-855-242-8282'), '1, 8 5 5, 2 4 2, 8 2 8 2');
  assert.equal(spokenPhone('988'), '9 8 8');
  assert.equal(spokenText('Call (804) 545-1920 or 911 now.'), 'Call 8 0 4, 5 4 5, 1 9 2 0 or 9 1 1 now.');
  assert.equal(spokenText('Income under 138% in ZIP 23224.'), 'Income under 138% in ZIP 23224.');
});

test('hours are expanded into words', () => {
  assert.equal(spokenHours('Medical: Mon–Thu 9 a.m.–5 p.m., Fri 9 a.m.–noon'), 'Medical: Monday to Thursday, 9 a.m. to 5 p.m.; Friday, 9 a.m. to noon');
  assert.equal(spokenHours('Mon 8:30 a.m.–7:30 p.m., Tue–Thu 8:30 a.m.–5 p.m.'), 'Monday, 8:30 a.m. to 7:30 p.m.; Tuesday to Thursday, 8:30 a.m. to 5 p.m.');
  assert.equal(spokenHours('Crisis line: 24 hours, every day'), 'Crisis line: 24 hours, every day');
});

test('every listing reads without raw phone digits, abbreviations or empty lines', () => {
  for (const r of RESOURCES) {
    const lines = listingScript(r);
    assert.equal(lines[0], spokenText(r.name.endsWith('.') ? r.name : `${r.name}.`), r.id);
    for (const line of lines) {
      assert.ok(line.trim().length > 1, `${r.id}: empty line`);
      assert.ok(!/\d{3}\)?[-. ]\d{3}[-. ]\d{4}/.test(line), `${r.id}: unspelled phone in "${line}"`);
      assert.ok(!/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/.test(line), `${r.id}: day abbreviation in "${line}"`);
      assert.ok(!/undefined|null|\[object/.test(line), `${r.id}: "${line}"`);
    }
    assert.equal(lines.at(-1), 'Hours and rules can change. Call before you go.');
    if (r.phone) assert.ok(lines.some((l) => l.includes(spokenPhone(r.phone))), `${r.id}: main phone not read`);
  }
});

test('unconfirmed listings say so before anything else', () => {
  const r = RESOURCES.find((x) => x.verification.status === 'unconfirmed');
  assert.ok(r, 'expected one unconfirmed listing in the data');
  assert.match(listingScript(r)[1], /^Not confirmed\./);
});

test('an emergency answer reads the 911 message, in Spanish too', () => {
  const en = navigatorScript(navigate('I have chest pain', RESOURCES));
  assert.match(en[0], /Call 9 1 1 now/);
  const es = navigatorScript(navigate('tengo dolor de pecho', RESOURCES));
  assert.match(es[0], /Llame al 9 1 1/);
});

test('a normal answer reads each match with why it fits and what isn’t verified', () => {
  const result = navigate('I need a dentist and I have no insurance', RESOURCES);
  assert.equal(result.type, 'results');
  const lines = navigatorScript(result);
  for (const item of result.results.slice(0, 6)) assert.ok(lines.includes(spokenText(`${item.resource.name}.`)), item.resource.id);
  assert.ok(lines.some((l) => /Why it matches/.test(l)));
});

test('only on-device voices are ever chosen', () => {
  const voices = [
    { name: 'Cloud US', lang: 'en-US', localService: false, default: true },
    { name: 'Device UK', lang: 'en-GB', localService: true },
    { name: 'Device US', lang: 'en_US', localService: true },
    { name: 'Cloud ES', lang: 'es-US', localService: false },
  ];
  assert.equal(pickVoice(voices, 'en').name, 'Device US');
  assert.equal(pickVoice(voices, 'es'), null, 'no on-device Spanish voice → no Spanish button');
  assert.equal(pickVoice([voices[1]], 'en').name, 'Device UK');
  assert.equal(pickVoice(undefined, 'en'), null);
  assert.equal(speechLang('es'), 'es-US');
});

test('without speech support, buttons stay hidden and nothing throws', () => {
  const s = createSpeaker({});
  assert.equal(s.supported, false);
  const btn = { hidden: true, dataset: { speakLang: 'en' } };
  assert.doesNotThrow(() => s.sync({ querySelectorAll: () => [btn] }));
  assert.equal(btn.hidden, true);
  assert.equal(s.toggle(btn, ['hi']), false);
  assert.doesNotThrow(() => s.stop());
  assert.match(speakButton('es'), /hidden/);
  assert.match(speakButton('es'), /Leer en voz alta/);
});

test('reads line by line with the device voice, and a second press stops', () => {
  const spoken = [];
  let cancelled = 0;
  const voice = { name: 'Device US', lang: 'en-US', localService: true };
  const win = {
    speechSynthesis: { getVoices: () => [voice], speak: (u) => spoken.push(u), cancel: () => { cancelled += 1; }, addEventListener() {} },
    SpeechSynthesisUtterance: function U(text) { this.text = text; },
    addEventListener() {},
  };
  const s = createSpeaker(win);
  const btn = { hidden: true, dataset: { speakLang: 'en' }, innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  s.sync({ querySelectorAll: () => [btn] });
  assert.equal(btn.hidden, false);
  assert.equal(s.toggle(btn, ['One.', 'Two.']), true);
  assert.deepEqual(spoken.map((u) => u.text), ['One.', 'Two.']);
  assert.equal(spoken[0].voice, voice);
  assert.equal(btn.attrs['aria-pressed'], 'true');
  assert.match(btn.innerHTML, /Stop reading/);
  spoken.at(-1).onend();
  assert.equal(btn.attrs['aria-pressed'], 'false');
  s.toggle(btn, ['Again.']);
  s.toggle(btn, ['Again.']);
  assert.ok(cancelled >= 2);
  assert.equal(btn.attrs['aria-pressed'], 'false');
});
