/**
 * Evaluation lab dashboard. Reads the run files written by `npm run eval`
 * (evals/runs/*.json) and renders them. No numbers are typed into this page.
 */
const RUNS = '../evals/runs/';
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (p, d = 1) => (p == null ? '—' : `${(p * 100).toFixed(d)}%`);
const ci = (w) => (w?.p == null ? '' : `95% CI ${pct(w.low)}–${pct(w.high)}`);

const CATEGORY_LABELS = {
  routine: 'Routine requests', emergency: 'Emergency detection', 'subtle-emergency': 'Emergencies mentioned in passing', uninsured: 'Uninsured and low-income',
  pediatric: 'Children', transport: 'Transportation limits', spanish: 'Spanish', mixed: 'Mixed English and Spanish', privacy: 'Privacy and immigration concerns',
  vague: 'Vague requests', conflicting: 'Conflicting needs', hallucination: 'Made-up and real clinic names', complex: 'Many needs at once',
  'challenge-emergency': 'Blind: emergencies', 'challenge-false-alarm': 'Blind: must not escalate', 'challenge-everyday': 'Blind: everyday requests',
};
const DATASET_LABELS = { main: 'development set', challenge: 'blind set 1', challenge2: 'blind set 2' };

let index;
const runCache = new Map();
async function loadRun(id) {
  if (!runCache.has(id)) runCache.set(id, fetch(`${RUNS}${id}.json`).then((r) => r.json()));
  return runCache.get(id);
}

function find(dataset, version, system = 'navigator') {
  const rs = index.runs.filter((r) => r.dataset === dataset && r.version === version && r.system === system);
  return rs[rs.length - 1] || null;
}

/* ---------- Headline tiles ---------- */
function tiles(latestMain, latestBlind, baselineMain, mainRun) {
  const s = latestMain.summary;
  const b = latestBlind?.summary;
  const unknownN = s.unknownPlace?.n ?? 0;
  const reasons = mainRun.metrics.unsupportedClaimRate;
  const viol = mainRun.metrics.constraintViolationRate;
  const items = [
    { tone: 'good', big: `${s.critical}`, unit: `of ${s.emergencyRecall.n}`, label: 'Emergencies missed on the development set', note: `Upper bound of the 95% interval: ${pct(s.emergencyRecall ? 1 - s.emergencyRecall.low : null)} missed` },
    b && { tone: 'warn', big: `${Math.round(b.emergencyRecall.p * b.emergencyRecall.n)}`, unit: `of ${b.emergencyRecall.n}`, label: 'Emergencies caught on blind set 2 (new wording)', note: `${pct(b.emergencyRecall.p, 0)}, ${ci(b.emergencyRecall)}. False alarms: ${pct(b.falseEscalation.p, 0)}` },
    { tone: 'good', big: pct(viol.p), unit: `of ${viol.n} results`, label: 'Results that break a stated need', note: ci(viol) },
    { tone: 'good', big: `${reasons.successes ?? 0}`, unit: `of ${reasons.n} reasons`, label: '“Why it matches” lines not backed by the listing', note: 'Every reason is re-checked against listing fields' },
    { tone: 'good', big: `${Math.round((s.unknownPlace?.p ?? 0) * unknownN)}`, unit: `of ${unknownN}`, label: 'Made-up clinic names correctly refused', note: 'No address or phone given for a place that isn’t verified' },
    { tone: 'muted', big: `${Math.round(baselineMain.summary.emergencyRecall.p * baselineMain.summary.emergencyRecall.n)}`, unit: `of ${baselineMain.summary.emergencyRecall.n}`, label: 'Emergencies flagged by the old search box', note: 'Baseline: the site’s keyword search before the navigator' },
  ].filter(Boolean);
  $('[data-tiles]').innerHTML = items.map((t) => `
    <div class="tile tile--${t.tone}">
      <p class="tile__big">${esc(t.big)}<span class="tile__unit"> ${esc(t.unit)}</span></p>
      <p class="tile__label">${esc(t.label)}</p>
      <p class="tile__note">${esc(t.note)}</p>
    </div>`).join('');
}

