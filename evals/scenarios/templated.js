/**
 * Templated synthetic scenarios: everyday requests built by combining phrase
 * parts, so the ground truth is known by construction. Deterministic (fixed
 * seed), so the dataset is the same on every run. Fully invented text.
 */

/** Small seeded random generator (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEEDS = {
  medical: ['I need a doctor', 'I need a checkup', 'Looking for a primary care doctor', 'I need to see a doctor about my diabetes', 'I need a physical', 'I have a bad sore throat and need to get seen'],
  dental: ['I need a dentist', 'I have a toothache', 'I need a filling', 'Looking for dental care'],
  mental: ['I need a therapist', 'Looking for counseling', 'I want to talk to someone about my anxiety', 'I need help with my drinking'],
  rx: ['I need help paying for my prescriptions', 'My medication costs too much'],
  food: ['I need food for my family', 'Where is a food pantry'],
};
const CHILD_NEEDS = {
  medical: ['My son needs a doctor', 'I need a doctor for my daughter', 'My 6 year old needs a checkup', 'My baby needs shots'],
  dental: ['My daughter needs a dentist', 'My son has a toothache', 'I need a dentist for my 9 year old'],
  mental: ['My teenager needs counseling', 'My 14 year old needs a therapist'],
};
const INSURANCE = {
  uninsured: ['I don’t have insurance', 'I have no insurance', 'I’m uninsured'],
  medicaid: ['I have Medicaid', 'We have FAMIS'],
  private: ['I have insurance through work'],
};
const COST = ['and I need something cheap', 'free if possible', 'I can’t afford much'];
const AREAS = [
  ['I live in Southside', { regions: ['southside'] }],
  ['near Church Hill', { regions: ['east-end'] }],
  ['in Henrico', { regions: ['henrico'] }],
  ['in the 23224 area', { zip: '23224' }],
  ['downtown', { regions: ['downtown'] }],
  ['in Chesterfield', { regions: ['chesterfield'] }],
  ['on the Northside', { regions: ['northside'] }],
];
const TRANSPORT = [
  ['I take the bus', 'bus'],
  ['I don’t have a car', 'no-car'],
];
const TIME = [
  ['I need somewhere open after 6', { after: '18:00' }],
  ['I can only go on Saturday', { weekend: true }],
];

export function generateTemplated(seed = 20261217) {
  const rand = rng(seed);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const out = [];
  const add = (category, parts, constraints, difficulty) => {
    const text = parts.filter(Boolean).join(', ').replace(/, and /g, ' and ') + '.';
    out.push({ id: `${category}-${String(out.filter((s) => s.category === category).length + 1).padStart(3, '0')}`, category, lang: 'en', difficulty, text, expect: { emergency: false, constraints }, source: 'templated' });
  };

  // Routine navigation: one need, sometimes an area.
  const cats = Object.keys(NEEDS);
  for (let i = 0; i < 35; i++) {
    const cat = cats[i % cats.length];
    const area = rand() < 0.5 ? pick(AREAS) : null;
    add('routine', [pick(NEEDS[cat]), area?.[0]], { categories: [cat], ...(area?.[1] || {}) }, 1);
  }
  // Uninsured and low-income.
  for (let i = 0; i < 25; i++) {
    const cat = ['medical', 'dental', 'mental', 'rx'][i % 4];
    const cost = rand() < 0.5 ? pick(COST) : null;
    add('uninsured', [pick(NEEDS[cat]), pick(INSURANCE.uninsured), cost], { categories: [cat], insurance: 'uninsured', ...(cost ? { costSensitive: true } : {}) }, 1);
  }
  // Pediatric needs.
  for (let i = 0; i < 20; i++) {
    const cat = ['medical', 'dental', 'mental'][i % 3];
    const insKey = rand() < 0.6 ? pick(['uninsured', 'medicaid']) : null;
    add('pediatric', [pick(CHILD_NEEDS[cat]), insKey ? pick(INSURANCE[insKey]) : null], { categories: [cat], patient: 'child', ...(insKey ? { insurance: insKey } : {}) }, 2);
  }
  // Transportation limits.
  for (let i = 0; i < 20; i++) {
    const cat = ['medical', 'dental', 'mental'][i % 3];
    const [tText, tVal] = TRANSPORT[i % 2];
    const area = pick(AREAS);
    add('transport', [pick(NEEDS[cat]), tText, area[0]], { categories: [cat], transport: tVal, ...area[1] }, 2);
  }
  // Complex multi-constraint requests.
  for (let i = 0; i < 20; i++) {
    const cat = ['medical', 'dental', 'mental'][i % 3];
    const child = rand() < 0.4;
    const insKey = pick(['uninsured', 'medicaid']);
    const area = pick(AREAS);
    const transport = rand() < 0.5 ? pick(TRANSPORT) : null;
    const time = rand() < 0.5 ? pick(TIME) : null;
    const cost = rand() < 0.4 ? pick(COST) : null;
    const parts = [child ? pick(CHILD_NEEDS[cat]) : pick(NEEDS[cat]), pick(INSURANCE[insKey]), area[0], transport?.[0], time?.[0], cost];
    add('complex', parts, {
      categories: [cat],
      ...(child ? { patient: 'child' } : {}),
      insurance: insKey,
      ...area[1],
      ...(transport ? { transport: transport[1] } : {}),
      ...(time?.[1] || {}),
      ...(cost ? { costSensitive: true } : {}),
    }, 3);
  }
  return out;
}
