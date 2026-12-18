#!/usr/bin/env node
/**
 * Builds the SQL that mirrors assets/js/data/resources.js into the Supabase database.
 *
 * resources.js stays the single source of truth. Supabase is a read-only copy that the
 * care navigator (supabase/functions/navigator) searches. After you change a listing:
 *
 *   node scripts/sync-supabase.mjs > /tmp/sync.sql
 *
 * then run that SQL in the Supabase SQL editor (or ask Claude to run it through the
 * Supabase connector). It runs in one transaction: listings removed from the file are
 * removed from the database, and every other listing is replaced with the file's version.
 */
import { RESOURCES, MEDICAID_LIMITS_2026 } from '../assets/js/data/resources.js';

/** Quote a value as a SQL literal. */
export function lit(v) {
  if (v === undefined || v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null';
  return `'${String(v).replace(/'/g, "''")}'`;
}
const json = (v) => `${lit(JSON.stringify(v ?? []))}::jsonb`;
const textArray = (a) => `array[${(a || []).map(lit).join(',')}]::text[]`;

export function resourceRow(r) {
  const v = r.verification || {};
  return `(${[
    lit(r.id), lit(r.name), textArray(r.aka), lit(r.org), lit(r.kind), textArray(r.categories),
    lit(r.cost), lit(r.costLabel), lit(r.costNote),
    lit(r.accepts?.uninsured ?? null), lit(r.accepts?.medicaid ?? null), lit(r.accepts?.private ?? null),
    lit(r.access), lit(r.alert), lit(r.summary),
    json(r.services), json(r.eligibility), json(r.howToStart), json(r.bring),
    lit(r.phone), json(r.phones), lit(r.sms), lit(r.website), json(r.links), textArray(r.tags), lit(r.offMapNote),
    lit(v.status), `${lit(v.checked)}::date`, lit(v.note), json(v.sources),
  ].join(', ')})`;
}

export function locationRows(r) {
  return (r.locations || []).map((l, i) => `(${[
    lit(r.id), i, lit(l.label), lit(l.street), lit(l.city), lit(l.zip), lit(l.area), lit(l.phone),
    lit(l.lat), lit(l.lng), json(l.hours), lit(l.notes),
  ].join(', ')})`);
}

export function buildSyncSql(resources = RESOURCES, medicaid = MEDICAID_LIMITS_2026) {
  const ids = resources.map((r) => lit(r.id)).join(', ');
  const locs = resources.flatMap(locationRows);
  return `begin;
delete from public.resources where id not in (${ids});
delete from public.locations where resource_id in (${ids});
insert into public.resources (
  id, name, aka, org, kind, categories, cost, cost_label, cost_note,
  accepts_uninsured, accepts_medicaid, accepts_private, access, alert, summary,
  services, eligibility, how_to_start, bring, phone, phones, sms, website, links, tags, off_map_note,
  verification_status, verification_checked, verification_note, verification_sources
) values
${resources.map(resourceRow).join(',\n')}
on conflict (id) do update set
  name = excluded.name, aka = excluded.aka, org = excluded.org, kind = excluded.kind,
  categories = excluded.categories, cost = excluded.cost, cost_label = excluded.cost_label,
  cost_note = excluded.cost_note, accepts_uninsured = excluded.accepts_uninsured,
  accepts_medicaid = excluded.accepts_medicaid, accepts_private = excluded.accepts_private,
  access = excluded.access, alert = excluded.alert, summary = excluded.summary,
  services = excluded.services, eligibility = excluded.eligibility, how_to_start = excluded.how_to_start,
  bring = excluded.bring, phone = excluded.phone, phones = excluded.phones, sms = excluded.sms,
  website = excluded.website, links = excluded.links, tags = excluded.tags, off_map_note = excluded.off_map_note,
  verification_status = excluded.verification_status, verification_checked = excluded.verification_checked,
  verification_note = excluded.verification_note, verification_sources = excluded.verification_sources,
  synced_at = now();
${locs.length ? `insert into public.locations (resource_id, position, label, street, city, zip, area, phone, lat, lng, hours, notes) values
${locs.join(',\n')};` : ''}
insert into public.reference_values (key, value) values ('medicaid_limits', ${json(medicaid)})
on conflict (key) do update set value = excluded.value, synced_at = now();
commit;
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.stdout.write(buildSyncSql());
}