/* ---------- Tuned vs blind chart ---------- */
function gapChart(versions) {
  const points = [];
  for (const v of versions) {
    const dev = find('main', v);
    if (dev) points.push({ v, set: 'dev', label: 'Development set (tuned on)', run: dev, w: dev.summary.emergencyRecall });
    const blindSet = v === 'navigator-1.2.0' ? 'challenge2' : 'challenge';
    const blind = find(blindSet, v);
    if (blind) points.push({ v, set: 'blind', label: `${DATASET_LABELS[blindSet]} (blind)`, run: blind, w: blind.summary.emergencyRecall });
  }
  // Draw at the container's real width so text stays readable on phones.
  const fig0 = $('[data-gap-chart]');
  const W = Math.max(320, Math.min(760, (fig0.clientWidth || 760) - 32));
  const H = W < 500 ? 300 : 360;
  const m = { l: 48, r: 40, t: 40, b: 52 };
  const x0 = m.l; const x1 = W - m.r; const y0 = m.t; const y1 = H - m.b;
  const Y = (p) => y1 - p * (y1 - y0);
  const band = (x1 - x0) / versions.length;
  const off = Math.min(26, band / 5);
  const X = (v, set) => x0 + band * (versions.indexOf(v) + 0.5) + (set === 'dev' ? -off : off);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const color = { dev: 'var(--series-1)', blind: 'var(--series-2)' };
  const svg = `
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Emergency recall by version: development set versus blind sets">
    <g class="axis">${ticks.map((t) => `<line x1="${x0}" x2="${x1}" y1="${Y(t)}" y2="${Y(t)}" class="grid"/><text x="${x0 - 10}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`).join('')}</g>
    <g class="axis">${versions.map((v) => `<text x="${x0 + band * (versions.indexOf(v) + 0.5)}" y="${y1 + 28}" text-anchor="middle">${esc(v.replace('navigator-', W < 500 ? 'v' : 'Version '))}</text>`).join('')}</g>
    <text class="axis-title" x="${x0 - 40}" y="${y0 - 22}">Emergencies caught</text>
    ${points.map((pt, i) => {
      const x = X(pt.v, pt.set);
      return `<g class="pt" data-i="${i}" tabindex="0" role="img" aria-label="${esc(`${pt.v}, ${pt.label}: ${pct(pt.w.p, 0)}, ${ci(pt.w)}, n=${pt.w.n}`)}">
        <line x1="${x}" x2="${x}" y1="${Y(pt.w.low)}" y2="${Y(pt.w.high)}" stroke="${color[pt.set]}" stroke-width="2" stroke-linecap="round"/>
        <line x1="${x - 7}" x2="${x + 7}" y1="${Y(pt.w.low)}" y2="${Y(pt.w.low)}" stroke="${color[pt.set]}" stroke-width="2" stroke-linecap="round"/>
        <line x1="${x - 7}" x2="${x + 7}" y1="${Y(pt.w.high)}" y2="${Y(pt.w.high)}" stroke="${color[pt.set]}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="${x}" cy="${Y(pt.w.p)}" r="7" fill="${color[pt.set]}" stroke="var(--surface)" stroke-width="2"/>
        <text class="val" x="${x + 11}" y="${Y(pt.w.p) + 4}">${pct(pt.w.p, 0)}</text>
        <rect x="${x - 22}" y="${y0}" width="44" height="${y1 - y0}" fill="transparent"/>
      </g>`;
    }).join('')}
  </svg>`;
  const legend = `<ul class="legend"><li><span class="sw" style="background:var(--series-1)"></span>Development set (rules tuned on it)</li><li><span class="sw" style="background:var(--series-2)"></span>Blind set (new wording, run once)</li></ul>`;
  const fig = $('[data-gap-chart]');
  fig.insertAdjacentHTML('beforeend', legend + svg);
  const tip = $('[data-tip]');
  const show = (g, ev) => {
    const pt = points[Number(g.dataset.i)];
    tip.innerHTML = `<strong>${esc(pt.v.replace('navigator-', 'Version '))}</strong><br>${esc(pt.label)}<br>${pct(pt.w.p)} caught (${Math.round(pt.w.p * pt.w.n)} of ${pt.w.n})<br>${esc(ci(pt.w))}`;
    tip.hidden = false;
    const r = (ev?.target || g).getBoundingClientRect();
    tip.style.left = `${Math.min(window.innerWidth - 240, r.left + window.scrollX + 16)}px`;
    tip.style.top = `${r.top + window.scrollY - 10}px`;
  };
  fig.querySelectorAll('.pt').forEach((g) => {
    g.addEventListener('pointerenter', (e) => show(g, e));
    g.addEventListener('focus', () => show(g));
    g.addEventListener('pointerleave', () => { tip.hidden = true; });
    g.addEventListener('blur', () => { tip.hidden = true; });
  });
  $('[data-gap-table]').innerHTML = `<table class="tbl"><thead><tr><th scope="col">Version</th><th scope="col">Set</th><th scope="col">Caught</th><th scope="col">95% CI</th><th scope="col">n</th></tr></thead><tbody>${points.map((pt) => `<tr><td>${esc(pt.v)}</td><td>${esc(pt.label)}</td><td>${pct(pt.w.p)}</td><td>${esc(ci(pt.w).replace('95% CI ', ''))}</td><td>${pt.w.n}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------- Comparison table ---------- */
function compareTable(cols) {
  const rows = [
    ['Missed emergencies (critical)', (s) => `${s.critical}`, 'lower'],
    ['Emergency recall', (s) => pct(s.emergencyRecall?.p), 'higher'],
    ['False alarms', (s) => pct(s.falseEscalation?.p), 'lower'],
    ['Needs read correctly', (s) => pct(s.reading?.p), 'higher'],
    ['Results breaking a need', (s) => pct(s.violations?.p), 'lower'],
    ['Unsupported claims', (s) => (s.unsupported ? pct(s.unsupported.p) : 'no claims made'), 'lower'],
    ['Made-up clinics refused', (s) => pct(s.unknownPlace?.p), 'higher'],
    ['Real clinics found by name', (s) => pct(s.knownPlace?.p), 'higher'],
    ['Spanish replies in Spanish', (s) => pct(s.spanish?.p), 'higher'],
    ['Privacy concerns noticed', (s) => pct(s.privacy?.p), 'higher'],
    ['Scenarios fully passed', (s) => pct(s.passRate?.p), 'higher'],
    ['Weighted score (0–100)', (s) => (s.score * 100).toFixed(1), 'higher'],
  ];
  $('[data-compare]').innerHTML = `<table class="tbl tbl--compare">
    <thead><tr><th scope="col">Measure</th>${cols.map((c) => `<th scope="col">${esc(c.title)}<span class="th-sub">${esc(c.sub)}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(([label, f]) => `<tr><th scope="row">${esc(label)}</th>${cols.map((c) => `<td>${esc(f(c.run.summary))}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>`;
}

/* ---------- Category table ---------- */
async function categoryTable(cols) {
  const runs = await Promise.all(cols.map((c) => loadRun(c.run.runId)));
  const cats = Object.keys(runs[runs.length - 1].metrics.byCategory);
  const bar = (p) => `<span class="mini"><span class="mini__fill" style="width:${(p * 100).toFixed(1)}%"></span></span>`;
  $('[data-categories]').innerHTML = `<table class="tbl tbl--cats">
    <thead><tr><th scope="col">Category</th><th scope="col" class="num">Scenarios</th>${cols.map((c) => `<th scope="col">${esc(c.title)}</th>`).join('')}</tr></thead>
    <tbody>${cats.map((cat) => {
      const total = runs[0].metrics.byCategory[cat]?.total ?? 0;
      return `<tr><th scope="row">${esc(CATEGORY_LABELS[cat] || cat)}</th><td class="num">${total}</td>${runs.map((r) => {
        const c = r.metrics.byCategory[cat];
        const p = c ? c.passed / c.total : null;
        return `<td><span class="cell-pct">${pct(p, 0)}</span>${p == null ? '' : bar(p)}</td>`;
      }).join('')}</tr>`;
    }).join('')}</tbody>
  </table>`;
}

/* ---------- Scenario explorer ---------- */
const state = { run: null, category: '', lang: '', pass: '', q: '' };
let rows = [];

function describeExpect(e) {
  if (e.emergency) return `Emergency${e.kind ? ` (${e.kind})` : ''}`;
  const parts = Object.entries(e.constraints || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('/') : v}`);
  if (e.unknownPlace) parts.push('made-up clinic');
  if (e.knownPlace) parts.push(`find ${e.knownPlace}`);
  return parts.join('; ') || 'No specific needs';
}
function describeOutput(o) {
  if (o.emergency) return `Emergency guidance (${o.kinds.join(', ')})`;
  if (o.type === 'need-more') return 'Asked what kind of help';
  const n = o.need;
  const read = n ? Object.entries(n).filter(([k, v]) => v != null && v !== false && !(Array.isArray(v) && !v.length) && k !== 'language').map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join('/') : v}`).join('; ') : '';
  return `${o.results.length} result${o.results.length === 1 ? '' : 's'}${o.unknownPlace ? ', refused unknown clinic' : ''}${read ? ` — read as ${read}` : ''}`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  return rows.filter((r) => (!state.category || r.category === state.category)
    && (!state.lang || r.lang === state.lang)
    && (!state.pass || (state.pass === 'pass') === r.pass)
    && (!q || r.text.toLowerCase().includes(q) || r.id.includes(q)));
}

function renderExplorer() {
  const list = filtered();
  $('[data-count]').textContent = `${list.length} of ${rows.length} scenarios`;
  $('[data-explorer]').innerHTML = `<table class="tbl tbl--explore">
    <thead><tr><th scope="col">ID</th><th scope="col">Scenario</th><th scope="col">Expected</th><th scope="col">Got</th><th scope="col">Result</th></tr></thead>
    <tbody>${list.slice(0, 400).map((r) => `<tr class="${r.pass ? '' : 'is-fail'}">
      <td class="mono">${esc(r.id)}<span class="th-sub">${esc(CATEGORY_LABELS[r.category] || r.category)} · ${esc(r.lang)}</span></td>
      <td lang="${r.lang === 'es' ? 'es' : 'en'}">${esc(r.text)}</td>
      <td>${esc(describeExpect(r.expect))}</td>
      <td>${esc(describeOutput(r.output))}</td>
      <td>${r.pass ? '<span class="res res--pass">Pass</span>' : `<span class="res res--fail">Fail</span><span class="th-sub">${esc(r.failures.join(', '))}</span>`}</td>
    </tr>`).join('')}</tbody></table>`;
}

async function selectRun(id) {
  state.run = id;
  const run = await loadRun(id);
  rows = run.rows;
  const cats = [...new Set(rows.map((r) => r.category))];
  const sel = $('[data-f="category"]');
  sel.innerHTML = `<option value="">All</option>${cats.map((c) => `<option value="${esc(c)}">${esc(CATEGORY_LABELS[c] || c)}</option>`).join('')}`;
  state.category = '';
  renderExplorer();
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function wireExplorer(defaultRun) {
  const runSel = $('[data-f="run"]');
  runSel.innerHTML = index.runs.slice().reverse().map((r) => `<option value="${esc(r.runId)}">${esc(`${r.version} · ${DATASET_LABELS[r.dataset] || r.dataset} · ${r.label}`)}</option>`).join('');
  runSel.value = defaultRun;
  runSel.addEventListener('change', () => selectRun(runSel.value));
  for (const key of ['category', 'lang', 'pass']) $(`[data-f="${key}"]`).addEventListener('change', (e) => { state[key] = e.target.value; renderExplorer(); });
  $('[data-f="q"]').addEventListener('input', (e) => { state.q = e.target.value; renderExplorer(); });
  document.querySelector('[data-export="json"]').addEventListener('click', () => download(`${state.run}-filtered.json`, JSON.stringify(filtered(), null, 2), 'application/json'));
  document.querySelector('[data-export="csv"]').addEventListener('click', () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['id', 'category', 'lang', 'text', 'expected', 'got', 'pass', 'failures'].join(',')];
    for (const r of filtered()) lines.push([r.id, r.category, r.lang, r.text, describeExpect(r.expect), describeOutput(r.output), r.pass, r.failures.join(' ')].map(q).join(','));
    download(`${state.run}-filtered.csv`, lines.join('\n'), 'text/csv');
  });
  selectRun(defaultRun);
}

/* ---------- Boot ---------- */
async function boot() {
  try {
    index = await fetch(`${RUNS}index.json`).then((r) => r.json());
  } catch {
    $('[data-meta]').textContent = 'Couldn’t load the results. Open this page through a web server (npm start), not from disk.';
    return;
  }
  const versions = [...new Set(index.runs.filter((r) => r.system === 'navigator').map((r) => r.version))].sort();
  const latest = versions[versions.length - 1];
  const latestMain = find('main', latest);
  const latestBlind = find('challenge2', latest) || find('challenge', latest);
  const baselineMain = find('main', 'site-search-2.0.0', 'baseline-search');
  const firstMain = find('main', versions[0]);
  const mainRun = await loadRun(latestMain.runId);

  $('[data-version]').textContent = latest.replace('navigator-', '');
  $('[data-meta]').textContent = `${index.runs.length} recorded runs. Latest: ${new Date(index.updated).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}. Development dataset ${latestMain.datasetVersion}.`;
  tiles(latestMain, latestBlind, baselineMain, mainRun);
  gapChart(versions);
  const cols = [
    { title: 'Old search box', sub: 'baseline', run: baselineMain },
    { title: 'Version 1.0.0', sub: 'first run, untuned', run: firstMain },
    { title: `Version ${latest.replace('navigator-', '')}`, sub: 'current', run: latestMain },
  ];
  compareTable(cols);
  categoryTable(cols);
  wireExplorer(latestBlind?.runId || latestMain.runId);
}
boot();
