// Benefits screener and hospital bill helper: sourced numbers, honest wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICAID_LIMITS_2026 } from '../assets/js/data/resources.js';
import { POVERTY_2026, SNAP_VA, WIC, HOSPITALS } from '../assets/js/data/benefits.js';
import {
  forSize, normalizeIncome, povertyLine, povertyPercent, screenBenefits, hospitalHelp, requestLetter, presumptiveReasons,
} from '../assets/js/lib/benefits.js';

const ctx = { medicaidLimits: MEDICAID_LIMITS_2026, today: '2026-12-18' };
const household = (size, monthly, people = {}, gets = {}) => ({ size, monthly, annual: monthly * 12, people, gets });
const card = (cards, id) => cards.find((c) => c.id === id);

test('tables are internally consistent with the published add-on per person', () => {
  const steps = (arr, add, tol) => arr.slice(1).forEach((v, i) => assert.ok(Math.abs(v - arr[i] - add) <= tol, `${v} − ${arr[i]} vs ${add}`));
  steps(POVERTY_2026.annual, POVERTY_2026.addPerPerson, 0);
  steps(WIC.annual, WIC.annualAdd, 0);
  steps(SNAP_VA.gross130, SNAP_VA.gross130Add, 2);
  steps(SNAP_VA.gross200, SNAP_VA.gross200Add, 2);
  // WIC is 185% and SNAP gross is 130%/200% of the same poverty line (agencies round monthly figures up, so allow $2).
  POVERTY_2026.annual.forEach((p, i) => {
    assert.ok(Math.abs(WIC.annual[i] - p * 1.85) <= 1, `WIC ${i + 1}`);
    assert.ok(Math.abs(SNAP_VA.gross130[i] - (p * 1.3) / 12) < 2, `SNAP 130% ${i + 1}`);
    assert.ok(Math.abs(SNAP_VA.gross200[i] - (p * 2) / 12) < 2, `SNAP 200% ${i + 1}`);
  });
});

test('every program and hospital names official https sources and a check date', () => {
  for (const p of [POVERTY_2026, SNAP_VA, WIC, ...HOSPITALS]) {
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(p.checked));
    assert.ok(p.sources.length > 0);
    for (const s of p.sources) assert.match(s.url, /^https:\/\/(www\.)?(usda\.gov|federalregister\.gov|dss\.virginia\.gov|vdh\.virginia\.gov|vcuhealth\.org|bonsecours\.com|blue\.admin\.mercy\.com)\//, s.url);
  }
});

test('household sizes past 8 use the add-on; income periods convert correctly', () => {
  assert.equal(forSize(POVERTY_2026.annual, POVERTY_2026.addPerPerson, 10), 55720 + 2 * 5680);
  assert.equal(povertyLine(4), 33000);
  assert.equal(normalizeIncome('1,000', 'week').annual, 52000);
  assert.equal(normalizeIncome('$2,000', 'biweek').annual, 52000);
  assert.equal(normalizeIncome('-5', 'month').annual, 0);
  assert.equal(normalizeIncome('abc').annual, 0);
  assert.equal(povertyPercent(33000, 4), 100);
  assert.equal(povertyPercent(66000, 4), 200);
});

test('never says "you qualify" without "may" or "might"', () => {
  const people = { adult: true, child: true, under5: true, pregnant: true, senior: true };
  for (const monthly of [0, 1500, 3000, 6000, 20000]) {
    for (const size of [1, 3, 6, 10]) {
      for (const c of screenBenefits(household(size, monthly, people), ctx)) {
        assert.ok(!/\byou qualify\b/i.test(c.headline + c.details.join(' ')), `${c.id}: ${c.headline}`);
      }
    }
  }
});

test('SNAP: under 130% may, between 130% and 200% might, over 200% probably over', () => {
  assert.equal(card(screenBenefits(household(3, 2960), ctx), 'snap').status, 'may');
  assert.equal(card(screenBenefits(household(3, 2961), ctx), 'snap').status, 'might');
  assert.equal(card(screenBenefits(household(3, 4554), ctx), 'snap').status, 'might');
  assert.equal(card(screenBenefits(household(3, 4555), ctx), 'snap').status, 'over');
  assert.match(card(screenBenefits(household(3, 9999, { senior: true }), ctx), 'snap').details.join(' '), /60 or older/);
});

