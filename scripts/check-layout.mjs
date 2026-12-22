#!/usr/bin/env node
/**
 * Layout guard: opens the site in a real browser (Chromium via Playwright) at
 * phone, tablet and desktop widths and reports anything that makes the page
 * wider than the screen, plus header problems people would feel on a phone:
 * buttons off-screen or overlapping, buttons with no accessible name, and
 * touch targets under 44 px.
 *
 *   node scripts/check-layout.mjs            # all pages, all widths
 *   node scripts/check-layout.mjs --json     # machine-readable
 *
 * Playwright isn't a project dependency (the site ships no packages). The
 * script finds it if it's installed globally and exits with code 2 if not, so
 * the test that wraps it can skip on machines without a browser.
 *
 * Every request off this machine (map tiles, other sites) is blocked, so the
 * result doesn't depend on the network.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const WIDTHS = [320, 360, 375, 390, 414, 480, 600, 700, 820, 960, 1024, 1180, 1280, 1440];
export const PAGES = ['', '?lang=es', 'about/', 'benefits/', 'flyers/', 'lab/'];
const PHONE_MAX = 640;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain',
};

/** Loads Playwright from wherever it's installed, or returns null. */
export function loadPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    return null;
  }
}

/** A tiny static file server for the repo, on a random local port. */
export async function serveRepo() {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = normalize(join(ROOT, path));
      if (!file.startsWith(ROOT)) throw new Error('outside');
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

/** Runs in the page: finds overflow and header problems. Must be self-contained. */
function inspect({ phoneMax }) {
  const vw = document.documentElement.clientWidth;
  const problems = [];
  const label = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += `#${el.id}`;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    if (cls.length) s += `.${cls.join('.')}`;
    return s;
  };
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  // 1. The page must not scroll sideways.
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) {
    // Name the widest offenders that aren't inside something that clips them.
    const clipped = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p);
        if (/(hidden|auto|scroll|clip)/.test(o.overflowX)) return true;
      }
      return false;
    };
    const offenders = [...document.body.querySelectorAll('*')]
      .filter((el) => visible(el) && el.getBoundingClientRect().right > vw + 1 && !clipped(el))
      .map((el) => ({ el: label(el), right: Math.round(el.getBoundingClientRect().right) }))
      .sort((a, b) => b.right - a.right)
      .slice(0, 4);
    problems.push({ kind: 'horizontal-scroll', detail: `page is ${sw}px wide on a ${vw}px screen`, offenders });
  }

  // 2. Header controls: on screen, not overlapping, named, and big enough to tap.
  const header = document.querySelector('.site-header');
  if (header) {
    const controls = [header.querySelector('.brand'), ...header.querySelectorAll('.nav-toggle, .header-actions .btn')]
      .filter((el) => el && visible(el));
    const rects = controls.map((el) => ({ el, r: el.getBoundingClientRect() }));
    for (const { el, r } of rects) {
      if (r.left < -1 || r.right > vw + 1) problems.push({ kind: 'header-offscreen', detail: `${label(el)} spans ${Math.round(r.left)}–${Math.round(r.right)}px` });
      if (el.matches('button')) {
        const name = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!name) problems.push({ kind: 'header-unnamed', detail: `${label(el)} has no accessible name` });
        if (vw <= phoneMax && (r.width < 43.5 || r.height < 43.5)) problems.push({ kind: 'header-tap-size', detail: `${label(el)} is ${Math.round(r.width)}×${Math.round(r.height)}px` });
      }
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i].r; const b = rects[j].r;
        const overlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const vOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlap > 1 && vOverlap > 1) problems.push({ kind: 'header-overlap', detail: `${label(rects[i].el)} overlaps ${label(rects[j].el)} by ${Math.round(overlap)}px` });
      }
    }
    // The brand name must not be cut off or spill past its box.
    const name = header.querySelector('.brand__name');
    if (name && visible(name) && name.scrollWidth > name.clientWidth + 1) problems.push({ kind: 'header-brand-clipped', detail: `brand name needs ${name.scrollWidth}px, has ${name.clientWidth}px` });
    // Inline section links (desktop) must not run into the brand or the actions.
    const brandEl = header.querySelector('.brand');
    const navEl = header.querySelector('.site-nav');
    if (brandEl && navEl && visible(navEl) && getComputedStyle(navEl).position !== 'absolute') {
      const br = brandEl.getBoundingClientRect(); const nl = navEl.getBoundingClientRect();
      if (br.right > nl.left + 1) problems.push({ kind: 'header-overlap', detail: `brand ends at ${Math.round(br.right)}px, section links start at ${Math.round(nl.left)}px` });
    }
    const nav = header.querySelector('.site-nav');
    const actions = header.querySelector('.header-actions');
    if (nav && actions && visible(nav) && getComputedStyle(nav).position !== 'absolute') {
      const n = nav.getBoundingClientRect(); const a = actions.getBoundingClientRect();
      if (n.right > a.left + 1) problems.push({ kind: 'header-overlap', detail: `section links end at ${Math.round(n.right)}px, actions start at ${Math.round(a.left)}px` });
    }
  }
  return { width: vw, problems };
}

