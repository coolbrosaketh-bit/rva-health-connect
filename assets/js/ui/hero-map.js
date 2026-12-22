/**
 * Hero "system map": every confirmed, physical location in the directory drawn as a
 * station pin on a projected plan of Richmond. Built only from the listings' own
 * verified coordinates — no basemap, no invented geography. Neighborhood labels come
 * from the locations' `area` field. Pins are real buttons that open the listing.
 */
import { CATEGORY_BY_ID, CATEGORIES } from '../data/taxonomy.js';
import { t } from '../lib/i18n.js';
import { esc, formatDate, pluralize } from '../lib/format.js';
import { mappableLocations } from '../lib/geo.js';
import { formatClock } from '../lib/navigator/explain.js';

const MILES_PER_DEG_LAT = 69.0;

/** Projects lat/lng into 0–100% boxes with equal scale on both axes. Exported for tests. */
export function projectPoints(points, { pad = 0.1, aspect = 1.25 } = {}) {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const k = Math.cos((midLat * Math.PI) / 180); // shrink longitude to true distance
  const xs = lngs.map((l) => l * k);
  let [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  let [y0, y1] = [Math.min(...lats), Math.max(...lats)];
  // Pad, then grow the shorter side so the box matches the plot's aspect ratio.
  let w = (x1 - x0) * (1 + pad * 2) || 0.01;
  let h = (y1 - y0) * (1 + pad * 2) || 0.01;
  if (w / h < aspect) w = h * aspect; else h = w / aspect;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  x0 = cx - w / 2; y1 = cy + h / 2;
  return {
    points: points.map((p, i) => ({ ...p, x: ((xs[i] - x0) / w) * 100, y: ((y1 - p.lat) / h) * 100 })),
    // Height of one mile as a share of the plot's width, for the scale bar.
    mileWidthPct: (1 / MILES_PER_DEG_LAT / w) * 100,
  };
}

export function heroPoints(resources) {
  const out = [];
  for (const r of resources) {
    mappableLocations(r).forEach((l, locIndex) => {
      out.push({ id: r.id, name: r.name, cat: r.categories[0], label: l.label, street: l.street, area: l.area, lat: l.lat, lng: l.lng, locIndex, openHours: l.openHours || null });
    });
  }
  return out;
}

/** Groups map points by the organization that runs them (for the network lines). */
export function orgLinks(points, resources) {
  const orgOf = new Map(resources.map((r) => [r.id, r.org || r.name]));
  const groups = new Map();
  for (const p of points) {
    const k = orgOf.get(p.id);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const links = [];
  for (const [org, pts] of groups) {
    if (pts.length < 2) continue;
    // Shortest-looking path: west to east.
    const ordered = [...pts].sort((a, b) => a.x - b.x);
    links.push({ org, cat: ordered[0].cat, points: ordered });
  }
  return links;
}

export function renderHeroMap(plot, legend, caption, resources, { reducedMotion = false } = {}) {
  if (!plot) return;
  const raw = heroPoints(resources);
  if (!raw.length) { plot.closest('.hero-map')?.setAttribute('hidden', ''); return; }

  let lastAspect = 0;
  function layout(animate) {
    const w = plot.clientWidth || 500;
    const h = plot.clientHeight || 400;
    const aspect = Math.max(0.6, Math.min(2.4, w / h));
    if (Math.abs(aspect - lastAspect) < 0.02 && !animate) return;
    lastAspect = aspect;
    // On the wide desktop hero the left of the plate sits under the headline: keep pins right of it.
    const wide = plot.closest('.hero-map')?.classList.contains('is-bleed') && window.matchMedia('(min-width: 1000px)').matches;
    const { points, mileWidthPct } = projectPoints(raw, { aspect: wide ? aspect * 0.62 : aspect, pad: wide ? 0.16 : 0.1 });
    if (wide) for (const p of points) p.x = 38 + p.x * 0.62; // squeeze into the right 62% of the plate

    // Neighborhood labels at the centre of the pins in each named area; skip ones that would collide.
    const areas = new Map();
    for (const p of points) {
      if (!p.area) continue;
      const a = areas.get(p.area) || { n: 0, x: 0, y: 0 };
      a.n += 1; a.x += p.x; a.y += p.y;
      areas.set(p.area, a);
    }
    const placed = [];
    const labels = [...areas]
      .map(([name, a]) => ({ name, n: a.n, x: a.x / a.n, y: a.y / a.n }))
      .sort((a, b) => b.n - a.n || a.name.length - b.name.length)
      .filter((l) => {
        const clash = placed.some((q) => Math.abs(q.x - l.x) < (wide ? 11 : 16) && Math.abs(q.y - l.y) < 9);
        if (!clash) placed.push(l);
        return !clash;
      });
    const areaHtml = labels.map(({ name, x, y }) => `<span class="hero-map__area" style="left:${x.toFixed(2)}%; top:${y.toFixed(2)}%" data-side="${y < 75 ? 'below' : 'above'}" aria-hidden="true">${esc(name)}</span>`).join('');

    // Network: locations run by the same organization, joined west to east.
    const links = orgLinks(points, resources);
    const lineHtml = `<svg class="hero-map__net" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links.map((l, i) => `<polyline style="--c:${CATEGORY_BY_ID[l.cat].color}; --i:${i}" pathLength="1" points="${l.points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}"/>`).join('')}</svg>`;

    const order = [...points].sort((a, b) => a.x - b.x);
    const pinHtml = order.map((p, i) => {
      const c = CATEGORY_BY_ID[p.cat];
      const where = [p.label !== p.name ? p.label : '', p.street].filter(Boolean).join(', ');
      return `
      <button class="hero-pin" type="button" tabindex="-1" data-open="${esc(p.id)}" data-loc="${p.locIndex}" data-edge="${p.x > 72 ? 'right' : 'left'}" data-label="${esc(p.name)}${where ? `, ${esc(where)}` : ''}. ${esc(c.label)}."
        style="left:${p.x.toFixed(2)}%; top:${p.y.toFixed(2)}%; --c:${c.color}; --i:${i}"
        aria-label="${esc(p.name)}${where ? `, ${esc(where)}` : ''}. ${esc(c.label)}. Open details.">
        <span class="hero-pin__dot" aria-hidden="true"></span>
        <span class="hero-pin__tip" aria-hidden="true"><strong>${esc(p.name)}</strong>${where ? `<span>${esc(where)}</span>` : ''}<em class="hero-pin__status"></em></span>
      </button>`;
    }).join('');

    plot.querySelectorAll('.hero-map__areas, .hero-map__net, .hero-pin').forEach((n) => n.remove());
    const live = plot.querySelector('[data-hero-live]');
    const html = `${lineHtml}<div class="hero-map__areas">${areaHtml}</div>${pinHtml}`;
    if (live) live.insertAdjacentHTML('beforebegin', html); else plot.insertAdjacentHTML('beforeend', `${html}<p class="hero-live" data-hero-live></p>`);
    const scale = plot.querySelector('[data-hero-scale] span');
    const mile = wide ? mileWidthPct * 0.62 : mileWidthPct;
    if (scale) scale.style.width = `${mile.toFixed(2)}%`;
    plot.style.setProperty('--mile', `${((mile / 100) * w).toFixed(1)}px`); // square grid: one cell is one mile
    updateLiveStatus(plot, resources);
    if (animate && !reducedMotion) {
      plot.classList.add('is-arriving');
      setTimeout(() => plot.classList.remove('is-arriving'), 3000);
    }
    return { points, links };
  }

  const first = layout(true);
  setInterval(() => updateLiveStatus(plot, resources), 60000);
  let resizeTimer;
  new ResizeObserver(() => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => layout(false), 120); }).observe(plot);

  // A soft light that follows the pointer across the plate (desktop only).
  if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
    plot.addEventListener('pointermove', (e) => {
      const r = plot.getBoundingClientRect();
      plot.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      plot.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  }

  const used = new Set(first.points.map((p) => p.cat));
  if (legend) {
    legend.innerHTML = CATEGORIES.filter((c) => used.has(c.id))
      .map((c) => `<li style="--c:${c.color}"><span class="hero-map__key" aria-hidden="true"></span>${esc(t(`cat.${c.id}`, c.label))}</li>`).join('')
      + (first.links.length ? '<li class="hero-map__key-line"><span aria-hidden="true"></span>Same organization</li>' : '');
  }
  const places = new Set(first.points.map((p) => p.id)).size;
  if (caption) caption.textContent = `${pluralize(first.points.length, 'checked location')} from ${pluralize(places, 'place')} in this directory, placed by their real coordinates.`;
}

/** Plain, verifiable numbers about the directory — no live-looking counters. */
export function renderHeroFacts(el, resources, reviewed) {
  if (!el) return;
  const mapped = resources.reduce((n, r) => n + mappableLocations(r).length, 0);
  const free = resources.filter((r) => r.cost === 'free').length;
  const facts = [
    [String(resources.length), 'places, each checked by hand'],
    [String(mapped), 'locations you can walk into'],
    [String(free), 'that are free to use'],
    [formatDate(reviewed, { short: true }), 'last full review'],
  ];
  el.innerHTML = facts.map(([n, label]) => `<div class="hero-facts__item"><dt>${esc(label)}</dt><dd>${esc(n)}</dd></div>`).join('');
}

/* ---------- Live status: open right now, in Richmond time ---------- */

const DAY_KEYS = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };

