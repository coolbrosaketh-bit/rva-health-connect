#!/usr/bin/env node
/**
 * Generates data/resources.json from assets/js/data/resources.js.
 *
 * resources.js stays the file you edit (it has the comments and the field
 * reference). The JSON copy is for everything that isn't the browser: the
 * navigator's Worker, the evaluation lab and any other tool. `npm test` fails
 * if the JSON is out of date, so run `npm run build:data` after editing.
 *
 *   node scripts/build-data.mjs           write data/resources.json
 *   node scripts/build-data.mjs --check   exit 1 if the file is out of date
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { RESOURCES, DATA_REVIEWED, MEDICAID_LIMITS_2026 } from '../assets/js/data/resources.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUTPUT = join(root, 'data', 'resources.json');

export function buildData() {
  const doc = {
    $comment: 'Generated from assets/js/data/resources.js by scripts/build-data.mjs. Do not edit by hand.',
    schema: 'schema/resource.schema.json',
    dataReviewed: DATA_REVIEWED,
    count: RESOURCES.length,
    resources: RESOURCES,
    medicaidLimits2026: MEDICAID_LIMITS_2026,
  };
  return JSON.stringify(doc, null, 2) + '\n';
}

async function main() {
  const next = buildData();
  if (process.argv.includes('--check')) {
    const current = await readFile(OUTPUT, 'utf8').catch(() => '');
    if (current !== next) {
      console.error('data/resources.json is out of date. Run: npm run build:data');
      process.exit(1);
    }
    console.log('data/resources.json is up to date.');
    return;
  }
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, next);
  console.log(`Wrote ${RESOURCES.length} listings to data/resources.json`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
