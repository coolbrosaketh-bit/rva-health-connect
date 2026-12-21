// Layout and map-error guard.
//
// The browser part opens every page in Chromium at 14 widths (320 px to
// 1440 px) and fails on sideways scrolling, header buttons that are off-screen,
// overlapping, unnamed or under 44 px on phones, a Menu that doesn't open, and
// any script error (which is how the Leaflet "getCenter" bug showed up).
// It needs Playwright and a browser, which the project doesn't install, so it
// skips where they're missing (for example in GitHub Actions) and runs on the
// builder's machine before every push.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLayout, loadPlaywright, WIDTHS, PAGES } from '../scripts/check-layout.mjs';

const pw = loadPlaywright();
let browserOk = false;
if (pw) {
  try {
    const b = await pw.chromium.launch();
    await b.close();
    browserOk = true;
  } catch { /* no browser binary */ }
}

test('every page fits the screen at every width, with a usable header and no script errors', { skip: browserOk ? false : 'Playwright or Chromium not installed', timeout: 300_000 }, async () => {
  const results = await checkLayout();
  assert.equal(results.length, WIDTHS.length * PAGES.length);
  const bad = results.filter((r) => r.problems.length).map((r) => `${r.page} @ ${r.width}px: ${r.problems.map((p) => `${p.kind} (${p.detail})`).join('; ')}`);
  assert.deepEqual(bad, []);
});

test('the checked widths include small phones, the common iPhone width and the narrow-desktop band', () => {
  for (const w of [320, 360, 390, 1024]) assert.ok(WIDTHS.includes(w), `${w}px is checked`);
  assert.ok(PAGES.includes(''), 'the home page is checked');
});

test('header buttons hide their words visually, never with display:none, so they keep an accessible name', () => {
  const css = readFileSync(new URL('../assets/css/base.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.header-actions\s+\.btn__text\s*\{\s*display:\s*none/);
  assert.doesNotMatch(css, /\.nav-toggle__text\s*\{\s*display:\s*none/);
  assert.match(css, /\.header-actions \.btn__text \{[^}]*clip: rect\(0 0 0 0\)/);
});

test('map: a tile layer is removed from the map before its listeners are cleared', () => {
  // Leaflet unbinds a layer's map events in a one-time "remove" listener on the
  // layer. Calling off() first deletes it, and the removed layer then throws
  // "Cannot read properties of null (reading 'getCenter')" on the next zoom.
  const src = readFileSync(new URL('../assets/js/map/map.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function useProvider'), src.indexOf('/* Markers */'));
  const removeAt = body.indexOf('map.removeLayer(tileLayer)');
  const offAt = body.indexOf('tileLayer.off()');
  assert.ok(removeAt > 0 && offAt > 0, 'both calls are present');
  assert.ok(removeAt < offAt, 'removeLayer comes before off()');
  assert.doesNotMatch(body, /\.off\(\);\s*\n\s*useProvider/, 'giveUp no longer clears listeners before swapping');
});
