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

const ES_WORDS = new Set(
  'tengo tiene tenemos necesito necesita mi mis hijo hija hijos hijas nino nina ninos bebe seguro dolor clinica medico medica dentista muela muelas ayuda donde hay esta estoy estamos puedo puede quiero queremos barato barata gratis cerca para con una uno por los las del que habla espanol el la sin dinero fiebre tos desde dias semana noche trabajo autobus carro cita hoy pecho respirar cabeza aqui vivo vivimos tambien pero muy mucho mucha como cuando'.split(
    ' ',
  ),
);
const EN_WORDS = new Set(
  'i my me need needs have has had the a an insurance clinic doctor kid kids son daughter child baby with for and near cheap free where is are can cant want help get go take only dont do does been since days week night work bus car appointment today chest breathe head live also but very much how when what somewhere anyone place who know'.split(
    ' ',
  ),
);

/**
 * Guess the language of a message: 'es', 'en' or 'mixed'.
 * Counts common function words in each language. Short or unclear text
 * defaults to English.
 */
export function detectLanguage(text) {
  const words = normalizeText(text).trim().split(' ').filter((w) => /^[a-z]+$/.test(w));
  let es = 0;
  let en = 0;
  for (const w of words) {
    if (ES_WORDS.has(w)) es++;
    if (EN_WORDS.has(w)) en++;
  }
  if (es >= 2 && en >= 2 && es < en * 2.5 && en < es * 2.5) return 'mixed';
  if (es >= 2 && es > en) return 'es';
  return 'en';
}

/** Language to reply in: Spanish for Spanish or mixed messages. */
export function replyLanguage(lang) {
  return lang === 'es' || lang === 'mixed' ? 'es' : 'en';
}
