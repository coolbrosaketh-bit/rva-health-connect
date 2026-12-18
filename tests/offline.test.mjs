// Offline support: the saved copy must be complete, current and checked, and
// the service worker must never change what an online visitor gets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';
import { buildManifest, renderBlock, inject, SW_PATH } from '../scripts/build-sw.mjs';
import { initOffline, canUseOffline, OFFLINE_TEXT } from '../assets/js/ui/offline.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = await buildManifest();
const swSource = await readFile(SW_PATH, 'utf8');

/* ---------- The file list ---------- */

test('sw.js lists the current files and hashes (run `npm run build:sw` if this fails)', () => {
  assert.equal(inject(swSource, renderBlock(manifest)), swSource);
});

test('every module main.js imports, directly or not, is kept for offline use', async () => {
  const seen = new Set();
  const visit = async (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    const src = await readFile(join(root, path), 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+['"](\.[^'"]+)['"]/g)) {
      await visit(posix.normalize(posix.join(posix.dirname(path), m[1])));
    }
    for (const m of src.matchAll(/import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
      await visit(posix.normalize(posix.join(posix.dirname(path), m[1])));
    }
  };
  await visit('assets/js/main.js');
  assert.ok(seen.size > 15, `only found ${seen.size} modules`);
  for (const path of seen) assert.ok(path in manifest.files, `${path} is missing from sw.js`);
});

test('every local file index.html and the web manifest point to is kept', async () => {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/<(?:link|script)\b[^>]*?(?:href|src)="([^"]+)"/g)].map((m) => m[1])
    .filter((u) => !/^(https?:|data:|#)/.test(u));
  const webManifest = JSON.parse(await readFile(join(root, 'site.webmanifest'), 'utf8'));
  refs.push(...webManifest.icons.map((i) => i.src));
  const css = await Promise.all(Object.keys(manifest.files).filter((f) => f.endsWith('.css'))
    .map(async (f) => [f, await readFile(join(root, f), 'utf8')]));
  for (const [file, text] of css) {
    for (const m of text.matchAll(/url\(['"]?(\.\.?\/[^'")]+)['"]?\)/g)) refs.push(posix.join(posix.dirname(file), m[1]));
  }
  assert.ok(refs.includes('assets/js/main.js'));
  for (const ref of refs) assert.ok(posix.normalize(ref) in manifest.files, `${ref} is missing from sw.js`);
});

test('the saved copy holds site files only: no lab, no Leaflet, nothing outside the site', () => {
  const files = Object.keys(manifest.files);
  assert.ok(files.includes('index.html'));
  for (const f of files) {
    assert.ok(!f.startsWith('lab/') && !f.startsWith('vendor/') && !f.startsWith('evals/') && !f.startsWith('supabase/'), f);
    assert.ok(!f.includes('..') && !f.startsWith('/') && !/^https?:/.test(f), f);
  }
  const total = files.length;
  assert.ok(total < 80, `${total} files is more than a cheap phone should download in the background`);
});

test('the version changes when any file changes', () => {
  const changed = { ...manifest.files, 'index.html': createHash('sha256').update('different').digest('hex') };
  const block = renderBlock({ version: 'x', files: changed });
  assert.match(block, /const VERSION = 'x';/);
  assert.throws(() => inject('no markers here', block), /GENERATED markers/);
});

/* ---------- The service worker, run in a simulated worker ---------- */

const BASE = 'https://example.org/rva-health-connect/';

function fakeCaches() {
  const stores = new Map();
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      put: async (url, res) => { store.set(String(url), res); },
      match: async (url) => store.get(typeof url === 'string' ? url : url.url)?.clone(),
    };
  };
  return {
    stores,
    open,
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    has: async (name) => stores.has(name),
  };
}