/** Checks every page at every width. Returns [{ page, width, problems }]. */
export async function checkLayout({ widths = WIDTHS, pages = PAGES, chromium } = {}) {
  const pw = chromium ? { chromium } : loadPlaywright();
  if (!pw) throw Object.assign(new Error('Playwright is not installed'), { code: 'NO_PLAYWRIGHT' });
  const { server, base } = await serveRepo();
  const browser = await pw.chromium.launch();
  const results = [];
  try {
    for (const page of pages) {
      for (const width of widths) {
        const ctx = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
        await ctx.route('**/*', (route) => (route.request().url().startsWith(base) ? route.continue() : route.abort()));
        const tab = await ctx.newPage();
        const errors = [];
        tab.on('pageerror', (e) => errors.push(e.message));
        await tab.goto(base + page, { waitUntil: 'load' });
        await tab.waitForTimeout(400);
        const res = await tab.evaluate(inspect, { phoneMax: PHONE_MAX });
        for (const message of errors) res.problems.push({ kind: 'script-error', detail: message });
        // On phones, also open the menu and check the panel fits.
        const toggle = tab.locator('.site-header .nav-toggle');
        if (width <= 1180 && (await toggle.count()) && (await toggle.isVisible())) {
          await toggle.click();
          const panel = await tab.evaluate(() => {
            const nav = document.querySelector('#site-nav');
            if (!nav) return null;
            const r = nav.getBoundingClientRect();
            return { open: getComputedStyle(nav).display !== 'none', left: r.left, right: r.right, vw: document.documentElement.clientWidth, expanded: document.querySelector('.nav-toggle')?.getAttribute('aria-expanded') };
          });
          if (panel && (!panel.open || panel.expanded !== 'true')) res.problems.push({ kind: 'menu', detail: 'Menu button did not open the section links' });
          if (panel && panel.open && (panel.left < -1 || panel.right > panel.vw + 1)) res.problems.push({ kind: 'menu', detail: `menu panel spans ${Math.round(panel.left)}–${Math.round(panel.right)}px` });
        }
        results.push({ page: page || '/', width, problems: res.problems });
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = process.argv.includes('--json');
  try {
    const results = await checkLayout();
    const bad = results.filter((r) => r.problems.length);
    if (json) console.log(JSON.stringify(results, null, 2));
    else {
      for (const r of results) console.log(`${r.problems.length ? '✗' : '✓'} ${r.page.padEnd(10)} ${String(r.width).padStart(4)}px${r.problems.map((p) => `\n    ${p.kind}: ${p.detail}${p.offenders ? ` (${p.offenders.map((o) => `${o.el} → ${o.right}px`).join(', ')})` : ''}`).join('')}`);
      console.log(bad.length ? `\n${bad.length} of ${results.length} checks have problems.` : `\nAll ${results.length} checks pass.`);
    }
    process.exit(bad.length ? 1 : 0);
  } catch (err) {
    console.error(err.code === 'NO_PLAYWRIGHT' ? 'Playwright is not installed; skipping the layout check.' : err);
    process.exit(err.code === 'NO_PLAYWRIGHT' ? 2 : 1);
  }
}
