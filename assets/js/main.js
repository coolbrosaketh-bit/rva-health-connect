/**
 * RVA Health Connect — app entry point.
 * Wires state → views. Views never talk to each other directly; they read
 * from the store and dispatch changes back to it.
 */
import { RESOURCES, DATA_REVIEWED, MEDICAID_LIMITS_2026 } from './data/resources.js';
import { CATEGORIES, CATEGORY_BY_ID, COST_FILTERS, INSURANCE_FILTERS, SORTS } from './data/taxonomy.js';
import { prepareResources, filterResources, categoryCounts } from './lib/search.js';
import { createStore } from './lib/store.js';
import { loadSaved, persistSaved } from './lib/storage.js';
import { readUrlState, writeUrlState } from './lib/url.js';
import { inRichmondArea, isMappable, mappableLocations } from './lib/geo.js';
import { esc, formatDate, formatMoney, pluralize } from './lib/format.js';
import { icon } from './ui/icons.js';
import { renderResults, markSelected } from './ui/results.js';
import { renderDetail, shareResource, copyText, printDetail } from './ui/detail.js';
import { createGuide } from './ui/guide.js';
import { createNavigator } from './ui/navigator.js';
import { renderHeroMap, renderHeroFacts, heroPoints, richmondNow } from './ui/hero-map.js';
import { createPalette } from './ui/palette.js';
import { initOffline } from './ui/offline.js';
import { renderWeekChart } from './ui/week-chart.js';
import { createSpeaker } from './ui/speak.js';
import { listingScript } from './lib/speech.js';
import { createMap } from './map/map.js';
import { t, t as tr, getLang, setLang, initialLang, applyStatic } from './lib/i18n.js';
import { walkInStatus } from './ui/hero-map.js';
import { formatClock } from './lib/navigator/explain.js';
import { catLabel } from './ui/render.js';
import { forceRerender } from './ui/results.js';
import { screenEmergency } from './lib/navigator/emergency.js';
import { detectLanguage } from './lib/navigator/text.js';

prepareResources(RESOURCES);
const byId = new Map(RESOURCES.map((r) => [r.id, r]));

/* ---------- DOM ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const dom = {
  routeStops: $('[data-route-stops]'),
  route: $('[data-route]'),
  queryInputs: $$('[data-query-input]'),
  heroForm: $('[data-hero-search]'),
  clearQuery: $('[data-action="clear-query"]'),
  chips: $('[data-chips]'),
  selects: Object.fromEntries($$('[data-filter]').map((s) => [s.dataset.filter, s])),
  controls: $('[data-controls]'),
  filtersToggle: $('[data-filters-toggle]'),
  filtersDot: $('[data-filters-dot]'),
  viewButtons: $$('[data-view]').filter((b) => b.tagName === 'BUTTON'),
  active: $('[data-active-filters]'),
  body: $('[data-finder-body]'),
  list: $('[data-results-list]'),
  empty: $('[data-empty]'),
  count: $('[data-count]'),
  findTitle: $('#find-title'),
  toolbar: $('[data-toolbar]'),
  mapPanel: $('[data-map-panel]'),
  detail: $('[data-detail]'),
  guide: $('[data-guide]'),
  toast: $('[data-toast]'),
  savedBtn: $('[data-action="show-saved"]'),
  savedCount: $('[data-saved-count]'),
  navToggle: $('[data-nav-toggle]'),
  nav: $('#site-nav'),
  limits: $('[data-limits]'),
  openNote: $('[data-open-note]'),
  langBtn: $('[data-action="toggle-lang"]'),
  langNote: $('[data-lang-note]'),
  helpFab: $('[data-action="open-help"]'),
  helpSheet: $('[data-help-sheet]'),
  urgentBar: $('[data-urgent-bar]'),
  queryAlert: $('[data-query-alert]'),
};

/* ---------- Language ---------- */
let storage = null;
try { storage = window.localStorage; } catch { storage = null; }

const desktop = window.matchMedia('(min-width: 1100px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');

/* ---------- State ---------- */
const fromUrl = readUrlState();
setLang(fromUrl.lang || initialLang(window.location.search, storage), { storage: null, doc: document });
const store = createStore({
  lang: getLang(),
  openNow: fromUrl.openNow,
  query: fromUrl.query,
  categories: fromUrl.categories,
  cost: fromUrl.cost,
  insurance: fromUrl.insurance,
  sort: fromUrl.sort,
  view: fromUrl.view,
  savedOnly: fromUrl.savedOnly,
  saved: loadSaved(),
  openId: byId.has(fromUrl.openId) ? fromUrl.openId : null,
  selectedId: null,
  userLocation: null,
});

let items = [];

