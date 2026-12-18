/**
 * Income limits and hospital financial-assistance rules used by the benefits
 * screener and the hospital bill helper (benefits/).
 *
 * Every figure here was copied from the official page named in `sources`,
 * read on `checked`. Nothing is estimated. When a program's rules aren't
 * stated on its page, the screener says "ask" instead of guessing.
 * Update these when the programs publish new limits (SNAP every October 1,
 * WIC and the poverty guidelines every July 1, hospital policies when revised).
 */

/** 2026 HHS poverty guidelines, 48 contiguous states, D.C., Guam and territories (100%, annual). */
export const POVERTY_2026 = {
  checked: '2026-12-18',
  label: '2026 federal poverty guidelines (48 contiguous states)',
  annual: [15960, 21640, 27320, 33000, 38680, 44360, 50040, 55720],
  addPerPerson: 5680,
  sources: [
    { label: 'USDA WIC Policy Memorandum #2026-5, income eligibility guidelines 2026–2027', url: 'https://www.usda.gov/sites/default/files/guidance-documents/wic-ieg2026-2027.pdf' },
    { label: 'Federal Register, WIC 2026–2027 income eligibility guidelines (91 FR 23050)', url: 'https://www.federalregister.gov/documents/2026/04/29/2026-08323/special-supplemental-nutrition-program-for-women-infants-and-children-wic-20262027-income' },
  ],
};

/** Virginia SNAP, October 1, 2026 to September 30, 2027 (monthly). */
export const SNAP_VA = {
  checked: '2026-12-18',
  effective: 'October 1, 2026 to September 30, 2027',
  validFrom: '2026-10-01',
  validTo: '2027-09-30',
  // "Non-BBCE Gross Monthly Income (130% FPL)" and "BBCE Gross Monthly Income (200% FPL)"
  gross130: [1729, 2345, 2960, 3575, 4191, 4806, 5421, 6037],
  gross130Add: 616,
  gross200: [2660, 3608, 4554, 5500, 6448, 7394, 8340, 9288],
  gross200Add: 948,
  maxAllotment: [306, 562, 808, 1023, 1217, 1463, 1616, 1841],
  maxAllotmentAdd: 225,
  apply: {
    online: { label: 'CommonHelp', url: 'https://commonhelp.virginia.gov/' },
    phone: '833-522-5582',
    inPerson: 'your local Department of Social Services',
  },
  sources: [
    { label: 'Virginia Department of Social Services: SNAP', url: 'https://dss.virginia.gov/relief/food-assistance/snap/' },
  ],
};

/** WIC, July 1, 2026 to June 30, 2027 (185% of poverty). */
export const WIC = {
  checked: '2026-12-18',
  effective: 'July 1, 2026 to June 30, 2027',
  validFrom: '2026-07-01',
  validTo: '2027-06-30',
  annual: [29526, 40034, 50542, 61050, 71558, 82066, 92574, 103082],
  annualAdd: 10508,
  monthly: [2461, 3337, 4212, 5088, 5964, 6839, 7715, 8591],
  monthlyAdd: 876,
  who: 'People who are pregnant, breastfeeding or just had a baby, and parents, grandparents, foster parents or guardians of a child under 5, who live in Virginia. The local clinic also checks for a nutritional need.',
  apply: {
    online: { label: 'Apply online at myvawic.org', url: 'https://www.myvawic.org/' },
    offices: [
      { name: 'Southside WIC Office', address: '509 E. Southside Plaza, Richmond, VA 23224', phone: '(804) 205-9816' },
      { name: 'Richmond Community Hospital WIC Office', address: '1510 North 28th St., Suite 201, Richmond, VA 23223', phone: '(804) 786-3201' },
    ],
  },
  sources: [
    { label: 'Virginia Department of Health: WIC new participants', url: 'https://www.vdh.virginia.gov/wic-participants/new-participants/' },
    { label: 'Virginia Department of Health: WIC offices in Richmond', url: 'https://www.vdh.virginia.gov/wic-participants/local-health-district-map/wic-local-health-district-richmond/' },
    { label: 'USDA WIC income eligibility guidelines 2026–2027', url: 'https://www.usda.gov/sites/default/files/guidance-documents/wic-ieg2026-2027.pdf' },
  ],
};

/**
 * Hospital financial assistance (charity care). Nonprofit hospitals must
 * publish these policies; most people never hear about them.
 * Discounts are percentages off charges, by household income as % of poverty.
 */