async function loadWorker({ online = true, tamper = null } = {}) {
  const listeners = {};
  const caches = fakeCaches();
  const calls = { skipWaiting: 0, claim: 0, fetched: [] };
  const state = { online };
  const fetchImpl = async (input) => {
    const url = typeof input === 'string' ? input : input.url;
    calls.fetched.push(url);
    if (!state.online) throw new TypeError('Failed to fetch');
    const rel = url.startsWith(BASE) ? url.slice(BASE.length).split(/[?#]/)[0] : null;
    const file = rel === '' ? 'index.html' : rel;
    if (!file || !(file in manifest.files)) return new Response('not found', { status: 404 });
    let body = await readFile(join(root, file));
    if (file === tamper) body = Buffer.concat([body, Buffer.from(' ')]);
    return new Response(body, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  };
  const self = {
    location: { href: `${BASE}sw.js` },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => { calls.skipWaiting += 1; },
    clients: { claim: async () => { calls.claim += 1; } },
  };
  const context = vm.createContext({
    self, caches, fetch: fetchImpl, crypto: globalThis.crypto, URL, Request, Response, Headers,
    Uint8Array, Array, Set, Object, Promise, Error, TypeError, console,
  });
  vm.runInContext(swSource, context, { filename: 'sw.js' });

  const run = async (type, extra = {}) => {
    let waited = null;
    let responded = null;
    const event = { ...extra, waitUntil: (p) => { waited = p; }, respondWith: (p) => { responded = p; } };
    listeners[type](event);
    if (waited) await waited;
    return responded;
  };
  return { listeners, caches, calls, state, run };
}

const req = (path, init) => new Request(new URL(path, BASE).href, init);
const nav = (path) => ({ method: 'GET', url: new URL(path, BASE).href, mode: 'navigate' });

test('install saves every listed file, checked against its hash, then activates', async () => {
  const w = await loadWorker();
  await w.run('install');
  const [name] = await w.caches.keys();
  assert.equal(name, `rhc-offline-${manifest.version}`);
  assert.equal(w.caches.stores.get(name).size, Object.keys(manifest.files).length);
  assert.equal(w.calls.skipWaiting, 1);
});

test('install refuses a file that does not match, and keeps nothing half-saved', async () => {
  const w = await loadWorker({ tamper: 'assets/js/main.js' });
  await assert.rejects(w.run('install'), /main\.js: does not match/);
  assert.deepEqual(await w.caches.keys(), []);
  assert.equal(w.calls.skipWaiting, 0);
});

test('install fails cleanly when offline', async () => {
  const w = await loadWorker({ online: false });
  await assert.rejects(w.run('install'));
  assert.deepEqual(await w.caches.keys(), []);
});

test('activate removes older offline copies and leaves other caches alone', async () => {
  const w = await loadWorker();
  await w.caches.open('rhc-offline-oldversion');
  await w.caches.open('someone-elses-cache');
  await w.run('install');
  await w.run('activate');
  assert.deepEqual((await w.caches.keys()).sort(), [`rhc-offline-${manifest.version}`, 'someone-elses-cache']);
  assert.equal(w.calls.claim, 1);
});

test('online, every request goes to the network (visitors always get the latest)', async () => {
  const w = await loadWorker();
  await w.run('install');
  w.calls.fetched.length = 0;
  const res = await w.run('fetch', { request: req('assets/js/main.js') });
  assert.equal(res.status, 200);
  assert.deepEqual(w.calls.fetched, [`${BASE}assets/js/main.js`]);
});

test('offline, the home page (with any filters in the URL) and its files come from the saved copy', async () => {
  const w = await loadWorker();
  await w.run('install');
  w.state.online = false;
  const index = await readFile(join(root, 'index.html'), 'utf8');
  for (const path of ['', 'index.html', '?cat=rx&ins=medicaid#urgent']) {
    const res = await w.run('fetch', { request: nav(path) });
    assert.equal(await res.text(), index, `navigation to "${path}"`);
  }
  const css = await w.run('fetch', { request: req('assets/css/identity.css?v=2') });
  assert.equal(await css.text(), await readFile(join(root, 'assets/css/identity.css'), 'utf8'));
});

test('the worker leaves alone what it does not keep: lab, Leaflet, other sites, form posts', async () => {
  const w = await loadWorker();
  await w.run('install');
  w.state.online = false;
  assert.equal(await w.run('fetch', { request: nav('lab/') }), null);
  assert.equal(await w.run('fetch', { request: req('vendor/leaflet/leaflet.js') }), null);
  assert.equal(await w.run('fetch', { request: new Request('https://tile.openstreetmap.org/12/1/1.png') }), null);
  assert.equal(await w.run('fetch', { request: req('index.html', { method: 'POST', body: 'x' }) }), null);
});

test('offline with no saved copy yet, the browser’s own error comes through', async () => {
  const w = await loadWorker({ online: false });
  await assert.rejects(w.run('fetch', { request: req('assets/js/main.js') }), /Failed to fetch/);
});

/* ---------- The page side ---------- */

function fakeWindow({ secure = true, sw = true, onLine = true, readyState = 'complete', registerFails = false } = {}) {
  const listeners = {};
  let resolveReady;
  const calls = { register: [] };
  const navigator = { onLine };
  if (sw) {
    navigator.serviceWorker = {
      register: (url, opts) => { calls.register.push([url, opts]); return registerFails ? Promise.reject(new Error('blocked')) : Promise.resolve({}); },
      ready: new Promise((r) => { resolveReady = r; }),
    };
  }
  const win = {
    isSecureContext: secure,
    navigator,
    document: { readyState },
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    fire: (type) => (listeners[type] || []).forEach((fn) => fn()),
  };
  return { win, calls, ready: () => resolveReady() };
}
const el = () => ({ hidden: true, innerHTML: '' });

test('offline support is skipped quietly where service workers cannot run', async () => {
  assert.equal(canUseOffline(fakeWindow({ secure: false }).win), false);
  assert.equal(canUseOffline(fakeWindow({ sw: false }).win), false);
  assert.equal(canUseOffline(undefined), false);
  const { win, calls } = fakeWindow({ sw: false });
  const { registered } = initOffline({ win, banner: el(), note: el() });
  assert.equal(await registered, false);
  assert.equal(calls.register.length, 0);
});

test('registers the worker after the page has loaded, then shows the saved note', async () => {
  const f = fakeWindow({ readyState: 'loading' });
  const note = el();
  const { registered } = initOffline({ win: f.win, banner: el(), note });
  assert.equal(f.calls.register.length, 0, 'waits for load');
  f.win.fire('load');
  assert.equal(await registered, true);
  assert.deepEqual(f.calls.register[0], ['./sw.js', { scope: './' }]);
  assert.equal(note.hidden, true, 'not shown before the copy is saved');
  f.ready();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(note.hidden, false);
  assert.match(note.innerHTML, /phone number still works/);
});

test('a blocked registration never throws into the page', async () => {
  const f = fakeWindow({ registerFails: true });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const { registered } = initOffline({ win: f.win, banner: el(), note: el() });
    assert.equal(await registered, false);
  } finally { console.warn = warn; }
});

test('the banner appears offline, says calls still work, and goes away online', () => {
  const f = fakeWindow({ onLine: false });
  const banner = el();
  const said = [];
  initOffline({ win: f.win, banner, note: null, updated: 'December 17, 2026', announce: (m) => said.push(m) });
  assert.equal(banner.hidden, false);
  assert.match(banner.innerHTML, /You’re offline/);
  assert.match(banner.innerHTML, /December 17, 2026/);
  assert.match(banner.innerHTML, /Phone numbers still work for calls/);
  f.win.fire('online');
  assert.equal(banner.hidden, true);
  f.win.fire('offline');
  assert.equal(banner.hidden, false);
  assert.deepEqual(said, [OFFLINE_TEXT.backOnline, OFFLINE_TEXT.wentOffline]);
});

test('missing banner or note elements are fine', () => {
  const f = fakeWindow({ onLine: false });
  assert.doesNotThrow(() => initOffline({ win: f.win, banner: null, note: null }));
  assert.doesNotThrow(() => f.win.fire('online'));
});