/* ---------- Toast ---------- */
let toastTimer;
function toast(message) {
  dom.toast.innerHTML = `${icon('check', { size: 18 })}<span>${esc(message)}</span>`;
  dom.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('is-visible'), 3200);
}

/* ---------- Static content ---------- */
/** The flyer's tear-off tabs: one per kind of help, each opening that list. */
function renderRoute() {
  const totals = Object.fromEntries(CATEGORIES.map((c) => [c.id, RESOURCES.filter((r) => r.categories.includes(c.id)).length]));
  dom.routeStops.innerHTML = CATEGORIES.map((c, i) => `
    <li class="tabs__item" style="--c:${c.color}; --i:${i}">
      <button class="pull-tab" type="button" data-route-cat="${c.id}" aria-pressed="false">
        <span class="pull-tab__icon">${icon(c.icon, { size: 22 })}</span>
        <span class="pull-tab__label">${esc(catLabel(c.id))}</span>
        <span class="pull-tab__count">${esc(t('route.places', pluralize(totals[c.id], 'place'), { n: totals[c.id] }))}</span>
      </button>
    </li>`).join('');
}

function renderLimits() {
  const L = MEDICAID_LIMITS_2026;
  const date = formatDate(L.asOf, { lang: getLang() });
  const link = `<a href="${esc(L.source)}" target="_blank" rel="noopener">Cover Virginia</a>`;
  dom.limits.innerHTML = `
    <table>
      <caption>${esc(t('limits.caption', '2026 Medicaid income limits, adults 19–64'))}<span>${esc(t('limits.sub', `Income before taxes. Guidelines as of ${date}.`, { date }))}</span></caption>
      <thead><tr><th scope="col">${esc(t('limits.people', 'People in household'))}</th><th scope="col">${esc(t('limits.year', 'Per year'))}</th><th scope="col">${esc(t('limits.month', 'Per month'))}</th></tr></thead>
      <tbody>${L.rows.map((r) => `<tr><th scope="row">${r.household}</th><td>${formatMoney(r.yearly)}</td><td>${formatMoney(r.monthly)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="limits__source">${t('limits.source', `Source: ${link}. Bigger households have higher limits.`, { link })}</p>`;
}

function initSelects() {
  const fill = (select, options, prefix) => {
    const value = select.value;
    select.innerHTML = options.map((o) => `<option value="${o.value}">${esc(t(`${prefix}.${o.value}`, o.label))}</option>`).join('');
    if (value) select.value = value;
  };
  fill(dom.selects.cost, COST_FILTERS, 'costFilter');
  fill(dom.selects.insurance, INSURANCE_FILTERS, 'insFilter');
  fill(dom.selects.sort, SORTS, 'sort');
}

/* ---------- Dynamic views ---------- */
function renderChips(state) {
  const counts = categoryCounts(RESOURCES, state);
  const allPressed = state.categories.size === 0;
  dom.chips.innerHTML = [
    `<button class="chip chip--all" type="button" data-chip="all" aria-pressed="${allPressed}">${esc(t('chips.all', 'All'))} <span class="chip__count">${counts.all}</span></button>`,
    ...CATEGORIES.map((c) => {
      const pressed = state.categories.has(c.id);
      return `<button class="chip" type="button" data-chip="${c.id}" aria-pressed="${pressed}" style="--c:${c.color}">${icon(c.icon, { size: 18 })}${esc(catLabel(c.id))} <span class="chip__count">${counts[c.id]}</span></button>`;
    }),
  ].join('');
}

function renderActiveFilters(state) {
  const pills = [];
  const pill = (label, action) => `<button class="pill" type="button" data-remove="${action}" aria-label="${esc(t('filters.remove', `Remove filter: ${label}`, { label }))}">${esc(label)}${icon('x', { size: 14 })}</button>`;
  if (state.query.trim()) pills.push(pill(`“${state.query.trim()}”`, 'query'));
  for (const c of state.categories) pills.push(pill(catLabel(c), `cat:${c}`));
  if (state.cost !== 'any') pills.push(pill(t(`costFilter.${state.cost}`, COST_FILTERS.find((o) => o.value === state.cost).label), 'cost'));
  if (state.insurance !== 'any') pills.push(pill(t(`insFilter.${state.insurance}`, INSURANCE_FILTERS.find((o) => o.value === state.insurance).label), 'insurance'));
  if (state.savedOnly) pills.push(pill(t('filters.saved', 'Saved places'), 'saved'));
  if (state.openNow) pills.push(pill(t('filters.openNow', 'Open right now'), 'open'));
  if (state.sort === 'distance') pills.push(pill(t('filters.nearest', 'Nearest to me'), 'sort'));
  dom.active.innerHTML = pills.length
    ? `<span class="active-filters__label">${esc(t('filters.showing', 'Showing:'))}</span>${pills.join('')}${pills.length > 1 ? `<button class="link-btn" type="button" data-action="reset-filters">${esc(t('filters.clearAll', 'Clear all'))}</button>` : ''}`
    : '';
}

function syncControls(state) {
  for (const input of dom.queryInputs) if (input.value !== state.query && document.activeElement !== input) input.value = state.query;
  dom.clearQuery.hidden = !state.query;
  dom.selects.cost.value = state.cost;
  dom.selects.insurance.value = state.insurance;
  dom.selects.sort.value = state.sort;
  for (const key of ['cost', 'insurance', 'sort']) {
    dom.selects[key].closest('.control').classList.toggle('control--active', dom.selects[key].value !== dom.selects[key].options[0].value);
  }
  dom.filtersDot.hidden = state.cost === 'any' && state.insurance === 'any' && state.sort === 'recommended';
  $$('[data-route-cat]').forEach((b) => b.setAttribute('aria-pressed', String(state.categories.size === 1 && state.categories.has(b.dataset.routeCat))));
  dom.savedBtn.setAttribute('aria-pressed', String(state.savedOnly));
  dom.openNote?.setAttribute('aria-pressed', String(Boolean(state.openNow)));
}

/** A search that reads like an emergency gets the 911 / 988 line above the results. */
let lastAlertQuery = null;
function renderQueryAlert(state) {
  if (!dom.queryAlert || state.query === lastAlertQuery) return;
  lastAlertQuery = state.query;
  const screen = state.query.trim() ? screenEmergency(state.query) : { emergency: false };
  if (!screen.emergency) { dom.queryAlert.hidden = true; dom.queryAlert.innerHTML = ''; return; }
  const crisis = screen.action === '988';
  dom.queryAlert.innerHTML = crisis
    ? `${icon('triangle-alert', { size: 20 })}<p>${esc(t('alert.crisis', 'If you’re thinking about suicide or are in crisis, call or text 988 now. It’s free, 24/7.'))} <a class="btn btn--sos" href="tel:988">${esc(t('alert.call988', 'Call 988'))}</a></p>`
    : `${icon('triangle-alert', { size: 20 })}<p>${esc(t('alert.emergency', 'Some of what you typed can be a sign of an emergency. If it might be one, call 911 now. This list can’t tell you.'))} <a class="btn btn--sos" href="tel:911">${esc(t('alert.call911', 'Call 911'))}</a></p>`;
  dom.queryAlert.hidden = false;
}

function renderSavedCount(state) {
  dom.savedCount.textContent = state.saved.size ? String(state.saved.size) : '';
  dom.savedBtn.setAttribute('aria-label', `${t('saved.label', 'Saved places')}${state.saved.size ? `, ${state.saved.size}` : ''}`);
}

function applyView(state) {
  dom.body.dataset.view = state.view;
  dom.viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  if (state.view === 'map' || desktop.matches) showMap();
}

/* ---------- Map ---------- */
let lastMapKey = '';
const map = createMap({
  el: $('[data-map]'),
  statusEl: $('[data-map-status]'),
  legendEl: $('[data-map-legend]'),
  noteEl: $('[data-map-note]'),
  onSelect: (id) => store.set({ selectedId: id }),
  onOpen: (id) => openDetail(id),
  onLocate: (btn) => locate(btn),
  onUseList: () => {
    if (desktop.matches) dom.list.querySelector('.card__title a')?.focus();
    else store.set({ view: 'list' });
  },
});

let mapShown = false;
async function showMap() {
  if (getComputedStyle(dom.mapPanel).display === 'none') return;
  const ok = await map.show(RESOURCES);
  if (!ok) return;
  if (!mapShown) {
    mapShown = true;
    lastMapKey = '';
    syncMap({ fit: true });
  }
  map.refresh();
}

function syncMap({ fit }) {
  const key = items.map((i) => i.resource.id).filter((id) => isMappable(byId.get(id))).join(',');
  if (key === lastMapKey && !fit) return;
  const changed = key !== lastMapKey;
  lastMapKey = key;
  map.update(items, { fit: fit && changed });
}

/* ---------- Detail ---------- */
let detailTrigger = null;
function openDetail(id, trigger = document.activeElement) {
  if (!byId.has(id)) return;
  detailTrigger = trigger;
  store.set({ openId: id, selectedId: id });
}

let speaker = null;
try { speaker = createSpeaker(window); } catch (err) { console.error(err); }

function renderDetailFor(state) {
  if (state.openId) {
    speaker?.stop();
    renderDetail(dom.detail, byId.get(state.openId), state);
    try { speaker?.sync(dom.detail); } catch (err) { console.error(err); }
    if (!dom.detail.open) dom.detail.showModal();
    dom.detail.querySelector('.drawer__body').scrollTop = 0;
    dom.detail.querySelector('#detail-title')?.setAttribute('tabindex', '-1');
    dom.detail.querySelector('[data-close]')?.focus();
  } else if (dom.detail.open) {
    dom.detail.close();
  }
}

dom.detail.addEventListener('close', () => {
  speaker?.stop();
  if (store.get().openId) store.set({ openId: null });
  if (detailTrigger?.isConnected) detailTrigger.focus();
  detailTrigger = null;
});
dom.detail.addEventListener('click', (e) => {
  if (e.target === dom.detail || e.target.closest('[data-close]')) dom.detail.close();
  if (e.target.closest('[data-print]')) printDetail();
  const speakBtn = e.target.closest('[data-speak]');
  const open = byId.get(store.get().openId);
  if (speakBtn && speaker && open) speaker.toggle(speakBtn, listingScript(open), 'en');
});

/* ---------- Navigator ---------- */
const askRoot = $('#ask');
let navigatorPanel = null;
if (askRoot) navigatorPanel = createNavigator(askRoot, { resources: RESOURCES, onOpen: (id, trigger) => openDetail(id, trigger), speaker });

/** Hand words the directory can't use to the navigator, which reads sentences, Spanish and emergencies. */
function describeInNavigator(text, { fromSearch = false } = {}) {
  const box = $('#ask-text');
  if (!askRoot || !box || !navigatorPanel || !text.trim()) return false;
  box.value = text;
  const note = $('[data-handoff]');
  if (note) {
    const spanish = detectLanguage(text) === 'es' && getLang() !== 'es';
    note.innerHTML = fromSearch
      ? `${esc(t('handoff.read', 'That reads like a sentence, so here are matches for your situation.'))} <a href="#find">${esc(t('handoff.list', 'Show the list instead'))}</a>`
        + (spanish ? ` <button class="link-btn" type="button" data-action="toggle-lang" lang="es">Ver la página en español</button>` : '')
      : (spanish ? `<button class="link-btn" type="button" data-action="toggle-lang" lang="es">Ver la página en español</button>` : '');
    note.hidden = !note.innerHTML;
  }
  askRoot.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  navigatorPanel.run(text, { focus: true });
  return true;
}

/* ---------- Saved ---------- */
function toggleSaved(id) {
  const saved = new Set(store.get().saved);
  const r = byId.get(id);
  const nowSaved = !saved.has(id);
  if (nowSaved) saved.add(id); else saved.delete(id);
  const persisted = persistSaved(saved);
  store.set({ saved });
  // Update every save button for this place in place, so keyboard focus isn't lost.
  for (const btn of $$(`[data-save="${CSS.escape(id)}"]`)) {
    btn.setAttribute('aria-pressed', String(nowSaved));
    if (btn.classList.contains('icon-btn')) {
      btn.setAttribute('aria-label', nowSaved ? t('card.unsave', `Remove ${r.name} from saved places`, { name: r.name }) : t('card.save', `Save ${r.name}`, { name: r.name }));
      if (nowSaved && !reducedMotion.matches) {
        btn.classList.remove('is-pinning');
        void btn.offsetWidth;
        btn.classList.add('is-pinning');
      }
    }
    const label = btn.querySelector('span');
    if (label) label.textContent = nowSaved ? t('detail.saved', 'Saved') : t('detail.save', 'Save');
  }
  if (!persisted) toast(t('toast.savedVisit', 'Saved for this visit only — this browser blocks storage'));
  else toast(nowSaved ? t('toast.saved', `Saved ${r.name}`, { name: r.name }) : t('toast.removed', `Removed ${r.name}`, { name: r.name }));
}

/* ---------- Location ---------- */
function locate(trigger) {
  if (!('geolocation' in navigator)) {
    toast(t('toast.noGeo', 'This browser can’t share your location. Try searching by ZIP code.'));
    if (store.get().sort === 'distance') store.set({ sort: 'recommended' });
    return;
  }
  trigger?.setAttribute('aria-busy', 'true');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      trigger?.removeAttribute('aria-busy');
      const point = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      store.set({ userLocation: point, sort: 'distance' });
      const nearest = items.filter((i) => i.nearest).slice(0, 3).map((i) => i.nearest);
      map.setUserLocation(point, nearest);
      toast(inRichmondArea(point)
        ? t('toast.sorted', 'Sorted by distance. Your location stays in this browser.')
        : t('toast.far', 'You seem to be outside Richmond, so distances may be long.'));
    },
    (err) => {
      trigger?.removeAttribute('aria-busy');
      if (store.get().sort === 'distance' && !store.get().userLocation) store.set({ sort: 'recommended' });
      const messages = {
        1: t('toast.geoOff', 'Location is off for this site. You can search by ZIP code instead.'),
        2: t('toast.geoNone', 'Your location isn’t available right now. Try searching by ZIP code.'),
        3: t('toast.geoSlow', 'Finding your location took too long. Try again or search by ZIP code.'),
      };
      toast(messages[err.code] || messages[2]);
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
  );
}

/* ---------- Render loop ---------- */
const FILTER_KEYS = ['query', 'categories', 'cost', 'insurance', 'savedOnly', 'sort', 'userLocation', 'lang', 'openNow'];

function render(state, prev, changed) {
  const all = !changed;
  const filtersChanged = all || FILTER_KEYS.some((k) => changed.has(k)) || (state.savedOnly && changed.has('saved'));

  if (filtersChanged) {
    items = filterResources(RESOURCES, state);
    if (state.openNow) {
      const now = richmondNow();
      items = items.filter(({ resource }) => mappableLocations(resource).some((l) => walkInStatus(l.openHours, now).status === 'open'));
    }
    renderResults({ list: dom.list, empty: dom.empty, count: dom.count }, items, state, RESOURCES.length);
    renderChips(state);
    renderActiveFilters(state);
    renderQueryAlert(state);
    if (mapShown) syncMap({ fit: !changed || ['query', 'categories', 'cost', 'insurance', 'savedOnly'].some((k) => changed.has(k)) });
    if (state.selectedId && !items.some((i) => i.resource.id === state.selectedId)) queueMicrotask(() => store.set({ selectedId: null }));
  }
  if (all || changed.has('selectedId')) {
    markSelected(dom.list, state.selectedId);
    if (mapShown) map.highlight(state.selectedId);
    if (changed?.has('selectedId') && state.selectedId && desktop.matches && !state.openId) {
      dom.list.querySelector(`.card[data-id="${CSS.escape(state.selectedId)}"]`)?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
    }
  }
  if (all || changed.has('saved')) renderSavedCount(state);
  if (all || changed.has('view')) applyView(state);
  if (all || changed.has('openId') || (changed.has('lang') && state.openId)) renderDetailFor(state);
  syncControls(state);
  writeUrlState(state);
}

store.subscribe(render);

/* ---------- Events ---------- */
let queryTimer;
for (const input of dom.queryInputs) {
  input.addEventListener('input', () => {
    for (const other of dom.queryInputs) if (other !== input) other.value = input.value;
    dom.clearQuery.hidden = !input.value;
    clearTimeout(queryTimer);
    queryTimer = setTimeout(() => store.set({ query: input.value, savedOnly: false }), 140);
  });
}

dom.heroForm.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(queryTimer);
  const text = $('#hero-q').value;
  // Sentences ("my son has a fever"), emergencies ("chest pain") and words the list
  // can't match go to the navigator, which screens for emergencies first. Emergency
  // words still filter the list, so the 911 line shows above it too.
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const urgent = screenEmergency(text).emergency;
  const matches = filterResources(RESOURCES, { ...store.get(), query: text, savedOnly: false, openNow: false }).length;
  if (text.trim() && (urgent || words >= 5 || matches === 0)) {
    store.set({ query: urgent ? text : '', savedOnly: false });
    for (const input of dom.queryInputs) if (input.id !== 'hero-q') input.value = urgent ? text : '';
    if (describeInNavigator(text, { fromSearch: true })) return;
  }
  store.set({ query: text, savedOnly: false });
  goToResults();
});

$('#q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { clearTimeout(queryTimer); store.set({ query: e.target.value }); }
  if (e.key === 'Escape' && e.target.value) { e.target.value = ''; store.set({ query: '' }); }
});

function goToResults() {
  dom.findTitle.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  dom.findTitle.focus({ preventScroll: true });
}

for (const [key, select] of Object.entries(dom.selects)) {
  select.addEventListener('change', () => {
    if (key === 'sort' && select.value === 'distance' && !store.get().userLocation) {
      store.set({ sort: 'distance' });
      locate(null);
      return;
    }
    store.set({ [key]: select.value });
  });
}

dom.viewButtons.forEach((b) => b.addEventListener('click', () => {
  const swap = () => store.set({ view: b.dataset.view });
  // List and map trade places with a cross-fade where the browser supports it.
  if (document.startViewTransition && !reducedMotion.matches && store.get().view !== b.dataset.view) document.startViewTransition(swap);
  else swap();
  dom.body.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
}));

dom.filtersToggle.addEventListener('click', () => {
  const open = dom.controls.classList.toggle('is-open');
  dom.filtersToggle.setAttribute('aria-expanded', String(open));
});

dom.navToggle.addEventListener('click', () => {
  const open = dom.nav.classList.toggle('is-open');
  dom.navToggle.setAttribute('aria-expanded', String(open));
});
dom.nav.addEventListener('click', (e) => {
  if (e.target.closest('a')) { dom.nav.classList.remove('is-open'); dom.navToggle.setAttribute('aria-expanded', 'false'); }
});

const guide = createGuide(dom.guide, {
  countFor: (f) => filterResources(RESOURCES, { ...store.get(), query: '', savedOnly: false, categories: f.categories, insurance: f.insurance, cost: 'any' }).length,
  onApply: (f) => {
    store.set({ query: '', savedOnly: false, cost: 'any', categories: f.categories, insurance: f.insurance });
    goToResults();
  },
});

// A tear-off tab lifts as it's pulled. It never delays what the tab does: calls
// and links go ahead at once, and the animation plays alongside.
function tear(tab) {
  if (reducedMotion.matches) return;
  tab.classList.remove('is-torn');
  void tab.offsetWidth;
  tab.classList.add('is-torn');
  tab.addEventListener('animationend', () => tab.classList.remove('is-torn'), { once: true });
}

// One delegated handler for every action button on the page.
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a');
  if (!t) return;
  if (t.matches('.pull-tab, .tab')) tear(t);
  const state = store.get();

  if (t.dataset.open) {
    e.preventDefault();
    if (dom.detail.open && state.openId === t.dataset.open) return;
    openDetail(t.dataset.open, t);
  } else if (t.dataset.save) {
    toggleSaved(t.dataset.save);
  } else if (t.dataset.share) {
    shareResource(byId.get(t.dataset.share), toast);
  } else if (t.dataset.copy) {
    copyText(t.dataset.copy).then((ok) => toast(ok ? tr('toast.copied', 'Address copied') : tr('toast.copyFail', 'Couldn’t copy the address')));
  } else if (t.dataset.locate) {
    const id = t.dataset.locate;
    const locIndex = t.dataset.locIndex != null ? Number(t.dataset.locIndex) : undefined;
    if (dom.detail.open) dom.detail.close();
    store.set({ selectedId: id, ...(desktop.matches ? {} : { view: 'map' }) });
    if (!desktop.matches) dom.body.scrollIntoView({ behavior: 'auto', block: 'start' });
    showMap().then(() => map.focus(id, locIndex));
  } else if (t.dataset.chip) {
    const c = t.dataset.chip;
    if (c === 'all') store.set({ categories: new Set() });
    else {
      const next = new Set(state.categories);
      if (next.has(c)) next.delete(c); else next.add(c);
      store.set({ categories: next });
    }
    requestAnimationFrame(() => dom.chips.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
  } else if (t.dataset.routeCat) {
    store.set({ categories: new Set([t.dataset.routeCat]), query: '', savedOnly: false });
    requestAnimationFrame(() => dom.chips.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
    // The list is already filtered; the scroll waits a beat so the tab is seen tearing away.
    setTimeout(goToResults, reducedMotion.matches ? 0 : 220);
  } else if (t.dataset.remove) {
    const r = t.dataset.remove;
    if (r === 'query') store.set({ query: '' });
    else if (r.startsWith('cat:')) { const next = new Set(state.categories); next.delete(r.slice(4)); store.set({ categories: next }); }
    else if (r === 'saved') store.set({ savedOnly: false });
    else if (r === 'open') store.set({ openNow: false });
    else if (r === 'sort') store.set({ sort: 'recommended' });
    else store.set({ [r]: 'any' });
    dom.findTitle.focus({ preventScroll: true });
  } else if (t.dataset.action) {
    const a = t.dataset.action;
    if (a === 'open-guide') guide.open();
    else if (a === 'open-palette') palette?.open();
    else if (a === 'clear-query') { store.set({ query: '' }); $('#q').focus(); }
    else if (a === 'reset-filters' || a === 'show-all') {
      store.set({ query: '', categories: new Set(), cost: 'any', insurance: 'any', savedOnly: false, openNow: false, sort: state.userLocation ? state.sort : 'recommended' });
      dom.findTitle.focus({ preventScroll: true });
    } else if (a === 'show-saved') {
      store.set({ savedOnly: !state.savedOnly });
      goToResults();
    } else if (a === 'open-now') {
      store.set({ openNow: !state.openNow, savedOnly: false });
      if (!state.openNow) goToResults();
    } else if (a === 'describe-query') {
      describeInNavigator(state.query);
    } else if (a === 'toggle-lang') {
      switchLang(getLang() === 'es' ? 'en' : 'es');
    } else if (a === 'open-help') {
      if (dom.helpSheet && !dom.helpSheet.open) dom.helpSheet.showModal();
    }
  }
});

// List ↔ map hover sync (pointer and keyboard focus)
const hoverId = (e) => e.target.closest?.('.card')?.dataset.id;
dom.list.addEventListener('pointerover', (e) => { if (mapShown && desktop.matches) map.highlight(hoverId(e) || store.get().selectedId); });
dom.list.addEventListener('pointerleave', () => { if (mapShown) map.highlight(store.get().selectedId); });
dom.list.addEventListener('focusin', (e) => { if (mapShown && desktop.matches) map.highlight(hoverId(e) || store.get().selectedId); });

// Keyboard shortcut: "/" jumps to search
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
  e.preventDefault();
  $('#q').focus();
});

/* ---------- Header: solid once the page scrolls ---------- */
function initHeaderScroll() {
  const header = $('.site-header');
  if (!header) return;
  const mark = document.createElement('div');
  mark.setAttribute('aria-hidden', 'true');
  mark.style.cssText = 'position:absolute;top:0;height:1px;width:1px';
  document.body.prepend(mark);
  new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`)).observe(header);
  new IntersectionObserver(([e]) => header.classList.toggle('is-scrolled', !e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(mark);
}

/* ---------- Header: fold the section links into the menu when they don't fit ---------- */
function initNavFit() {
  const header = $('.site-header');
  const brand = header?.querySelector('.brand');
  const actions = header?.querySelector('.header-actions');
  if (!header || !brand || !actions || !dom.nav) return;
  const fit = () => {
    header.classList.remove('is-compact');
    if (getComputedStyle(dom.nav).position === 'absolute') return; // already a menu at this width
    const n = dom.nav.getBoundingClientRect();
    const b = brand.getBoundingClientRect();
    const inner = header.querySelector('.site-header__inner');
    const crowded = brand.scrollWidth > brand.clientWidth + 1 || b.right > n.left - 8 || n.right > actions.getBoundingClientRect().left - 8
      || (inner && inner.scrollWidth > inner.clientWidth + 1);
    header.classList.toggle('is-compact', crowded);
  };
  new ResizeObserver(fit).observe(header);
  document.fonts?.ready?.then(fit);
  return fit;
}

/* ---------- Layout observers ---------- */
// Keep the sticky toolbar height available to CSS (map height, scroll padding).
new ResizeObserver(([entry]) => {
  document.documentElement.style.setProperty('--toolbar-h', `${Math.ceil(entry.borderBoxSize?.[0]?.blockSize ?? dom.toolbar.offsetHeight)}px`);
}).observe(dom.toolbar);

// Add a shadow once the toolbar is stuck to the top.
const sentinel = document.createElement('div');
sentinel.setAttribute('aria-hidden', 'true');
dom.toolbar.before(sentinel);
new IntersectionObserver(([entry]) => dom.toolbar.classList.toggle('is-stuck', !entry.isIntersecting)).observe(sentinel);

// Load the map only when it is about to be seen.
new IntersectionObserver((entries) => {
  if (entries.some((e) => e.isIntersecting)) showMap();
}, { rootMargin: '600px 0px' }).observe(dom.mapPanel);

desktop.addEventListener('change', () => applyView(store.get()));

/* ---------- Open right now (the gold note) ---------- */
function renderOpenNote() {
  if (!dom.openNote) return;
  const now = richmondNow();
  const pts = heroPoints(RESOURCES);
  const open = pts.filter((p) => walkInStatus(p.openHours, now).status === 'open').length;
  const big = dom.openNote.querySelector('[data-open-count]');
  const small = dom.openNote.querySelector('[data-open-when]');
  const time = formatClock(now.time);
  const day = getLang() === 'es' ? ({ Mon: 'lun', Tue: 'mar', Wed: 'mié', Thu: 'jue', Fri: 'vie', Sat: 'sáb', Sun: 'dom' })[now.weekday] : now.weekday;
  if (big) big.textContent = open ? t('open.count', `${open} locations open now`, { n: open }) : t('open.none', 'None open right now');
  if (small) small.textContent = t('open.when', `Open by their listed hours, Richmond time (${day} ${time}). Call first.`, { day, time, total: pts.length });
  dom.openNote.dataset.anyOpen = open ? 'true' : 'false';
}

function renderHeroCaption() {
  const el = $('[data-hero-map-count]');
  if (!el) return;
  const pts = heroPoints(RESOURCES);
  const places = new Set(pts.map((p) => p.id)).size;
  el.textContent = t('hero.mapCaption', `${pts.length} checked locations from ${places} places, placed by their real coordinates.`, { n: pts.length, places });
}

/* ---------- Language switch ---------- */
function syncLangChrome() {
  const es = getLang() === 'es';
  applyStatic(document);
  renderHeroCaption();
  if (dom.langBtn) {
    const label = dom.langBtn.querySelector('[data-lang-label]');
    if (label) label.textContent = es ? 'English' : 'Español';
    const short = dom.langBtn.querySelector('[data-lang-short]');
    if (short) short.textContent = es ? 'EN' : 'ES';
    dom.langBtn.setAttribute('lang', es ? 'en' : 'es');
    dom.langBtn.setAttribute('aria-label', es ? 'View in English' : 'Ver en español');
  }
  if (dom.langNote) {
    dom.langNote.hidden = !es;
    dom.langNote.textContent = es ? t('find.langNote', '') : '';
  }
  $$('[data-reviewed]').forEach((el) => { el.textContent = formatDate(DATA_REVIEWED, { lang: getLang() }); el.setAttribute('datetime', DATA_REVIEWED); });
}

function switchLang(lang) {
  // Apply any query still waiting on the typing debounce, so it isn't overwritten.
  clearTimeout(queryTimer);
  const q = $('#q');
  if (q && q.value !== store.get().query) store.set({ query: q.value });
  setLang(lang, { storage, doc: document });
  syncLangChrome();
  initSelects();
  renderRoute();
  renderLimits();
  renderOpenNote();
  forceRerender();
  lastAlertQuery = null;
  store.set({ lang });
  requestAnimationFrame(() => fitNav?.());
  toast(lang === 'es' ? t('toast.lang', 'Interfaz en español') : 'Showing the site in English');
}

/* ---------- Urgent help on phones: a button that appears once the strip scrolls away ---------- */
function initHelpSheet() {
  if (!dom.helpFab || !dom.helpSheet || !dom.urgentBar) return;
  dom.helpFab.hidden = false;
  new IntersectionObserver(([e]) => dom.helpFab.classList.toggle('is-shown', !e.isIntersecting)).observe(dom.urgentBar);
  // While an emergency message with its own 911 / 988 button is on screen, step aside.
  const seen = new Set();
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
    for (const el of seen) if (!el.isConnected || el.hidden) seen.delete(el);
    dom.helpFab.classList.toggle('is-stepped-aside', seen.size > 0);
  }, { threshold: 0.4 });
  const observeAlerts = () => document.querySelectorAll('.ask-alert, [data-query-alert]:not([hidden])').forEach((el) => watch.observe(el));
  new MutationObserver(observeAlerts).observe(document.querySelector('main') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  dom.helpSheet.addEventListener('click', (e) => {
    if (e.target === dom.helpSheet || e.target.closest('[data-close-help]')) dom.helpSheet.close();
  });
  dom.helpSheet.addEventListener('close', () => dom.helpFab.focus({ preventScroll: true }));
}

