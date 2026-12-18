/**
 * Text helpers shared by the navigator: normalization and language detection.
 * Pure functions, no DOM.
 */

/**
 * Lowercase, strip accents, turn apostrophes into nothing ("can't" → "cant"),
 * keep commas, periods, question and exclamation marks as boundaries, and
 * collapse everything else to single spaces.
 */
export function normalizeText(text) {
  return ` ${String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/[¿¡]/g, ' ')
    .replace(/([,.;:!?])/g, ' $1 ')
    .replace(/[^a-z0-9,.;:!? ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

/** Words that only make sense in Spanish (strong signal). */
const ES_STRONG = new Set(
  'tengo tiene tenemos tienen necesito necesita necesitamos hijo hija hijos hijas nino nina ninos ninas bebe seguro aseguranza dolor clinica medico medica dentista muela muelas ayuda donde hay estoy estamos puedo puede quiero queremos barato barata baratos gratis cerca habla hablan espanol dinero fiebre tos semana noche trabajo autobus carro coche cita hoy pecho respirar cabeza aqui vivo vivimos tambien pero mucho mucha cuando hermano hermana mama papa esposo esposa abuela abuelo abuelita tio tia despierta busco buscamos prueba embarazo papeles algo queda pastillas medicinas comida terapia ansiedad nada gracias porque ella ellos nosotros usted soy somos estaba tuve tiene desde hace vez muy pediatra triste'.split(' '),
);
/** Short Spanish words that also appear in English text (weak signal). */
const ES_WEAK = new Set('mi mis el la los las del que para con una uno por sin se su sus es son lo le me nos ya y o de en al si'.split(' '));
const EN_WORDS = new Set(
  'i my me need needs have has had the a an insurance clinic doctor kid kids son daughter child baby with for and near cheap free where is are can cant want help get go take only dont do does been since days week night work bus car appointment today chest breathe head live also but very much how when what somewhere anyone place who know please until after open his her he she they our we it its this that there any you your'.split(' '),
);

/**
 * Guess the language of a message: 'es', 'en' or 'mixed'.
 * Spanish-only words and Spanish punctuation or accents count double; short
 * function words count once. Unclear text defaults to English.
 */
export function detectLanguage(text) {
  const raw = String(text ?? '');
  const words = normalizeText(raw).trim().split(' ').filter((w) => /^[a-z]+$/.test(w));
  let esStrong = 0;
  let esWeak = 0;
  let en = 0;
  for (const w of words) {
    if (ES_STRONG.has(w)) esStrong++;
    else if (ES_WEAK.has(w)) esWeak++;
    if (EN_WORDS.has(w)) en++;
  }
  if (/[¿¡ñ]|[áéíóú]/i.test(raw)) esStrong++;
  const es = esStrong * 2 + esWeak;
  if (esStrong >= 1 && en >= 2 && en * 2 > es) return 'mixed';
  if (es >= 2 && es >= en) return 'es';
  if (esStrong >= 1 && en >= 1) return 'mixed';
  return 'en';
}

/** Language to reply in: Spanish for Spanish or mixed messages. */
export function replyLanguage(lang) {
  return lang === 'es' || lang === 'mixed' ? 'es' : 'en';
}
