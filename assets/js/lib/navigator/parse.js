/**
 * Reads a visitor's message (English, Spanish or both) into structured needs.
 * Fixed rules, no AI: every field it sets can be traced to the words that set
 * it, and anything it can't find stays null rather than guessed.
 */
import { normalizeText, detectLanguage } from './text.js';
import { PLACE_WORDS, regionOfZip } from './regions.js';

const has = (norm, re) => new RegExp(` (?:${re})(?= )`).test(norm);
const find = (norm, re) => norm.match(new RegExp(` (?:${re})(?= )`));

/** Need categories and the words that point to them. */
const CATEGORY_WORDS = {
  dental: 'dentist|dentists|dental|tooth|teeth|toothache|tooth ache|cavity|cavities|filling|fillings|gums?|wisdom tooth|molar|dentista|dentistas|dientes?|muelas?|dolor de muela|caries|encias',
  mental:
    'therapy|therapist|counseling|counselor|counsellor|anxiety|anxious|depression|depressed|stress|stressed|mental health|psychiatrist|psychiatry|panic attacks?|ptsd|trauma|addiction|addicted|substance use|alcohol|drinking problem|my drinking|drinking too much|drug use|using drugs|sad|sadness|lonely|hopeless|overwhelmed|cant stop worrying|opioids?|suboxone|rehab|recovery|grief|someone to talk to|terapia|terapeuta|consejeria|consejero|ansiedad|depresion|deprimid[oa]|estres|salud mental|psiquiatra|adiccion|alcoholismo|drogas|triste|tristeza',
  rx: 'medicine|medicines|medication|medications|meds|prescriptions?|pharmacy|pills|refills?|insulin|inhaler|medicinas?|medicamentos?|recetas?|farmacia|pastillas|insulina',
  food: 'food|hungry|groceries|grocery|pantry|food bank|meals|nothing to eat|comida|hambre|despensa|alimentos|banco de comida',
  coverage:
    '(get|apply for|sign up for|enroll in|qualify for|signing up for|applying for) (health )?(insurance|medicaid|coverage|famis)|(aplicar|solicitar|conseguir|calificar|inscribirme|inscribir) (para |a |en )?(el )?(seguro|medicaid|aseguranza)',
  medical:
    'doctor|doctors|physician|checkup|blood sugar|sugar levels|cholesterol|get checked|checked out|check up|physical|sick|fever|cough|coughing|flu|cold|sore throat|strep|infection|rash|diabetes|blood pressure|asthma|primary care|pediatrician|vaccines?|shots|immunizations?|stds?|stis?|std test|sti test|hiv test|hiv testing|prep|birth control|family planning|pregnancy test|tb test|tuberculosis|ear infection|ear ache|earache|stomach|vomiting|throwing up|diarrhea|hurt my|sprained|uti|medico|medica|doctora|clinica|clinicas|consulta|chequeo|enferm[oa]|fiebre|tos|gripe|resfriado|infeccion|presion alta|asma|pediatra|vacunas?|prueba de vih|anticonceptivos|prueba de embarazo|dolor de garganta|dolor de estomago|vomitos|diarrea',
};

const GENERIC_CARE = 'clinic|clinics|health center|community health|free clinic|clinica|clinicas|consulta|centro de salud|somewhere to go|see someone|get seen|medical help|ayuda medica';

const CHILD_WORDS =
  'kid|kids|child|children|son|sons|daughter|daughters|baby|babies|toddler|infant|newborn|my boy|my girl|teen|teens|teenager|teenagers|youth|minors|little brother|little sister|baby brother|baby sister|younger brother|younger sister|pediatrician|pediatric|pediatrics|pediatra|pediatrico|hermanito|hermanita|adolescentes|grandson|granddaughter|nephew|niece|hijo|hijos|hija|hijas|nino|ninos|nina|ninas|bebe|bebes|mi nene|mi nena|adolescente|nieto|nieta|sobrino|sobrina';

const UNINSURED =
  'no tengo insurance|no tenemos insurance|sin insurance|no insurance|no health insurance|dont have insurance|dont have health insurance|do not have insurance|dont have any insurance|without insurance|uninsured|not insured|lost my insurance|no coverage|dont have coverage|sin seguro|no tengo seguro|no tenemos seguro|no tiene seguro|sin aseguranza|no tengo aseguranza|no tenemos aseguranza';
const MEDICAID = 'medicaid|famis|cardinal care|tengo medicaid|tiene medicaid';
const PRIVATE =
  'private insurance|insurance through (work|my job|my employer)|blue cross|anthem|aetna|cigna|united ?healthcare|optima|kaiser|sentara|seguro del trabajo|seguro privado';
