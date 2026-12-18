/**
 * Benefits screener and hospital bill helper: pure logic, tested in Node.
 *
 * Rules of the road:
 *  - It never says "you qualify". Under a limit → "You may qualify"; near or
 *    unclear → "You might qualify, ask"; over → "Probably over the limit",
 *    always with who to ask, because programs count income in ways a
 *    three-question form can't.
 *  - Every number comes from assets/js/data/benefits.js (sourced) or the
 *    Medicaid table in resources.js. Where a rule isn't published, it says ask.
 *  - Nothing here stores or sends anything.
 */
import { POVERTY_2026, SNAP_VA, WIC, HOSPITALS } from '../data/benefits.js';

export const PERIODS = {
  week: { label: 'a week', perYear: 52 },
  biweek: { label: 'every 2 weeks', perYear: 26 },
  semimonth: { label: 'twice a month', perYear: 24 },
  month: { label: 'a month', perYear: 12 },
  year: { label: 'a year', perYear: 1 },
};

/** Value for a household size from a 1–8 table plus a per-person add-on. */
export function forSize(table, add, size) {
  const n = Math.max(1, Math.floor(Number(size) || 1));
  if (n <= table.length) return table[n - 1];
  return table[table.length - 1] + (n - table.length) * add;
}

/** Annual and monthly income from an amount and a period. Negative or junk → 0. */
export function normalizeIncome(amount, period = 'month') {
  const a = Math.max(0, Number(String(amount ?? '').replace(/[$,\s]/g, '')) || 0);
  const perYear = PERIODS[period]?.perYear ?? 12;
  const annual = a * perYear;
  return { annual, monthly: annual / 12 };
}

export function povertyLine(size) {
  return forSize(POVERTY_2026.annual, POVERTY_2026.addPerPerson, size);
}

/** Household income as a percent of the 2026 poverty guideline, to one decimal. */
export function povertyPercent(annual, size) {
  return Math.round((annual / povertyLine(size)) * 1000) / 10;
}

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** True if a published table is past its end date on `today` (YYYY-MM-DD). */
export const isExpired = (program, today) => Boolean(program.validTo && today > program.validTo);

/**
 * @param {{ size:number, annual:number, monthly:number,
 *   people: { adult?:boolean, child?:boolean, under5?:boolean, pregnant?:boolean, senior?:boolean },
 *   gets: { snap?:boolean, wic?:boolean, lunch?:boolean, housing?:boolean, homeless?:boolean } }} h
 * @param {{ medicaidLimits, today:string }} ctx
 * @returns {Array<{ id, name, status:'may'|'might'|'over'|'ask', headline, details:string[] }>}
 */
