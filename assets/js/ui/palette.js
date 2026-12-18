/**
 * Command palette (⌘K / Ctrl+K, or the header's Search button): jump to any
 * place or section from the keyboard. Searches the same index as the directory,
 * shows live open/closed status, and opens the listing's details.
 */
import { CATEGORY_BY_ID } from '../data/taxonomy.js';
import { filterResources } from '../lib/search.js';
import { esc } from '../lib/format.js';
import { richmondNow, walkInStatus } from './hero-map.js';
import { formatClock } from '../lib/navigator/explain.js';
import { icon } from './icons.js';

const ACTIONS = [
  { id: 'ask', label: 'Describe your situation', hint: 'Get matched in your own words, English or Spanish', icon: 'messages-square', href: '#ask' },
  { id: 'guide', label: 'Help me choose', hint: 'Two quick questions narrow the list', icon: 'circle-help', click: '.route__unsure' },
  { id: 'find', label: 'Browse all places', hint: 'List and map, with filters', icon: 'list', href: '#find' },
  { id: 'coverage', label: 'Check Medicaid income limits', hint: 'Free coverage you may qualify for', icon: 'shield-check', href: '#coverage' },
  { id: 'urgent', label: 'Urgent help: 911, 988, 211', hint: 'Crisis and emergency numbers', icon: 'siren', href: '#urgent' },
];

function statusOf(r, now) {
  const statuses = (r.locations || []).map((l) => walkInStatus(l.openHours, now));
  const open = statuses.find((s) => s.status === 'open');
  if (open) return { cls: 'open', text: `Open until ${formatClock(open.until)}` };
  if (statuses.some((s) => s.status === 'closed')) return { cls: 'closed', text: 'Closed now' };
  return null;
}

export function createPalette({ resources, onOpen }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'palette';
  dialog.setAttribute('aria-label', 'Search places and sections');
  dialog.innerHTML = `
    <div class="palette__field">
      ${icon('search', { size: 20 })}
      <input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="Search a need, a clinic or a ZIP code" autocomplete="off" spellcheck="false" data-palette-input>
      <kbd class="palette__esc">Esc</kbd>
    </div>
    <ul class="palette__list" id="palette-list" role="listbox" aria-label="Results" data-palette-list></ul>
    <p class="palette__foot" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> to move <kbd>Enter</kbd> to open</p>`;
  document.body.append(dialog);

  const input = dialog.querySelector('[data-palette-input]');
  const list = dialog.querySelector('[data-palette-list]');
  let items = [];
  let active = 0;

  function render() {
    const q = input.value.trim();
    const now = richmondNow();
    if (!q) {
      items = ACTIONS.map((a) => ({ type: 'action', ...a }));
    } else {
      const found = filterResources(resources, { query: q, categories: new Set(), cost: 'any', insurance: 'any', sort: 'recommended' }).slice(0, 7);
      items = found.map(({ resource: r }) => ({ type: 'place', id: r.id, label: r.name, hint: r.kind, cat: CATEGORY_BY_ID[r.categories[0]], status: statusOf(r, now) }));
      if (!items.length) items = [{ type: 'action', ...ACTIONS[0], label: `Describe “${q}” instead`, hint: 'The navigator understands full sentences' }];
    }
    active = Math.min(active, items.length - 1);
    list.innerHTML = items.map((it, i) => `
      <li role="option" id="pal-${i}" class="palette__item" aria-selected="${i === active}" data-index="${i}">
        ${it.type === 'place'
          ? `<span class="palette__dot" style="--c:${it.cat?.color || '#59655f'}" aria-hidden="true"></span>`
          : `<span class="palette__icon" aria-hidden="true">${icon(it.icon, { size: 18 })}</span>`}
        <span class="palette__text"><strong>${esc(it.label)}</strong><small>${esc(it.hint || '')}</small></span>
        ${it.status ? `<span class="palette__status palette__status--${it.status.cls}">${esc(it.status.text)}</span>` : ''}
      </li>`).join('');
    input.setAttribute('aria-activedescendant', items.length ? `pal-${active}` : '');
  }

  function choose(i) {
    const it = items[i];
    if (!it) return;
    dialog.close();
    if (it.type === 'place') onOpen(it.id);
    else if (it.click) document.querySelector(it.click)?.click();
    else {
      const target = document.querySelector(it.href);
      target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target?.querySelector('textarea, input, h2')?.focus({ preventScroll: true });
    }
  }

  input.addEventListener('input', () => { active = 0; render(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; render(); list.children[active]?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; render(); list.children[active]?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
  });
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-index]'); if (li) choose(Number(li.dataset.index)); });
  list.addEventListener('pointermove', (e) => { const li = e.target.closest('[data-index]'); if (li && Number(li.dataset.index) !== active) { active = Number(li.dataset.index); render(); } });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  function open() {
    if (dialog.open) return;
    input.value = '';
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      if (document.querySelector('dialog[open]:not(.palette)')) return;
      e.preventDefault();
      open();
    }
  });
  return { open };
}