/* ---------- Boot ---------- */
syncLangChrome();
initSelects();
renderRoute();
renderLimits();
renderOpenNote();
setInterval(renderOpenNote, 60000);
try { initHelpSheet(); } catch (err) { console.error(err); }
try {
  renderHeroMap($('[data-hero-map]'), $('[data-hero-legend]'), $('[data-hero-map-count]'), RESOURCES, { reducedMotion: reducedMotion.matches });
  renderHeroCaption();
  renderHeroFacts($('[data-hero-facts]'), RESOURCES, DATA_REVIEWED);
} catch (err) {
  // The hero map is decoration on top of a working directory; never let it stop the page.
  console.error(err);
}
try {
  renderWeekChart($('[data-week]'), {
    points: heroPoints(RESOURCES),
    now: richmondNow(),
    onOpen: (id, trigger) => openDetail(id, trigger),
    ledeEl: $('[data-week-lede]'),
    unlistedEl: $('[data-week-unlisted]'),
  });
} catch (err) {
  // The week chart is an extra view of the same data; never let it stop the page.
  console.error(err);
}
initHeaderScroll();
let fitNav = null;
try { fitNav = initNavFit(); } catch (err) { console.error(err); }
let palette = null;
try { palette = createPalette({ resources: RESOURCES, onOpen: (id) => openDetail(id) }); } catch (err) { console.error(err); }
render(store.get(), null, null);
try {
  initOffline({
    win: window,
    banner: $('[data-offline-banner]'),
    note: $('[data-offline-note]'),
    updated: formatDate(DATA_REVIEWED),
    announce: toast,
  });
} catch (err) {
  // Offline support is an extra; the directory must work without it.
  console.error(err);
}