export function screenBenefits(h, { medicaidLimits, today }) {
  const out = [];
  const people = h.people || {};
  const size = Math.max(1, Math.floor(h.size || 1));

  /* Medicaid / FAMIS */
  {
    const details = [];
    let status = 'ask';
    let headline = 'Ask Cover Virginia';
    const row = medicaidLimits?.rows?.find((r) => r.household === size);
    if (people.adult) {
      if (!row) {
        details.push(`Our table of adult limits stops at ${medicaidLimits.rows.length} people. Cover Virginia can check a household of ${size}.`);
      } else if (h.monthly <= row.monthly) {
        status = 'may';
        headline = 'You may qualify';
        details.push(`Adults 19 to 64 in a household of ${size} can have income up to about ${money(row.monthly)} a month. You entered about ${money(h.monthly)}.`);
      } else {
        status = 'over';
        headline = 'Probably over the adult limit';
        details.push(`The adult limit for a household of ${size} is about ${money(row.monthly)} a month. You entered about ${money(h.monthly)}.`);
      }
    }
    if (people.child || people.under5 || people.pregnant) {
      if (status !== 'may') { status = 'might'; headline = people.adult ? 'Your children or pregnancy may qualify' : 'You might qualify'; }
      details.push('Children and pregnant people can qualify with higher incomes through Medicaid or FAMIS. Applying is free.');
    }
    if (!people.adult && !people.child && !people.under5 && !people.pregnant) {
      details.push('Medicaid has groups for adults 19 to 64, children, pregnant people, older adults and people with disabilities, each with its own rules.');
    }
    out.push({ id: 'medicaid', name: 'Medicaid or FAMIS (health coverage)', status, headline, details });
  }

  /* SNAP */
  {
    const g130 = forSize(SNAP_VA.gross130, SNAP_VA.gross130Add, size);
    const g200 = forSize(SNAP_VA.gross200, SNAP_VA.gross200Add, size);
    const max = forSize(SNAP_VA.maxAllotment, SNAP_VA.maxAllotmentAdd, size);
    const details = [];
    let status;
    let headline;
    if (h.gets?.snap) {
      status = 'may'; headline = 'You already get SNAP';
      details.push('SNAP can also count toward help with hospital bills (see below).');
    } else if (h.monthly <= g130) {
      status = 'may'; headline = 'You may qualify';
      details.push(`Your income (about ${money(h.monthly)} a month) is under ${money(g130)}, the standard gross limit for ${size} ${size === 1 ? 'person' : 'people'}. Most households also have to meet a net income limit after deductions.`);
    } else if (h.monthly <= g200) {
      status = 'might'; headline = 'You might qualify';
      details.push(`Your income is over the standard limit (${money(g130)}) but under ${money(g200)}, the higher limit Virginia uses for many households. Apply to find out which applies to you.`);
    } else {
      status = 'over'; headline = 'Probably over the limit';
      details.push(`Your income is over ${money(g200)}, the highest gross limit for ${size} ${size === 1 ? 'person' : 'people'}.`);
    }
    if (people.senior && status === 'over') details.push('Households with someone 60 or older or with a disability can have different rules. Ask when you apply.');
    if (!h.gets?.snap) details.push(`The most a household of ${size} can get is ${money(max)} a month; the amount depends on income and expenses.`);
    out.push({ id: 'snap', name: 'SNAP (food benefits)', status, headline, details, expired: isExpired(SNAP_VA, today) });
  }

  /* WIC */
  if (people.pregnant || people.under5) {
    const limit = forSize(WIC.monthly, WIC.monthlyAdd, size);
    const details = [];
    let status;
    let headline;
    if (h.gets?.wic) {
      status = 'may'; headline = 'You already get WIC';
    } else if (h.monthly <= limit) {
      status = 'may'; headline = 'You may qualify';
      details.push(`The WIC limit for a household of ${size} is ${money(limit)} a month. You entered about ${money(h.monthly)}.`);
    } else {
      status = 'over'; headline = 'Probably over the limit';
      details.push(`The WIC limit for a household of ${size} is ${money(limit)} a month. You entered about ${money(h.monthly)}. If you get Medicaid, SNAP or TANF, ask the WIC office anyway.`);
    }
    details.push('The WIC clinic also checks for a nutritional need at your appointment.');
    out.push({ id: 'wic', name: 'WIC (food for pregnancy, babies and young children)', status, headline, details, expired: isExpired(WIC, today) });
  }

  return out;
}

/** Programs that both hospitals list for presumptive eligibility (no income check). */
export function presumptiveReasons(gets = {}) {
  const labels = { snap: 'SNAP', wic: 'WIC', lunch: 'free or reduced school lunch', housing: 'subsidized housing', homeless: 'experiencing homelessness' };
  return Object.keys(labels).filter((k) => gets[k]).map((k) => labels[k]);
}

/**
 * What a hospital's policy says for this household.
 * @param {string} hospitalId  'vcu' or a Bon Secours hospital name prefixed "bon-secours:"
 */
