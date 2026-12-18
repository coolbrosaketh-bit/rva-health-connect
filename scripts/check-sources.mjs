#!/usr/bin/env node
/**
 * Monthly freshness check: re-reads every page each listing was verified against
 * and flags what a person should look at. It never edits a listing — a human
 * re-verifies and updates resources.js.
 *
 * For each source page it records a small fingerprint: HTTP status and the set
 * of phone numbers on the page (not the whole page, which changes for harmless
 * reasons like dates and ads). It reports:
 *   - broken:  the page is gone or erroring (404, 500, timeout)
 *   - phone:   none of a listing's phone numbers appear on any of its HTML sources
 *   - changed: the phone numbers on a page differ from last month's snapshot
 *   - stale:   the listing's checked date is more than 90 days old
 *
 *   node scripts/check-sources.mjs                         print the report
 *   node scripts/check-sources.mjs --out report.md --update-snapshots
 *
 * Runs monthly on GitHub Actions (.github/workflows/freshness.yml), which opens
 * an issue when something needs a look.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { RESOURCES } from '../assets/js/data/resources.js';

const here = dirname(fileURLToPath(import.meta.url));
const SNAPSHOTS = join(here, '..', 'data', 'source-snapshots.json');
const STALE_DAYS = 90;
const UA = 'RVA-Health-Connect-freshness-check/1.0 (+https://github.com/coolbrosaketh-bit/rva-health-connect)';

/** 10-digit US numbers in text, normalized. 988/211-style short numbers are ignored. */
export function phonesIn(text) {
  const out = new Set();
  const re = /(?:\+?1[\s.-]*)?\(?(\d{3})\)?[\s.-]*(\d{3})[\s.-]*(\d{4})(?!\d)/g;
  let m;
  while ((m = re.exec(text))) out.add(`${m[1]}${m[2]}${m[3]}`);
  return out;
}

/** A listing's own phone numbers, normalized the same way. */
export function listingPhones(r) {
  const raw = [r.phone, ...(r.phones || []).map((p) => p.number), ...(r.locations || []).map((l) => l.phone)].filter(Boolean);
  const out = new Set();
  for (const p of raw) for (const n of phonesIn(p)) out.add(n);
  return out;
}

export function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<a[^>]+href="tel:([^"]+)"/gi, ' $1 ') // keep tel: links, which often hold the number
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ');
}

export async function fetchPage(url, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(url, { redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,application/pdf;q=0.9,*/*;q=0.5' }, signal: AbortSignal.timeout(20000) });
    const type = res.headers.get('content-type') || '';
    const isHtml = type.includes('html');
    const text = isHtml ? htmlToText(await res.text()) : '';
    return { url, status: res.status, ok: res.ok, html: isHtml, phones: [...phonesIn(text)].sort() };
  } catch (err) {
    return { url, status: 0, ok: false, html: false, phones: [], error: String(err.name === 'TimeoutError' ? 'timed out' : err.message || err).slice(0, 120) };
  }
}

const daysSince = (iso, now) => Math.floor((now - new Date(`${iso}T12:00:00Z`)) / 86400000);

/** Checks every listing. `fetchImpl` and `now` are injectable for tests. */
export async function checkAll(resources, snapshots = {}, { fetchImpl = fetch, now = new Date(), concurrency = 4 } = {}) {
  const urls = [...new Set(resources.flatMap((r) => [...(r.verification?.sources || []).map((s) => s.url), r.website].filter(Boolean)))];
  const pages = new Map();
  let i = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (i < urls.length) { const url = urls[i++]; pages.set(url, await fetchPage(url, fetchImpl)); }
  }));

  const findings = [];
  for (const r of resources) {
    const sources = (r.verification?.sources || []).map((s) => s.url);
    const mine = listingPhones(r);
    for (const url of [...sources, r.website].filter(Boolean)) {
      const p = pages.get(url);
      if (!p.ok) findings.push({ id: r.id, name: r.name, type: 'broken', url, detail: p.error || `HTTP ${p.status}` });
      const prev = snapshots[url];
      if (p.ok && p.html && prev && prev.phones && JSON.stringify(prev.phones) !== JSON.stringify(p.phones)) {
        const added = p.phones.filter((n) => !prev.phones.includes(n));
        const removed = prev.phones.filter((n) => !p.phones.includes(n));
        if (added.length || removed.length) findings.push({ id: r.id, name: r.name, type: 'changed', url, detail: `phone numbers on the page changed (added ${added.join(', ') || 'none'}; removed ${removed.join(', ') || 'none'})` });
      }
    }
    const htmlPages = [...sources, r.website].filter(Boolean).map((u) => pages.get(u)).filter((p) => p.ok && p.html);
    if (mine.size && htmlPages.length && ![...mine].some((n) => htmlPages.some((p) => p.phones.includes(n)))) {
      findings.push({ id: r.id, name: r.name, type: 'phone', url: null, detail: `none of this listing’s numbers (${[...mine].join(', ')}) appear on its web sources` });
    }
    const age = r.verification?.checked ? daysSince(r.verification.checked, now) : Infinity;
    if (age > STALE_DAYS) findings.push({ id: r.id, name: r.name, type: 'stale', url: null, detail: `last checked ${age} days ago` });
  }
  const nextSnapshots = Object.fromEntries([...pages].map(([url, p]) => [url, { status: p.status, phones: p.ok && p.html ? p.phones : (snapshots[url]?.phones ?? null), checked: now.toISOString().slice(0, 10) }]));
  return { findings, pages: pages.size, nextSnapshots };
}

const LABELS = { broken: 'Source page broken', phone: 'Phone number not found on sources', changed: 'Phone numbers changed on a source page', stale: 'Not re-checked in 90+ days' };

export function report(findings, { pages, date }) {
  if (!findings.length) return `# Listing freshness check — ${date}\n\nAll ${pages} source pages loaded and nothing needs a look.\n`;
  const byType = (t) => findings.filter((f) => f.type === t);
  let md = `# Listing freshness check — ${date}\n\nChecked ${pages} source pages. These need a person to re-verify against the organization’s own site, a government directory or 211 Virginia, then update \`assets/js/data/resources.js\` (and its \`verification.checked\` date). Automated checks can be wrong: a flag is a reason to look, not a correction.\n`;
  for (const t of ['broken', 'phone', 'changed', 'stale']) {
    const list = byType(t);
    if (!list.length) continue;
    md += `\n## ${LABELS[t]} (${list.length})\n\n` + list.map((f) => `- [ ] **${f.name}** (\`${f.id}\`): ${f.detail}${f.url ? ` — ${f.url}` : ''}`).join('\n') + '\n';
  }
  return md;
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  const snapshots = JSON.parse(await readFile(SNAPSHOTS, 'utf8').catch(() => '{}'));
  const now = new Date();
  const { findings, pages, nextSnapshots } = await checkAll(RESOURCES, snapshots, { now });
  const md = report(findings, { pages, date: now.toISOString().slice(0, 10) });
  if (outIdx > -1) await writeFile(args[outIdx + 1], md); else process.stdout.write(md);
  if (args.includes('--update-snapshots')) await writeFile(SNAPSHOTS, JSON.stringify(nextSnapshots, null, 1) + '\n');
  // Exit 0 either way; the workflow decides whether to open an issue.
  console.error(`${findings.length} finding(s) across ${pages} pages`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
