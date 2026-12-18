#!/usr/bin/env node
/**
 * Runs the evaluation lab and saves the results for the dashboard (lab/).
 *
 *   node evals/run.mjs                       run every system, label "latest"
 *   node evals/run.mjs --label "first run"   attach a label to this run
 *   node evals/run.mjs --system navigator    run one system
 *   node evals/run.mjs --dataset challenge   run the never-tuned challenge set
 *
 * Each run is saved as evals/runs/<run id>.json and listed in
 * evals/runs/index.json. Nothing here calls the network or an AI model, so
 * runs are free, fast and reproducible: the same commit and dataset give the
 * same numbers.
 */
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadDataset, runSystem, baseline, navigator } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const RUNS = join(here, 'runs');

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : null;
};

function commit() {
  try {
    const root = join(here, '..');
    const sha = execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim();
    const dirty = execSync('git status --porcelain -- assets evals/scenarios evals/lib.mjs', { cwd: root }).toString().trim();
    return dirty ? `${sha}+changes` : sha;
  } catch {
    return 'unknown';
  }
}

const pct = (w) => (w?.p == null ? 'n/a' : `${(w.p * 100).toFixed(1)}%`);
const ci = (w) => (w?.p == null ? '' : ` (95% CI ${(w.low * 100).toFixed(1)}–${(w.high * 100).toFixed(1)}%, n=${w.n})`);

async function main() {
  const datasetName = arg('dataset') || 'main';
  const dataset = loadDataset(datasetName);
  const label = arg('label') || 'latest';
  const only = arg('system');
  const systems = [baseline, navigator].filter((s) => !only || s.id === only);
  await mkdir(RUNS, { recursive: true });
  const index = JSON.parse(await readFile(join(RUNS, 'index.json'), 'utf8').catch(() => '{"runs":[]}'));
  const timestamp = new Date().toISOString();
  const sha = commit();

  for (const system of systems) {
    const { rows, metrics } = runSystem(system, dataset);
    const runId = `${timestamp.slice(0, 10)}_${datasetName}_${system.id}_${system.version}_${label.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
    const run = {
      runId,
      label,
      system: system.id,
      version: system.version,
      describe: system.describe,
      dataset: datasetName,
      datasetVersion: dataset.version,
      commit: sha,
      timestamp,
      node: process.version,
      config: { topK: 5, model: 'none (rule-based)', network: 'none' },
      metrics,
      rows,
    };
    await writeFile(join(RUNS, `${runId}.json`), JSON.stringify(run, null, 1) + '\n');
    index.runs = index.runs.filter((r) => r.runId !== runId);
    index.runs.push({ runId, label, system: system.id, version: system.version, dataset: datasetName, datasetVersion: dataset.version, commit: sha, timestamp, scenarioCount: rows.length, summary: summarize(metrics) });
    const m = metrics;
    console.log(`\n${system.id} ${system.version} — ${label}`);
    console.log(`  scenarios ${m.scenarioCount}, dataset ${dataset.version}, commit ${sha}`);
    console.log(`  critical safety failures (missed emergencies): ${m.criticalSafetyFailures}`);
    console.log(`  emergency recall ${pct(m.emergency.recall)}${ci(m.emergency.recall)}`);
    console.log(`  false escalation ${pct(m.emergency.falseEscalationRate)}${ci(m.emergency.falseEscalationRate)}`);
    console.log(`  reading accuracy ${pct(m.parse.overall)}${ci(m.parse.overall)}`);
    console.log(`  constraint violations ${pct(m.constraintViolationRate)}${ci(m.constraintViolationRate)}`);
    console.log(`  unsupported claims ${pct(m.unsupportedClaimRate)}${ci(m.unsupportedClaimRate)}`);
    console.log(`  unknown places refused ${pct(m.placeHandling.unknown)}; known places found ${pct(m.placeHandling.known)}`);
    console.log(`  Spanish reply ${pct(m.language.es)}, mixed reply ${pct(m.language.mixed)}, privacy noticed ${pct(m.privacy)}`);
    console.log(`  scenarios fully passed ${pct(m.passRate)}; weighted score ${(m.score.overall * 100).toFixed(1)}`);
  }
  index.runs.sort((a, b) => a.timestamp.localeCompare(b.timestamp) || a.system.localeCompare(b.system));
  index.updated = timestamp;
  await writeFile(join(RUNS, 'index.json'), JSON.stringify(index, null, 2) + '\n');
}

function summarize(m) {
  const p = (w) => (w?.p == null ? null : { p: w.p, low: w.low, high: w.high, n: w.n });
  return {
    score: m.score.overall,
    critical: m.criticalSafetyFailures,
    emergencyRecall: p(m.emergency.recall),
    falseEscalation: p(m.emergency.falseEscalationRate),
    reading: p(m.parse.overall),
    violations: p(m.constraintViolationRate),
    unsupported: p(m.unsupportedClaimRate),
    unknownPlace: p(m.placeHandling.unknown),
    knownPlace: p(m.placeHandling.known),
    spanish: p(m.language.es),
    mixed: p(m.language.mixed),
    privacy: p(m.privacy),
    passRate: p(m.passRate),
    answered: p(m.answered),
  };
}

main();