export const HOSPITALS = [
  {
    id: 'vcu',
    system: 'VCU Health',
    policy: 'Financial Assistance Policy, VCU Health System Authority and Affiliates',
    effective: '2026-09-17',
    checked: '2026-12-18',
    covers: ['VCU Medical Center', 'VCU Health Children’s Services at Brook Road', 'Community Memorial Hospital', 'VCU Health Tappahannock Hospital', 'MCV Associated Physicians'],
    // Appendix A: total discount (indigent care + charity care) by % of poverty.
    tiers: [
      { upTo: 200, discount: 100 },
      { upTo: 300, discount: 86 },
    ],
    above300Note: 'The policy’s table lists a 55% discount above 300% of poverty, but its text limits charity care to 300%. Call and ask.',
    assets: 'State indigent care has an asset test (for example $2,000 for one person, $3,000 for two). Charity care up to 300% of poverty allows up to $5,000 in liquid assets per household member.',
    catastrophic: 'If your bills are at least 25% of your household income and you can’t pay, help may be available case by case.',
    presumptive: 'You may not need an income check if you get SNAP, WIC or free school lunch, live in subsidized housing, or are experiencing homelessness.',
    deadline: { days: 240, from: 'first-bill', text: 'Apply within 240 days after the first bill is sent.' },
    collectionsPause: 'VCU pauses collections when it receives your application, until it decides (it aims to decide within 30 days).',
    apply: {
      phone: '(804) 828-0966',
      phoneHours: 'Monday to Friday, 9 a.m. to 4 p.m.',
      tollFree: '1-800-762-6161',
      mail: 'VCU Health Public Benefits Department, PO Box 718997, Philadelphia, PA 19171-8977',
      form: { label: 'VCU Health financial assistance application (PDF)', url: 'https://www.vcuhealth.org/media/vcuhealth/media/media/file/VCUHealthfinancialassistance-2026.pdf' },
      formEs: { label: 'Solicitud en español (PDF)', url: 'https://www.vcuhealth.org/media/vcuhealth/media/media/file/Financial-assistance-Spanish-04-2026.pdf' },
      bring: ['Your last three pay stubs', 'Child support verification', 'Unemployment verification', 'Social Security income verification', 'A current bank statement'],
    },
    sources: [
      { label: 'VCU Health: Financial assistance', url: 'https://www.vcuhealth.org/locations/vcu-medical-center/billing-and-insurance/financial-assistance' },
      { label: 'VCU Health: Financial Assistance Policy (effective September 17, 2026)', url: 'https://www.vcuhealth.org/locations/vcu-medical-center/billing-and-insurance/financial-assistance/financial-assistance-policy-/' },
    ],
  },
  {
    id: 'bon-secours',
    system: 'Bon Secours (Richmond)',
    policy: 'Healthcare Financial Assistance, Policy and Procedure 502, version 7.0',
    effective: '2026-03-01',
    checked: '2026-12-18',
    covers: ['St. Mary’s Hospital', 'Memorial Regional Medical Center', 'Richmond Community Hospital', 'St. Francis Medical Center'],
    // Attachment 2 (effective March 1, 2026): discount by hospital for 201–400% of poverty.
    hospitalDiscounts: [
      { name: 'Memorial Regional Medical Center', mid: 80, selfPay: 40 },
      { name: 'Richmond Community Hospital', mid: 80, selfPay: 40 },
      { name: 'St. Francis Medical Center', mid: 77, selfPay: 40 },
      { name: 'St. Mary’s Hospital', mid: 77, selfPay: 40 },
    ],
    tiers: [
      { upTo: 200, discount: 100 },
      { upTo: 400, discount: 'by-hospital' },
    ],
    assets: 'Savings and other assets you don’t need for daily living may be considered; the policy sets no dollar limit.',
    catastrophic: 'If your bills after insurance are more than 25% of your income and you can’t pay the rest, catastrophic assistance may be available.',
    presumptive: 'You may get 100% assistance with no income check if you get SNAP, WIC or free school lunch, live in subsidized housing, or are experiencing homelessness.',
    medicaidRule: 'If you might qualify for Medicaid, Bon Secours asks you to apply for Medicaid first.',
    deadline: { days: 240, from: 'service', text: 'The policy honors applications for 240 days from the first date of service.' },
    apply: {
      phone: '(804) 342-1500',
      tollFree: '(877) 342-1500',
      mail: 'Bon Secours Mercy Health Financial Aid, P.O. Box 631360, Cincinnati, OH 45263-1360',
      form: { label: 'Bon Secours financial assistance (forms and policy)', url: 'https://www.bonsecours.com/patient-resources/financial-assistance' },
      inPerson: 'Registration or financial counseling at any of the four Richmond hospitals.',
    },
    sources: [
      { label: 'Bon Secours: Financial Assistance Program', url: 'https://www.bonsecours.com/patient-resources/financial-assistance' },
      { label: 'Bon Secours Mercy Health: Healthcare Financial Assistance Policy 502 (effective March 1, 2026)', url: 'https://blue.admin.mercy.com/-/media/mercy/patient-resources/financial-assistance/hfa-policy-502/english.pdf' },
    ],
  },
];
