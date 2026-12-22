/** About page: the week-by-hour chart, from the same listings as the directory. */
import { RESOURCES, DATA_REVIEWED } from '../assets/js/data/resources.js';
import { heroPoints, richmondNow } from '../assets/js/ui/hero-map.js';
import { renderWeekChart } from '../assets/js/ui/week-chart.js';
import { formatDate } from '../assets/js/lib/format.js';

document.querySelectorAll('[data-reviewed]').forEach((el) => {
  el.textContent = formatDate(DATA_REVIEWED);
  el.setAttribute('datetime', DATA_REVIEWED);
});

try {
  renderWeekChart(document.querySelector('[data-week]'), {
    points: heroPoints(RESOURCES),
    now: richmondNow(),
    // Places open in the chosen hour link back to their listing in the directory.
    onOpen: (id) => { window.location.href = `../?r=${encodeURIComponent(id)}`; },
    ledeEl: document.querySelector('[data-week-lede]'),
    unlistedEl: document.querySelector('[data-week-unlisted]'),
  });
} catch (err) {
  // The chart is an extra view of the same data; the page still reads without it.
  console.error(err);
}
