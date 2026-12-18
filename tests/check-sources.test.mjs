// The freshness checker, tested with a fake network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { phonesIn, listingPhones, htmlToText, checkAll, report } from '../scripts/check-sources.mjs';

const page = (html, status = 200) => async () => ({ ok: status < 400, status, headers: new Map([['content-type', 'text/html']]), text: async () => html });
const listing = (over = {}) => ({ id: 'x', name: 'Test Clinic', phone: '(804) 555-0100', website: 'https://example.org/', verification: { status: 'confirmed', checked: '2026-12-01', sources: [{ label: 'Site', url: 'https://example.org/contact' }] }, ...over });

test('finds phone numbers in many formats and ignores short codes', () => {
  assert.deepEqual([...phonesIn('Call (804) 555-0100, 804.555.0101, +1 804 555 0102 or 988')].sort(), ['8045550100', '8045550101', '8045550102']);
  assert.deepEqual([...listingPhones({ phone: '1-855-242-8282', phones: [{ number: '988' }] })], ['8552428282']);
  assert.match(htmlToText('<a href="tel:+18045550100">Call us</a><script>x()</script>'), /18045550100/);
});

test('a page that still lists the number raises nothing', async () => {
  const { findings } = await checkAll([listing()], {}, { fetchImpl: page('<p>Call (804) 555-0100</p>'), now: new Date('2026-12-18') });
  assert.deepEqual(findings, []);
});

test('flags a missing phone, a broken page, a changed page and a stale listing', async () => {
  const missing = await checkAll([listing()], {}, { fetchImpl: page('<p>Call (804) 555-9999</p>'), now: new Date('2026-12-18') });
  assert.ok(missing.findings.some((f) => f.type === 'phone'));

  const broken = await checkAll([listing()], {}, { fetchImpl: page('gone', 404), now: new Date('2026-12-18') });
  assert.ok(broken.findings.some((f) => f.type === 'broken' && /404/.test(f.detail)));

  const prev = { 'https://example.org/contact': { phones: ['8045550100', '8045550200'] } };
  const changed = await checkAll([listing()], prev, { fetchImpl: page('<p>(804) 555-0100</p>'), now: new Date('2026-12-18') });
  assert.ok(changed.findings.some((f) => f.type === 'changed' && /removed 8045550200/.test(f.detail)));

  const stale = await checkAll([listing({ verification: { status: 'confirmed', checked: '2026-06-01', sources: [{ label: 'S', url: 'https://example.org/contact' }] } })], {}, { fetchImpl: page('(804) 555-0100'), now: new Date('2026-12-18') });
  assert.ok(stale.findings.some((f) => f.type === 'stale'));
});

test('network errors are findings, not crashes', async () => {
  const boom = async () => { throw new Error('ENOTFOUND'); };
  const { findings } = await checkAll([listing()], {}, { fetchImpl: boom, now: new Date('2026-12-18') });
  assert.ok(findings.some((f) => f.type === 'broken' && /ENOTFOUND/.test(f.detail)));
});

test('report is a checklist that never claims to have fixed anything', () => {
  const md = report([{ id: 'x', name: 'Test Clinic', type: 'phone', url: null, detail: 'not found' }], { pages: 3, date: '2026-12-18' });
  assert.match(md, /- \[ \] \*\*Test Clinic\*\*/);
  assert.match(md, /a flag is a reason to look, not a correction/);
  assert.match(report([], { pages: 3, date: '2026-12-18' }), /nothing needs a look/);
});
