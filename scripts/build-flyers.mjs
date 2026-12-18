#!/usr/bin/env node
/**
 * Writes the QR codes printed on flyers (flyers/qr/*.svg).
 *
 * Each code opens the live directory filtered to one kind of help, so a
 * printed flyer always leads to the current list. They're made here, ahead of
 * time, so the flyer page needs no QR library and prints with no network.
 * `npm test` fails if a code is missing or out of date: run
 * `npm run build:flyers` after changing categories or the site address.
 *
 *   node scripts/build-flyers.mjs           write flyers/qr/*.svg
 *   node scripts/build-flyers.mjs --check   exit 1 if any are out of date
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import QRCode from 'qrcode';
import { CATEGORIES } from '../assets/js/data/taxonomy.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://coolbrosaketh-bit.github.io/rva-health-connect/';
export const QR_DIR = join(root, 'flyers', 'qr');

/** The address each flyer's code opens. */
export const flyerUrl = (cat) => (cat === 'all' ? `${SITE}#find` : `${SITE}?cat=${cat}#find`);
export const flyerIds = () => [...CATEGORIES.map((c) => c.id), 'all'];

export async function qrSvg(url) {
  // Medium error correction survives a crease or a smudge; quiet zone of 2 modules.
  const svg = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, color: { dark: '#000000', light: '#ffffff' } });
  return `${svg.trim()}\n`;
}

async function main() {
  const check = process.argv.includes('--check');
  await mkdir(QR_DIR, { recursive: true });
  let stale = 0;
  for (const id of flyerIds()) {
    const file = join(QR_DIR, `${id}.svg`);
    const next = await qrSvg(flyerUrl(id));
    const current = await readFile(file, 'utf8').catch(() => '');
    if (current === next) continue;
    stale += 1;
    if (check) console.error(`flyers/qr/${id}.svg is out of date`);
    else await writeFile(file, next);
  }
  if (check && stale) { console.error('Run: npm run build:flyers'); process.exit(1); }
  console.log(check ? 'Flyer QR codes are up to date.' : `Flyer QR codes: ${flyerIds().length} checked, ${stale} written.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