/** The current day and time in Richmond, whatever the visitor's time zone. */
export function richmondNow(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(date).map((p) => [p.type, p.value]));
  const time = `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`;
  return { day: DAY_KEYS[parts.weekday], weekday: parts.weekday, time };
}

/**
 * Walk-in status for one location. Crisis-line hours don't count: a 24/7 phone
 * line doesn't mean the door is open. Returns { status: 'open'|'closed'|'unknown', until }.
 */
export function walkInStatus(openHours, now) {
  const segs = (openHours || []).filter((s) => s.service !== 'crisis-line');
  if (!segs.length) return { status: 'unknown', until: null };
  const open = segs.filter((s) => s.days.includes(now.day) && s.open <= now.time && now.time < s.close);
  if (!open.length) return { status: 'closed', until: null };
  return { status: 'open', until: open.map((s) => s.close).sort().at(-1) };
}

/** Updates pins, tips and the readout; called on load and every minute. */
export function updateLiveStatus(plot, resources, date = new Date()) {
  if (!plot) return;
  const now = richmondNow(date);
  const points = heroPoints(resources);
  const pins = plot.querySelectorAll('.hero-pin');
  let openCount = 0;
  pins.forEach((pin) => {
    const p = points.find((x) => x.id === pin.dataset.open && String(x.locIndex) === pin.dataset.loc);
    if (!p) return;
    const st = walkInStatus(p.openHours, now);
    if (st.status === 'open') openCount += 1;
    pin.dataset.status = st.status;
    const until = st.status === 'open' ? formatClock(st.until) : '';
    const line = st.status === 'open' ? t('pin.open', `Open now, until ${until}`, { time: until }) : st.status === 'closed' ? t('pin.closed', 'Closed right now') : t('pin.unknown', 'Hours not listed');
    const tipStatus = pin.querySelector('.hero-pin__status');
    if (tipStatus) tipStatus.textContent = line;
    const base = pin.getAttribute('data-label') || '';
    pin.setAttribute('aria-label', `${base} ${line}. Open details.`);
  });
  const readout = plot.querySelector('[data-hero-live]');
  if (readout) {
    readout.innerHTML = `<span class="hero-live__dot" aria-hidden="true"></span><span>Richmond · ${esc(now.weekday)} ${esc(formatClock(now.time))}</span><strong>${openCount} open now</strong>`;
  }
  plot.dataset.anyOpen = openCount > 0 ? 'true' : 'false';
}