const HAVE_INSURANCE = '(i have|we have|i got|he has|she has|tengo|tenemos) (health )?(insurance|seguro|aseguranza)';

const COST =
  'cheap|cheapest|affordable|free|low cost|low-cost|cant afford|can not afford|cannot afford|no money|dont have money|dont have any money|do not have money|cant pay|cannot pay|money is tight|tight on money|broke|inexpensive|sliding scale|on a budget|barat[oa]|economic[oa]|gratis|gratuit[oa]|no tengo dinero|no tenemos dinero|bajo costo|de bajo costo|no puedo pagar';

const BUS = 'bus|buses|grtc|pulse|public transit|transit|autobus|el bus|camion|guagua';
const NO_CAR =
  'no car|dont have a car|do not have a car|dont drive|cant drive|no ride|no transportation|need a ride|no way to get there|no tengo carro|no tengo coche|no tengo auto|no manejo|sin carro|sin transporte|no tengo transporte';

const EVENING = 'evening|evenings|at night|after work|late hours|open late|tonight|por la noche|en la noche|despues del trabajo|de noche';
const WEEKEND = 'saturday|saturdays|sunday|sundays|weekend|weekends|sabado|sabados|domingo|domingos|fin de semana|fines de semana';
const WALK_IN = 'walk in|walk ins|walkin|without an appointment|no appointment|same day|right now|today|sin cita|hoy|ahora mismo|el mismo dia';
const SPANISH_STAFF = 'spanish|espanol|habla espanol|hablan espanol|en espanol|speaks spanish|spanish speaking';
const PRIVACY =
  'undocumented|no papers|dont have papers|illegal|immigration|immigrant|immigration status|show id|show an id|show my id|show identification|without id|no identification|estatus migratorio|estado migratorio|dont want to give my name|without giving my name|no id|dont have id|dont have an id|indocumentad[oa]|sin papeles|no tengo papeles|migracion|inmigracion|no quiero dar mi nombre|sin identificacion|no tengo identificacion';

/** "after 6", "after 6 pm", "despues de las 7", "I get off work at 7" → "18:00", "19:00". */
function parseAfterTime(norm) {
  const m = find(norm, '(after|past|despues de las|despues de la|a partir de las|get off work at|get off at|off work at|leave work at|finish work at|done with work at|work until|work till|salgo del trabajo a las|salgo a las|trabajo hasta las) (\\d{1,2})( ?pm| p m| ?p\\.m\\.)?');
  if (!m) return null;
  let hour = Number(m[0].match(/\d{1,2}/)[0]);
  if (hour >= 1 && hour <= 11) hour += 12; // "after 6" in a clinic-hours sense means evening
  if (hour < 13 || hour > 23) return null;
  return `${String(hour).padStart(2, '0')}:00`;
}

/** "my 4 year old", "I'm 19", "tengo 19 años" → age in years, when stated. */
function parseAge(norm) {
  let m = find(norm, '(\\d{1,2}) ?(year old|years old|yr old|yo|ano|anos|meses|months? old)');
  if (!m) {
    const self = norm.match(/ (?:im|i am|shes|she is|hes|he is|they are|theyre) (\d{1,2})(?= )(?! (?:minutes|mins|hours|days|weeks|months|blocks|miles))/);
    if (self) return Number(self[1]);
  }
  if (!m) return null;
  const n = Number(m[0].match(/\d{1,2}/)[0]);
  return /mes|month/.test(m[0]) ? 0 : n;
}

