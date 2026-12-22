// Locks the safety copy on the homepage so a visual redesign can restyle it
// but never drop it, hide it behind JavaScript, or change what it says.
// Text comparisons ignore markup and collapse whitespace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const pageText = text(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, ''));

function block(re, name) {
  const m = html.match(re);
  assert.ok(m, `${name} is in index.html`);
  return m[0];
}

test('the urgent strip comes before the header and links 911, 988 and 211', () => {
  const strip = block(/<aside[^>]*aria-label="Urgent help"[\s\S]*?<\/aside>/, 'urgent strip');
  for (const n of ['911', '988', '211']) assert.match(strip, new RegExp(`href="tel:${n}"`), `strip links tel:${n}`);
  assert.ok(html.indexOf('aria-label="Urgent help"') < html.indexOf('<header'), 'strip is above the header');
  assert.ok(html.indexOf('aria-label="Urgent help"') < html.indexOf('<main'), 'strip is above the main content');
  assert.doesNotMatch(strip.match(/<aside[^>]*>/)[0], /\bhidden\b/, 'strip is not hidden');
  assert.match(text(strip), /weekdays 9 to 5|weekdays 9–5|Mon–Fri/i, '211 hours are stated in the strip');
});

test('the navigator red-flag box keeps its exact English and Spanish wording, in static HTML', () => {
  const flags = block(/<div class="ask-flags"[\s\S]*?<\/div>/, 'red-flag box');
  assert.match(flags, /role="note"/);
  const t = text(flags);
  assert.ok(t.includes('Call 911 now for chest pain or pressure, trouble breathing, signs of a stroke, heavy bleeding, fainting, a seizure or poisoning. Thoughts of suicide: call or text 988.'), 'English red flags');
  assert.ok(t.includes('Llame al 911 por dolor o presión en el pecho, dificultad para respirar, señales de derrame, sangrado fuerte, desmayo, convulsiones o envenenamiento. Pensamientos de suicidio: llame o escriba al 988.'), 'Spanish red flags');
  assert.ok(t.includes('This tool looks for emergency warning signs, but it can miss them. Don’t rely on it in an emergency.'), 'fine print');
  assert.match(flags, /lang="es"/, 'Spanish text is tagged lang="es"');
  assert.doesNotMatch(flags.match(/<div class="ask-flags"[^>]*>/)[0], /\bhidden\b/, 'red-flag box is not hidden');
});

test('the urgent help section lists every crisis line with its number', () => {
  const urgent = block(/<section[^>]*id="urgent"[\s\S]*?<\/section>/, 'urgent section');
  for (const href of ['tel:911', 'tel:988', 'tel:+18048194100', 'tel:+18002221222', 'tel:211']) {
    assert.ok(urgent.includes(`href="${href}"`), `urgent section links ${href}`);
  }
  const t = text(urgent);
  assert.ok(t.includes('This directory can’t give medical advice or tell you whether something is an emergency. If you think it is, call 911.'));
  assert.ok(t.includes('A person answers Mon–Fri, 9 a.m.–5 p.m.; the online search works any time.'));
  assert.ok(t.includes('Under federal law, hospital emergency departments must screen and stabilize anyone with an emergency medical condition, whether or not they can pay.'));
});

test('211 is never described as answering at any hour', () => {
  assert.doesNotMatch(pageText, /211[^.]{0,80}(24\/7|any hour|around the clock)/i);
  assert.match(pageText, /Monday to Friday, 9 a\.m\. to 5 p\.m\./);
});

test('the no-JavaScript fallback still gives 211, 988 and 911', () => {
  const ns = block(/<noscript>[\s\S]*?<\/noscript>/, 'noscript');
  for (const n of ['911', '988', '211']) assert.ok(ns.includes(`href="tel:${n}"`));
});
