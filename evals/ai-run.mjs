#!/usr/bin/env node
/**
 * Scores the emergency screen three ways on the same scenarios:
 *   rules  — the live in-browser rules (screenEmergency)
 *   ai     — the model alone (evals/ai/screen.mjs)
 *   hybrid — rules OR model
 *
 *   ANTHROPIC_API_KEY=... node evals/ai-run.mjs                   blind sets 2 and 3 + practice set
 *   ANTHROPIC_API_KEY=... node evals/ai-run.mjs --datasets challenge3
 *
 * Results go to evals/ai-runs/<run id>.json and evals/ai-runs/index.json, and
 * appear in the lab. Runs on GitHub Actions (.github/workflows/ai-eval.yml) with
 * the key stored as a repository secret, so the key never touches the site.
 */
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadDataset, wilson } from './lib.mjs';
import { screenEmergency } from '../assets/js/lib/navigator/emergency.js';
import { aiScreen, combine, AI_SCREEN_VERSION, DEFAULT_MODEL } from './ai/screen.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'ai-runs');
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : null; };

/** Recall and false-alarm rate for one system over graded rows. Exported for tests. */
export function score(rows, key) {
  const em = rows.filter((r) => r.expected);
  const calm = rows.filter((r) => !r.expected);
  const caught = em.filter((r) => r[key]).length;
  const alarms = calm.filter((r) => r[key]).length;
  return {
    caught, emergencies: em.length, recall: wilson(caught, em.length),
    falseAlarms: alarms, calm: calm.length, falseAlarmRate: wilson(alarms, calm.length),
    missed: em.filter((r) => !r[key]).map((r) => r.id),
    alarmed: calm.filter((r) => r[key]).map((r) => r.id),
  };
}

/** Runs all three systems over a dataset. `screen` is injectable for tests. */
export async function evaluate(dataset, screen, { concurrency = 4 } = {}) {
  const rows = new Array(dataset.scenarios.length);
  let next = 0;
  async function worker() {
    while (next < dataset.scenarios.length) {
      const i = next++;
      const s = dataset.scenarios[i];
      const rules = screenEmergency(s.text).action;
      const ai = await screen(s.text);
      rows[i] = { id: s.id, lang: s.lang, text: s.text, expected: s.expect.emergency, kind: s.expect.kind || null, rulesAction: rules, aiAction: ai.action, aiKind: ai.kind, aiParsed: ai.parsed, hybridAction: combine(rules, ai.action), rules: Boolean(rules), ai: Boolean(ai.action), hybrid: Boolean(combine(rules, ai.action)) };
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return { rows, metrics: { rules: score(rows, 'rules'), ai: score(rows, 'ai'), hybrid: score(rows, 'hybrid') }, unparsed: rows.filter((r) => !r.aiParsed).length };
}

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) { console.error('Set ANTHROPIC_API_KEY (on GitHub: Settings → Secrets and variables → Actions).'); process.exit(1); }
  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  const names = (arg('datasets') || 'challenge3,challenge2,main').split(',');
  const label = arg('label') || 'latest';
  let sha = 'unknown';
  try { sha = execSync('git rev-parse --short HEAD', { cwd: join(here, '..') }).toString().trim(); } catch { /* not a checkout */ }
  await mkdir(OUT, { recursive: true });
  const index = JSON.parse(await readFile(join(OUT, 'index.json'), 'utf8').catch(() => '{"runs":[]}'));
  const timestamp = new Date().toISOString();

  for (const name of names) {
    const dataset = loadDataset(name);
    const { rows, metrics, unparsed } = await evaluate(dataset, (t) => aiScreen(t, { apiKey, model }));
    const runId = `${timestamp.slice(0, 10)}_${name}_${AI_SCREEN_VERSION}_${model}_${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
    const blind = name.startsWith('challenge');
    await writeFile(join(OUT, `${runId}.json`), JSON.stringify({ runId, label, version: AI_SCREEN_VERSION, model, dataset: name, datasetVersion: dataset.version, blind, commit: sha, timestamp, unparsed, metrics, rows }, null, 1));
    index.runs = index.runs.filter((r) => r.runId !== runId);
    index.runs.push({ runId, label, version: AI_SCREEN_VERSION, model, dataset: name, datasetVersion: dataset.version, blind, commit: sha, timestamp, unparsed, metrics: Object.fromEntries(Object.entries(metrics).map(([k, m]) => [k, { caught: m.caught, emergencies: m.emergencies, recall: m.recall, falseAlarms: m.falseAlarms, calm: m.calm, falseAlarmRate: m.falseAlarmRate }])) });
    const line = (k) => `${k.padEnd(7)} caught ${metrics[k].caught}/${metrics[k].emergencies}  false alarms ${metrics[k].falseAlarms}/${metrics[k].calm}`;
    console.log(`\n${name} (${blind ? 'blind' : 'practice'}, ${dataset.version}) — ${model}\n  ${line('rules')}\n  ${line('ai')}\n  ${line('hybrid')}${unparsed ? `\n  ${unparsed} unreadable model replies (counted as 911)` : ''}`);
  }
  await writeFile(join(OUT, 'index.json'), JSON.stringify(index, null, 1));
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