/** Title-case place names like "Richmond Free Children's Emergency Clinic". */
const NAMED_PLACE = /((?:[A-Z][\w'’.&-]*\s+)(?:(?:[A-Z][\w'’.&-]*|of|for|the|and|&|de|del|la|los)\s+)*(?:Clinic|Center|Centre|Hospital|Ministry|Clínica|Centro))\b/g;
/** Lowercase phrasing: "heard about the westside family clinic". */
const NAMED_PLACE_LOWER = / (?:heard (?:about|of)|address (?:for|of)|number (?:for|of)|called|named|oi hablar de|direccion de|numero de) (?:the |la |el )?((?:[a-z0-9]+ ){1,6}(?:clinic|center|hospital|ministry|clinica|centro))(?= )/;
const LEADING_WORDS = new Set(['I', 'Is', 'Are', 'Any', 'The', 'A', 'An', 'Where', 'What', 'Do', 'Does', 'Can', 'Could', 'My', 'Our', 'Hi', 'Hello', 'Please', 'Need', 'Looking', 'Hay', 'Una', 'Un', 'La', 'El', 'Necesito', 'Busco', 'Donde', 'Heard', 'About', 'Called', 'Named']);
const GENERIC_NAMES = /^(free|community|dental|medical|health|walk-in|walk in|urgent care|family|local|public|cheap|low cost|mental health|children's|pediatric|the)( (free|community|dental|medical|health|care|family))* (clinic|center|centre|hospital|clinica|centro)$/i;

/** A specific place name the visitor asked about, if any. Generic phrases like "a free clinic" don't count. */
function extractNamedPlace(text, norm) {
  for (const m of String(text ?? '').matchAll(NAMED_PLACE)) {
    const words = m[1].trim().split(/\s+/);
    while (words.length && LEADING_WORDS.has(words[0])) words.shift();
    const name = words.join(' ');
    if (words.length >= 3 && !GENERIC_NAMES.test(name)) return name;
  }
  const lower = norm.match(NAMED_PLACE_LOWER);
  if (lower && !GENERIC_NAMES.test(lower[1].trim())) return lower[1].trim();
  return null;
}

/**
 * Parse a message into needs. Every field is null when the message doesn't
 * say. `evidence` lists the words behind each field, for transparency.
 */
export function parseRequest(text) {
  const norm = normalizeText(text);
  const lang = detectLanguage(text);
  const evidence = {};
  const note = (field, m) => { if (m) evidence[field] = m[0].trim(); };

  const categories = [];
  for (const [cat, words] of Object.entries(CATEGORY_WORDS)) {
    const m = find(norm, words);
    if (m) { categories.push(cat); note(`category:${cat}`, m); }
  }
  // "Clinic" on its own means medical care only when nothing more specific was asked for.
  if (!categories.length) {
    const generic = find(norm, GENERIC_CARE);
    if (generic) { categories.push('medical'); note('category:medical', generic); }
  }
  // "insurance" questions are about coverage only when no care is asked for.
  if (categories.includes('coverage') && categories.length > 1) categories.splice(categories.indexOf('coverage'), 1);

  const age = parseAge(norm);
  const childMatch = find(norm, CHILD_WORDS);
  let patient = null;
  if (age != null) patient = age < 18 ? 'child' : 'adult';
  else if (childMatch) patient = 'child';
  note('patient', childMatch);

  let insurance = null;
  const unins = find(norm, UNINSURED);
  const medicaid = find(norm, MEDICAID);
  const priv = find(norm, PRIVATE);
  if (unins) { insurance = 'uninsured'; note('insurance', unins); }
  else if (medicaid) { insurance = 'medicaid'; note('insurance', medicaid); }
  else if (priv) { insurance = 'private'; note('insurance', priv); }
  else {
    const haveIns = find(norm, HAVE_INSURANCE);
    if (haveIns && !/ (no|dont|do not) $/.test(norm.slice(0, haveIns.index + 1))) { insurance = 'private'; note('insurance', haveIns); }
  }

  const costMatch = find(norm, COST);
  const busMatch = find(norm, BUS);
  const noCarMatch = find(norm, NO_CAR);
  const transport = busMatch ? 'bus' : noCarMatch ? 'no-car' : null;
  note('cost', costMatch);
  note('transport', busMatch || noCarMatch);

  let after = parseAfterTime(norm);
  const eveningMatch = find(norm, EVENING);
  if (!after && eveningMatch) after = '18:00';
  note('after', eveningMatch || find(norm, '(after|past|despues de las) \\d{1,2}'));

  const weekendMatch = find(norm, WEEKEND);
  const walkInMatch = find(norm, WALK_IN);
  const spanishMatch = find(norm, SPANISH_STAFF);
  const privacyMatch = find(norm, PRIVACY);
  note('weekend', weekendMatch);
  note('walkIn', walkInMatch);
  note('spanishSpeaking', spanishMatch);
  note('privacyConcern', privacyMatch);

  const zipMatch = norm.match(/ (2[0-4]\d{3})(?= )/);
  const zip = zipMatch ? zipMatch[1] : null;
  let regions = zip && regionOfZip(zip) ? [regionOfZip(zip)] : null;
  if (!regions) {
    for (const [words, rs] of PLACE_WORDS) {
      if (has(norm, words)) { regions = rs; evidence.regions = words; break; }
    }
  }
  if (zip) evidence.zip = zip;

  const namedPlace = extractNamedPlace(text, norm);

  return {
    language: lang,
    categories,
    patient,
    age,
    insurance,
    costSensitive: Boolean(costMatch),
    transport,
    after,
    weekend: Boolean(weekendMatch),
    walkIn: Boolean(walkInMatch),
    spanishSpeaking: Boolean(spanishMatch) || lang === 'es',
    privacyConcern: Boolean(privacyMatch),
    zip,
    regions,
    namedPlace,
    evidence,
  };
}
