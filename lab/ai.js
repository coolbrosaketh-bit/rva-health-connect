/**
 * Lab section: rules vs AI vs hybrid on the emergency screen.
 * Reads evals/ai-runs/index.json (written by evals/ai-run.mjs on GitHub Actions)
 * and the rules-only run on blind set 3 from evals/runs/.
 */
const el = document.querySelector('[data-ai-results]');
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (w) => (w && w.p != null ? `${Math.round(w.p * 100)}%` : '—');
const ci = (w) => (w && w.p != null ? `95% CI ${(w.low * 100).toFixed(0)}–${(w.high * 100).toFixed(0)}%` : '');
const NAMES = { rules: 'Rules only (live)', ai: 'AI only', hybrid: 'Rules + AI' };

async function load() {
  if (!el) return;
  try {
    const [ai, rules] = await Promise.all([
      fetch('../evals/ai-runs/index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { runs: [] })),
      fetch('../evals/runs/index.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : { runs: [] })),
    ]);
    const runs = (ai.runs || []).filter((r) => r.blind).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    const latestBySet = new Map();
    for (const r of runs) if (!latestBySet.has(r.dataset)) latestBySet.set(r.dataset, r);

    if (!latestBySet.size) {
      const base = (rules.runs || []).filter((r) => r.dataset === 'challenge3').sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
      const m = base?.summary;
      el.innerHTML = `
        <p class="lab-p"><strong>No AI runs yet.</strong> The scoring pipeline is built and tested; it needs an Anthropic API key saved as a GitHub secret before the first run.</p>
        ${base ? `<p class="lab-p">For reference, the rules alone on blind set 3: <strong>${esc(pct(m?.emergencyRecall))}</strong> of emergencies caught (${esc(ci(m?.emergencyRecall))}), false alarms on ${esc(pct(m?.falseEscalation))} of calm requests.</p>` : ''}`;
      return;
    }

    el.innerHTML = [...latestBySet.values()].map((r) => `
      <h3 class="lab-h3">${esc(r.dataset === 'challenge3' ? 'Blind set 3' : r.dataset === 'challenge2' ? 'Blind set 2' : r.dataset)} · ${esc(r.model)}</h3>
      <div class="lab-table-wrap"><table class="lab-table">
        <caption class="visually-hidden">Emergencies caught and false alarms for each system on ${esc(r.dataset)}</caption>
        <thead><tr><th scope="col">System</th><th scope="col">Emergencies caught</th><th scope="col">False alarms</th></tr></thead>
        <tbody>${['rules', 'ai', 'hybrid'].map((k) => {
          const m = r.metrics[k];
          return `<tr><th scope="row">${NAMES[k]}</th><td><strong>${m.caught} of ${m.emergencies}</strong> · ${pct(m.recall)} <small>${ci(m.recall)}</small></td><td><strong>${m.falseAlarms} of ${m.calm}</strong> · ${pct(m.falseAlarmRate)} <small>${ci(m.falseAlarmRate)}</small></td></tr>`;
        }).join('')}</tbody>
      </table></div>
      <p class="lab-fine">Run ${esc(new Date(r.timestamp).toLocaleString())}, commit ${esc(r.commit)}, dataset ${esc(r.datasetVersion)}${r.unparsed ? `, ${r.unparsed} unreadable replies counted as alarms` : ''}.</p>`).join('');
  } catch (err) {
    el.innerHTML = '<p class="lab-p">Couldn’t load the AI results.</p>';
  }
}
load();
