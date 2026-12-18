/**
 * Care navigator core logic, shared by the Supabase Edge Function (Deno) and the
 * repo's `npm test` suite (Node). Plain JavaScript with no imports, so both can run it.
 *
 * Design rules:
 *  - Safety checks run before anything else and never depend on the AI model.
 *  - The model only picks listing ids and writes a short reply. Every phone number,
 *    address and eligibility rule shown to the user comes from the database, never
 *    from model text, so it can't invent contact details.
 *  - Nothing the user types is stored.
 */

export const MAX_MESSAGE_CHARS = 600;
export const MAX_HISTORY_TURNS = 6;

const EMERGENCY_PATTERNS = [
  /chest pain/, /can'?t breathe/, /cannot breathe/, /not breathing/, /trouble breathing/,
  /overdos/, /unconscious/, /passed out/, /stroke/, /heart attack/, /seizure/,
  /bleeding (a lot|heavily|badly|won'?t stop)/, /severe bleeding/, /choking/,
];
const CRISIS_PATTERNS = [
  /suicid/, /kill (myself|me)/, /end (my|it all|my life)/, /want to die/, /don'?t want to (live|be alive)/,
  /hurt(ing)? myself/, /self[- ]?harm/, /cutting myself/,
];

/** Returns 'emergency', 'crisis' or null. Pure pattern matching, no model involved. */
export function detectUrgency(text) {
  const t = String(text || '').toLowerCase();
  if (EMERGENCY_PATTERNS.some((p) => p.test(t))) return 'emergency';
  if (CRISIS_PATTERNS.some((p) => p.test(t))) return 'crisis';
  return null;
}

export function urgentReply(kind, resources) {
  if (kind === 'emergency') {
    return {
      urgent: 'emergency',
      reply: 'This sounds like it could be an emergency. Call 911 now, or go to the nearest emergency room. Emergency rooms must see you whether or not you have insurance.',
      resourceIds: [],
    };
  }
  const ids = ['lifeline-988', 'rbha'].filter((id) => resources.some((r) => r.id === id));
  return {
    urgent: 'crisis',
    reply: 'You don’t have to go through this alone. You can call or text 988 right now, any time, for free and confidential support. If you’re in Richmond, RBHA’s 24/7 crisis line can also help. If you’re in immediate danger, call 911.',
    resourceIds: ids,
  };
}

const CATEGORY_WORDS = {
  dental: ['dentist', 'dental', 'teeth', 'tooth', 'toothache', 'cavity', 'gum', 'filling', 'extraction'],
  mental: ['therapy', 'therapist', 'counsel', 'mental', 'anxiety', 'anxious', 'depress', 'stress', 'psychiatr', 'addiction', 'substance', 'drinking', 'opioid', 'recovery', 'grief'],
  rx: ['medicine', 'medication', 'meds', 'prescription', 'pharmacy', 'pills', 'insulin', 'refill', 'inhaler'],
  food: ['food', 'hungry', 'pantry', 'groceries', 'meal', 'eat'],
  // Plain "insurance"/"medicaid" usually describes what someone HAS; only asking to get it means coverage.
  coverage: ['apply', 'enroll', 'sign up', 'qualify', 'eligible for', 'get insurance', 'get medicaid', 'health insurance', 'coverage', 'cardinal care', 'famis'],
  medical: ['doctor', 'checkup', 'check-up', 'physical', 'sick', 'clinic', 'primary care', 'diabetes', 'blood pressure', 'asthma', 'fever', 'cough', 'hiv', 'sti', 'std', 'prep', 'pediatric', 'discharg'],
};

/** Reads what the person said into categories and an insurance situation. */
export function parseNeeds(text) {
  const t = String(text || '').toLowerCase();
  const categories = Object.entries(CATEGORY_WORDS)
    .filter(([, words]) => words.some((w) => t.includes(w)))
    .map(([c]) => c);
  let insurance = null;
  if (/\b(no|without|don'?t have|lost( my)?|uninsured)\b.{0,15}insurance|uninsured/.test(t)) insurance = 'uninsured';
  else if (/medicaid|famis|cardinal care/.test(t) && !/apply|qualify|eligib|sign up|enroll|get medicaid/.test(t)) insurance = 'medicaid';
  else if (/(have|got|through) (my )?(job|work|private|blue cross|aetna|anthem|cigna|united)/.test(t)) insurance = 'private';
  const child = /\b(kid|kids|child|children|son|daughter|baby|toddler|pediatric)\b/.test(t);
  const homeless = /homeless|no place to stay|living in (my )?car|shelter/.test(t);
  const hospital = /hospital|discharg/.test(t);
  return { categories, insurance, child, homeless, hospital };
}

/** Ranks listings for the parsed needs. Deterministic, so it works with no AI key. */
export function rankResources(resources, needs, limit = 3) {
  const scored = resources.map((r) => {
    let s = 0;
    const cats = r.categories || [];
    for (const c of needs.categories) if (cats.includes(c)) s += cats[0] === c ? 4 : 3;
    if (needs.insurance) {
      const a = r[`accepts_${needs.insurance}`];
      if (a === true) s += 2;
      if (a === false) s -= 6;
    }
    const tags = (r.tags || []).join(' ');
    if (needs.child && /children|kids|pediatric/.test(tags)) s += 2;
    if (needs.homeless && /homeless/.test(tags)) s += 3;
    if (r.verification_status !== 'confirmed') s -= 3;
    // Referral-only programs fit only when the person mentions a hospital stay.
    if (r.access === 'referral') s += needs.hospital ? 2 : -6;
    // Crisis lines are for crises (handled by detectUrgency), not routine therapy requests.
    if (/suicide|crisis/.test(tags) && r.access === 'phone') s -= 3;
    // For hands-on care, a place you can visit beats a website.
    if (r.access === 'online' && needs.categories.some((c) => ['medical', 'dental', 'mental'].includes(c))) s -= 1;
    if (r.alert && /no longer accepting new adult/i.test(r.alert) && !needs.child) s -= 4;
    return { r, s };
  });
  return scored
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.r.name.localeCompare(b.r.name))
    .slice(0, limit)
    .map((x) => x.r);
}

export function fallbackReply(resources, text) {
  const needs = parseNeeds(text);
  const picks = rankResources(resources, needs);
  if (!needs.categories.length || !picks.length) {
    return {
      reply: 'I can help you find free or low-cost care in Richmond. What kind of help do you need — a doctor, dental care, mental health support, prescriptions, food, or health insurance? It also helps to know if you have insurance or Medicaid.',
      resourceIds: [],
    };
  }
  return {
    reply: 'Here are the places that look like the best fit for what you described. Call ahead to confirm hours and what to bring.',
    resourceIds: picks.map((r) => r.id),
  };
}

/** Compact listing data for the model's context: only what it needs to choose. */
export function contextForModel(resources) {
  return resources.map((r) => ({
    id: r.id, name: r.name, kind: r.kind, categories: r.categories, cost: r.cost,
    accepts: { uninsured: r.accepts_uninsured, medicaid: r.accepts_medicaid, private: r.accepts_private },
    access: r.access, alert: r.alert || undefined, summary: r.summary,
    services: r.services, eligibility: r.eligibility,
    verified: r.verification_status === 'confirmed',
  }));
}

export const SYSTEM_PROMPT = `You are the care navigator for RVA Health Connect, a directory of free and low-cost health care in Richmond, Virginia, for people with little or no insurance.

Your only job: understand what kind of help the person needs and point them to the best 1-3 listings from the LISTINGS provided. Rules:
- Only recommend listings from LISTINGS, by their exact id. Never mention any other clinic, phone number, address, price or website. The site shows contact details itself.
- Never diagnose, never suggest treatments or medications, never say whether a symptom is serious. If someone describes symptoms, help them find the right kind of care.
- If anything could be an emergency, tell them to call 911. If they mention suicide or self-harm, point them to 988.
- Respect eligibility: don't recommend a listing whose eligibility clearly excludes them (insurance, age, residency). Prefer verified listings. If unsure, say what to ask when they call.
- If you need one key detail (kind of help, insurance situation, adult or child), ask one short question and recommend nothing yet.
- Plain, warm language at a 6th-grade reading level. 2-4 sentences. Reply in the language the person writes in.

Respond with JSON only, no other text: {"reply": "...", "resource_ids": ["id", ...]}`;

/** Parses the model's JSON and keeps only ids that exist. Returns null if unusable. */
export function parseModelOutput(text, resources) {
  if (!text) return null;
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const obj = JSON.parse(m[0]);
    if (typeof obj.reply !== 'string' || !obj.reply.trim()) return null;
    const valid = new Set(resources.map((r) => r.id));
    const ids = (Array.isArray(obj.resource_ids) ? obj.resource_ids : [])
      .filter((id) => typeof id === 'string' && valid.has(id));
    return { reply: obj.reply.trim().slice(0, 900), resourceIds: [...new Set(ids)].slice(0, 3) };
  } catch {
    return null;
  }
}

/** The card data the site renders, built only from database fields. */
export function cardFor(r, locations = []) {
  return {
    id: r.id, name: r.name, kind: r.kind, summary: r.summary, cost: r.cost, alert: r.alert || null,
    phone: r.phone || null, phones: r.phones || [], website: r.website || null,
    howToStart: r.how_to_start || [], verified: r.verification_status === 'confirmed',
    checked: r.verification_checked,
    locations: locations.filter((l) => l.resource_id === r.id)
      .sort((a, b) => a.position - b.position)
      .map((l) => ({ label: l.label, street: l.street, city: l.city, zip: l.zip, hours: l.hours || [] })),
  };
}

/** Cleans the incoming request body. Throws a user-safe error message if invalid. */
export function cleanRequest(body) {
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message) throw new Error('Please type what kind of help you’re looking for.');
  if (message.length > MAX_MESSAGE_CHARS) throw new Error(`Please keep your message under ${MAX_MESSAGE_CHARS} characters.`);
  const history = (Array.isArray(body?.history) ? body.history : [])
    .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
    .slice(-MAX_HISTORY_TURNS * 2)
    .map((h) => ({ role: h.role, content: h.content.slice(0, MAX_MESSAGE_CHARS * 2) }));
  return { message, history };
}