test('WIC appears only for pregnancy or a child under 5, at 185% of poverty', () => {
  assert.equal(card(screenBenefits(household(2, 1000, { adult: true }), ctx), 'wic'), undefined);
  assert.equal(card(screenBenefits(household(2, 3337, { under5: true }), ctx), 'wic').status, 'may');
  assert.equal(card(screenBenefits(household(2, 3338, { pregnant: true }), ctx), 'wic').status, 'over');
});

test('Medicaid: adult limit from the Cover Virginia table; children and pregnancy point to higher limits', () => {
  assert.equal(card(screenBenefits(household(1, 1836, { adult: true }), ctx), 'medicaid').status, 'may');
  assert.equal(card(screenBenefits(household(1, 1837, { adult: true }), ctx), 'medicaid').status, 'over');
  assert.equal(card(screenBenefits(household(3, 9000, { adult: true, child: true }), ctx), 'medicaid').status, 'might');
  assert.equal(card(screenBenefits(household(6, 1000, { adult: true }), ctx), 'medicaid').status, 'ask', 'no published row for 6');
});

test('VCU: free at or under 200%, 86% to 300%, and the unclear policy above 300% is flagged, not guessed', () => {
  const at = (pct) => hospitalHelp({ hospitalKey: 'vcu:VCU Medical Center', annual: povertyLine(2) * pct / 100, size: 2, today: '2026-12-18' });
  assert.equal(at(200).discount, 100);
  assert.equal(at(250).discount, 86);
  assert.equal(at(350).discount, null);
  assert.match(at(350).note, /55%.*300%/);
});

test('Bon Secours: free at or under 200%, the hospital’s own discount to 400%, self-pay discount above', () => {
  const at = (pct, hosp, uninsured = false) => hospitalHelp({ hospitalKey: `bon-secours:${hosp}`, annual: povertyLine(4) * pct / 100, size: 4, uninsured, today: '2026-12-18' });
  assert.equal(at(150, 'St. Mary’s Hospital').discount, 100);
  assert.equal(at(300, 'St. Mary’s Hospital').discount, 77);
  assert.equal(at(399, 'Memorial Regional Medical Center').discount, 80);
  assert.equal(at(450, 'Richmond Community Hospital', true).discount, null);
  assert.match(at(450, 'Richmond Community Hospital', true).note, /40% self-pay/);
  for (const h of HOSPITALS.find((x) => x.id === 'bon-secours').hospitalDiscounts) assert.ok(h.mid >= 77 && h.mid <= 80);
});

test('deadline counts from the first bill at VCU and from the date of service at Bon Secours', () => {
  const vcu = hospitalHelp({ hospitalKey: 'vcu:VCU Medical Center', annual: 10000, size: 1, billDate: '2026-12-01', serviceDate: '2026-01-01', today: '2026-12-18' });
  assert.equal(vcu.deadline.by, '2027-07-29');
  assert.equal(vcu.deadline.daysLeft, 223);
  const bs = hospitalHelp({ hospitalKey: 'bon-secours:St. Mary’s Hospital', annual: 10000, size: 1, billDate: '2026-12-01', serviceDate: '2026-01-01', today: '2026-12-18' });
  assert.ok(bs.deadline.daysLeft < 0, 'service in January is past 240 days');
  assert.equal(hospitalHelp({ hospitalKey: 'nope', annual: 1, size: 1 }), null);
});

test('presumptive eligibility and the letter: blanks stay blank, nothing invented', () => {
  assert.deepEqual(presumptiveReasons({ snap: true, homeless: true }), ['SNAP', 'experiencing homelessness']);
  const help = hospitalHelp({ hospitalKey: 'bon-secours:St. Francis Medical Center', annual: 30000, size: 3, gets: { wic: true }, today: '2026-12-18' });
  const letter = requestLetter({ help, size: 3, annual: 30000, name: 'Ana Ruiz', today: 'December 18, 2026' });
  assert.match(letter, /Ana Ruiz/);
  assert.match(letter, /\[account number from your bill\]/);
  assert.match(letter, /\[Your mailing address\]/);
  assert.match(letter, /P\.O\. Box 631360, Cincinnati, OH 45263-1360/);
  assert.match(letter, /about \$30,000 a year, which is about 110% of the 2026 federal poverty guidelines/);
  assert.match(letter, /WIC\. Your policy lists this as a reason for presumptive eligibility/);
  assert.match(letter, /St\. Francis Medical Center/);
});
