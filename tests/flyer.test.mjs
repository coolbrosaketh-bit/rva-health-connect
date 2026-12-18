// Flyers: only confirmed listings, word for word, and QR codes that really scan
// to the right page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import jsQR from 'jsqr';
import { RESOURCES } from '../assets/js/data/resources.js';
import { CATEGORIES } from '../assets/js/data/taxonomy.js';
import { flyerModel, shortUrl, FLYER_KINDS, FLYER_TITLES } from '../assets/js/lib/flyer.js';
import { flyerIds, flyerUrl, qrSvg, QR_DIR, SITE } from '../scripts/build-flyers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('every kind of help has a flyer title in English and Spanish', () => {
  for (const k of FLYER_KINDS) {
    assert.ok(FLYER_TITLES[k.id]?.en && FLYER_TITLES[k.id]?.es, k.id);
  }
  assert.equal(FLYER_KINDS.length, CATEGORIES.length + 1);
});

test('flyers carry only confirmed listings of that kind', () => {
  for (const { id } of FLYER_KINDS) {
    const m = flyerModel(RESOURCES, id);
    assert.ok(m.entries.length > 0, `${id} flyer is empty`);
    for (const e of m.entries) {
      const r = RESOURCES.find((x) => x.id === e.id);
      assert.equal(r.verification.status, 'confirmed', e.id);
      if (id !== 'all') assert.ok(r.categories.includes(id), `${e.id} on the ${id} flyer`);
    }
  }
  assert.ok(!flyerModel(RESOURCES, 'all').entries.some((e) => e.id === 'st-josephs-outreach'));
});

test('every printed fact is copied word for word from the listing', () => {
  for (const e of flyerModel(RESOURCES, 'all').entries) {
    const r = RESOURCES.find((x) => x.id === e.id);
    assert.equal(e.name, r.name);
    assert.equal(e.phone, r.phone || null);
    assert.equal(e.who, r.eligibility?.[0] || '');
    for (const p of e.places) {
      const loc = r.locations.find((l) => [l.street, l.city].filter(Boolean).join(', ') === p.address);
      assert.ok(loc, `${e.id}: address "${p.address}" not in listing`);
      for (const h of p.hours) assert.ok(loc.hours.includes(h), `${e.id}: hours "${h}"`);
    }
    for (const u of e.urgentPhones) assert.ok(r.phones.some((p) => p.number === u.number && p.label === u.label), e.id);
  }
});

test('in-person places come first, and the check dates span the listings', () => {
  const m = flyerModel(RESOURCES, 'mental');
  const firstOnline = m.entries.findIndex((e) => !e.places.length);
  assert.ok(m.entries.slice(firstOnline).every((e) => !e.places.length), 'places with addresses come first');
  const dates = m.entries.map((e) => RESOURCES.find((r) => r.id === e.id).verification.checked).sort();
  assert.equal(m.checkedFrom, dates[0]);
  assert.equal(m.checkedTo, dates.at(-1));
  assert.ok(m.tabs.length <= 8 && m.tabs.every((t) => t.phone));
});

test('an unknown kind falls back safely', () => {
  assert.equal(flyerModel(RESOURCES, '<script>').kind, 'medical');
  assert.equal(shortUrl('https://www.vhcf.org/looking-for-help/dental-care/'), 'vhcf.org/looking-for-help/dental-care');
  assert.equal(shortUrl('not a url'), '');
});

/** Rasterizes the qrcode package's SVG (rows of horizontal runs) and decodes it with jsQR. */
function decodeSvg(svg, scale = 8) {
  const size = Number(svg.match(/viewBox="0 0 (\d+) \d+"/)[1]);
  const d = svg.match(/<path stroke="#000000" d="([^"]+)"/)[1];
  const grid = Array.from({ length: size }, () => new Array(size).fill(false));
  let x = 0;
  let y = 0;
  for (const [, cmd, a, b] of d.matchAll(/([Mmh])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?/g)) {
    if (cmd === 'M') { x = Number(a); y = Number(b); } else if (cmd === 'm') { x += Number(a); y += Number(b); } else {
      for (let i = 0; i < Number(a); i += 1) grid[Math.floor(y)][x + i] = true;
      x += Number(a);
    }
  }
  const w = size * scale;
  const data = new Uint8ClampedArray(w * w * 4);
  for (let py = 0; py < w; py += 1) {
    for (let px = 0; px < w; px += 1) {
      const v = grid[Math.floor(py / scale)][Math.floor(px / scale)] ? 0 : 255;
      data.set([v, v, v, 255], (py * w + px) * 4);
    }
  }
  return jsQR(data, w, w)?.data ?? null;
}

test('every flyer QR code is current and scans to its filtered list on the live site', async () => {
  for (const id of flyerIds()) {
    const file = await readFile(join(QR_DIR, `${id}.svg`), 'utf8');
    assert.equal(file, await qrSvg(flyerUrl(id)), `flyers/qr/${id}.svg is out of date (npm run build:flyers)`);
    const decoded = decodeSvg(file);
    assert.equal(decoded, flyerUrl(id), `${id} QR scans to ${decoded}`);
    assert.ok(decoded.startsWith(SITE));
  }
  assert.equal(flyerUrl('dental'), `${SITE}?cat=dental#find`);
});

test('the flyer page points at the files it needs', async () => {
  const html = await readFile(join(root, 'flyers', 'index.html'), 'utf8');
  for (const ref of ['../assets/css/tokens.css', 'flyers.css', 'flyers.js']) assert.ok(html.includes(`"${ref}"`), ref);
  const home = await readFile(join(root, 'index.html'), 'utf8');
  assert.ok(home.includes('href="flyers/"'), 'homepage links to the flyer maker');
});