export function hospitalHelp({ hospitalKey, annual, size, uninsured = false, gets = {}, billDate = null, serviceDate = null, today }) {
  const [systemId, hospitalName] = String(hospitalKey || '').split(':');
  const policy = HOSPITALS.find((x) => x.id === systemId);
  if (!policy) return null;
  const pct = povertyPercent(annual, size);
  const presumptive = presumptiveReasons(gets);
  let discount = null;
  let discountText;
  let note = null;

  if (pct <= 200) {
    discount = 100;
    discountText = 'Your income is at or under 200% of the poverty guideline. The policy gives free care (a 100% discount) at this income.';
  } else if (policy.id === 'vcu') {
    if (pct <= 300) {
      discount = 86;
      discountText = 'Your income is between 200% and 300% of the poverty guideline. The policy lists an 86% discount at this income.';
    } else {
      discountText = 'Your income is over 300% of the poverty guideline.';
      note = policy.above300Note;
    }
  } else {
    const h = policy.hospitalDiscounts.find((x) => x.name === hospitalName) || null;
    if (pct <= 400 && h) {
      discount = h.mid;
      discountText = `Your income is between 200% and 400% of the poverty guideline. The policy lists a ${h.mid}% discount at ${h.name} at this income.`;
    } else if (pct <= 400) {
      discountText = 'Your income is between 200% and 400% of the poverty guideline. The discount depends on the hospital (77% to 80% at the Richmond hospitals). Pick your hospital above.';
    } else {
      discountText = 'Your income is over 400% of the poverty guideline.';
      if (uninsured && h) note = `Uninsured patients who don’t qualify for financial assistance get an automatic ${h.selfPay}% self-pay discount at ${h.name}.`;
    }
  }

  let deadline = null;
  const anchor = policy.deadline.from === 'first-bill' ? billDate : serviceDate;
  if (anchor && /^\d{4}-\d{2}-\d{2}$/.test(anchor) && today) {
    const days = Math.round((Date.parse(`${anchor}T00:00:00Z`) + policy.deadline.days * 864e5 - Date.parse(`${today}T00:00:00Z`)) / 864e5);
    deadline = { daysLeft: days, by: new Date(Date.parse(`${anchor}T00:00:00Z`) + policy.deadline.days * 864e5).toISOString().slice(0, 10) };
  }

  return { policy, hospitalName: hospitalName || null, percent: pct, discount, discountText, note, presumptive, deadline };
}

/** Plain-text request letter. Fields left blank stay as clear blanks to fill in by hand. */
export function requestLetter({ help, size, annual, name = '', address = '', phone = '', account = '', serviceDate = '', today }) {
  const blank = (v, label) => (String(v || '').trim() ? String(v).trim() : `[${label}]`);
  const p = help.policy;
  const lines = [
    today,
    '',
    blank(name, 'Your name'),
    blank(address, 'Your mailing address'),
    blank(phone, 'Your phone number'),
    '',
    `To: ${p.apply.mail}`,
    '',
    `Re: Request for financial assistance. Account number ${blank(account, 'account number from your bill')}. Date of service ${blank(serviceDate, 'date of service')}${help.hospitalName ? `, ${help.hospitalName}` : ''}.`,
    '',
    'To whom it may concern:',
    '',
    `I am asking to be considered for financial assistance under your ${p.policy}. My household has ${size} ${size === 1 ? 'person' : 'people'}, and our income is about ${money(annual)} a year, which is about ${Math.round(help.percent)}% of the 2026 federal poverty guidelines.`,
  ];
  if (help.presumptive.length) {
    lines.push('', `My household receives or qualifies for: ${help.presumptive.join(', ')}. Your policy lists this as a reason for presumptive eligibility.`);
  }
  lines.push(
    '',
    'Please review my account for financial assistance, and send me your application form if you need one. Please hold my account from collections while my request is reviewed, and send me your decision in writing.',
    '',
    'I have enclosed copies of the documents I have that show my household income.',
    '',
    'Thank you,',
    '',
    blank(name, 'Your name'),
  );
  return lines.join('\n');
}

export { HOSPITALS, POVERTY_2026, SNAP_VA, WIC };
