/**
 * "The week, hour by hour": a heat grid of how many checked locations are
 * open at each hour, from their listed hours. Days are columns and hours are
 * rows, so it fits a phone without sideways scrolling.
 *
 * It's a real <table> of buttons. One cell is in the tab order at a time;
 * arrow keys, Home and End move between cells. Selecting a cell lists the
 * places open then, each with a button that opens its details.
 */
import { esc } from '../lib/format.js';
import { DAYS } from '../lib/hours.js';
import { weekGrid, weekFacts, defaultCell, hourLabel, DAY_NAMES, DAY_SHORT } from '../lib/week.js';
import { formatClock } from '../lib/navigator/explain.js';

/** 0–4 heat level; 0 is reserved for "nothing open". */
export function heatLevel(count, max) {
  if (!count || !max) return 0;
  return Math.max(1, Math.min(4, Math.ceil((count / max) * 4)));
}

const placesWord = (n) => (n === 1 ? 'place' : 'places');

export function ledeText(f) {
  const weekend = f.weekendCount === 0 ? 'none lists weekend hours' : `${f.weekendCount} ${f.weekendCount === 1 ? 'opens' : 'open'} on a weekend`;
  return `Of the ${f.listed} checked locations that list their hours, ${f.eveningCount} ${f.eveningCount === 1 ? 'stays' : 'stay'} open past 5 p.m. on a weekday, and ${weekend}.`;
}

export function renderWeekChart(root, { points, now, onOpen = () => {}, ledeEl = null, unlistedEl = null }) {
  if (!root) return null;
  const grid = weekGrid(points);
  const facts = weekFacts(points);
  if (ledeEl) ledeEl.textContent = ledeText(facts);
  if (unlistedEl) {
    unlistedEl.textContent = facts.unlisted
      ? `${facts.unlisted} more ${facts.unlisted === 1 ? 'location doesn’t' : 'locations don’t'} list hours and ${facts.unlisted === 1 ? 'isn’t' : 'aren’t'} counted; call ahead.`
      : '';
  }

  const hours = grid.days[0].cells.map((c) => c.hour);
  const byKey = new Map();
  for (const d of grid.days) for (const c of d.cells) byKey.set(`${d.day}-${c.hour}`, c);

  const head = DAYS.map((d) => `<th scope="col"><abbr title="${DAY_NAMES[d]}">${DAY_SHORT[d]}</abbr></th>`).join('');
  const rows = hours.map((hour) => {
    const tds = DAYS.map((day) => {
      const cell = byKey.get(`${day}-${hour}`);
      const n = cell.open.length;
      const label = `${DAY_NAMES[day]}, ${hourLabel(hour)}: ${n === 0 ? 'nothing open' : `${n} ${placesWord(n)} open`}`;
      return `<td><button type="button" class="week-cell" data-day="${day}" data-hour="${hour}" data-level="${heatLevel(n, grid.max)}" tabindex="-1" aria-pressed="false" aria-label="${esc(label)}">${n || ''}</button></td>`;
    }).join('');
    return `<tr><th scope="row">${hourLabel(hour)}</th>${tds}</tr>`;
  }).join('');

  root.innerHTML = `
    <table class="week-table">
      <caption class="visually-hidden">Number of checked locations open at each hour of the week, from listed hours. Select a cell to list them.</caption>
      <thead><tr><td></td>${head}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="week-legend" aria-hidden="true"><span>Fewer</span><i data-level="1"></i><i data-level="2"></i><i data-level="3"></i><i data-level="4"></i><span>More open</span><span class="week-legend__none"><i data-level="0"></i>Nothing open</span></div>
    <div class="week-panel" aria-live="polite" data-week-panel></div>`;

  const panel = root.querySelector('[data-week-panel]');
  const buttons = [...root.querySelectorAll('.week-cell')];
  const start = defaultCell(now);
  let current = null;

  function select(day, hour, { focus = false } = {}) {
    const btn = root.querySelector(`.week-cell[data-day="${day}"][data-hour="${hour}"]`);
    if (!btn) return;
    if (current) { current.tabIndex = -1; current.setAttribute('aria-pressed', 'false'); }
    btn.tabIndex = 0;
    btn.setAttribute('aria-pressed', 'true');
    current = btn;
    if (focus) btn.focus();
    const cell = byKey.get(`${day}-${hour}`);
    const isNow = start.isNow && day === start.day && hour === start.hour;
    const when = `${DAY_NAMES[day]} at ${formatClock(cell.time)}`;
    const items = cell.open.map(({ point, until }) => `
      <li>
        <button type="button" class="week-panel__place" data-open="${esc(point.id)}">
          <span class="week-panel__name">${esc(point.name)}</span>
          ${point.label && !point.name.includes(point.label) ? `<span class="week-panel__loc">${esc(point.label)}</span>` : ''}
          <span class="week-panel__until">Until ${formatClock(until)}</span>
        </button>
      </li>`).join('');
    panel.innerHTML = `
      <p class="week-panel__when">${isNow ? '<span class="week-panel__now">Right now</span> ' : ''}${esc(when)}: <strong>${cell.open.length === 0 ? 'nothing open' : `${cell.open.length} ${placesWord(cell.open.length)} open`}</strong></p>
      ${cell.open.length ? `<ul class="week-panel__list">${items}</ul>` : '<p class="week-panel__empty">No checked location lists hours then. For a mental health crisis, call or text <a href="tel:988">988</a> any hour. In an emergency, call <a href="tel:911">911</a>. Hospital emergency departments must screen and stabilize anyone with an emergency, whether or not they can pay.</p>'}`;
  }

  root.addEventListener('click', (e) => {
    const cellBtn = e.target.closest('.week-cell');
    if (cellBtn) { select(cellBtn.dataset.day, Number(cellBtn.dataset.hour)); return; }
    const place = e.target.closest('[data-open]');
    if (place) onOpen(place.dataset.open, place);
  });

  root.addEventListener('keydown', (e) => {
    const btn = e.target.closest('.week-cell');
    if (!btn) return;
    let d = DAYS.indexOf(btn.dataset.day);
    let h = hours.indexOf(Number(btn.dataset.hour));
    switch (e.key) {
      case 'ArrowRight': d = Math.min(DAYS.length - 1, d + 1); break;
      case 'ArrowLeft': d = Math.max(0, d - 1); break;
      case 'ArrowDown': h = Math.min(hours.length - 1, h + 1); break;
      case 'ArrowUp': h = Math.max(0, h - 1); break;
      case 'Home': d = 0; break;
      case 'End': d = DAYS.length - 1; break;
      default: return;
    }
    e.preventDefault();
    select(DAYS[d], hours[h], { focus: true });
  });

  select(start.day, start.hour);
  return { select, buttons, grid, facts };
}
