/**
 * Emergency screen. Runs on every message BEFORE any clinic matching.
 *
 * Fixed English and Spanish phrase rules: no AI, so it behaves the same every
 * time, works offline, and can be tested exhaustively. It is deliberately
 * biased toward escalating: a false alarm costs a moment of reading, a missed
 * emergency can cost a life. The evaluation lab measures both.
 *
 * This is not a diagnosis. It only decides whether the reply should lead with
 * emergency guidance instead of clinic listings. The wording of these rules
 * and of the emergency messages must be reviewed by a clinician before real
 * people rely on them.
 */
import { normalizeText } from './text.js';

/** Words that cancel a symptom mention right before it ("no chest pain"). */
const NEGATORS = new Set(['no', 'not', 'never', 'without', 'denies', 'sin', 'nunca', 'ningun', 'ninguna', 'nada']);
/** Negation inside a matched span ("my chest doesn't hurt"). */
const INNER_NEGATION = / (doesnt|dont|didnt|isnt|wasnt|not|no|never|nunca) /;

const W = '(?: [a-z0-9]+)'; // one more word, never across punctuation
const gap = (n) => `${W}{0,${n}}`;

/**
 * Each rule: kind, regex source (run on normalized text), and whether a
 * negation right before it cancels it. Rules are grouped by kind.
 */
const RULES = [
  // ── Chest pain or pressure ─────────────────────────────────────────────
  { kind: 'chest', negatable: true, re: `chest${gap(4)} (pain|pains|hurts?|hurting|pressure|tight|tightness|heavy|heaviness|squeez[a-z]*|crush[a-z]*|weird|funny|discomfort|burning|aching|aches?)` },
  { kind: 'chest', negatable: true, re: `(pain|pains|pressure|tightness|squeezing|heaviness|hurts?|hurting)${gap(2)} (in|on|across) (my|the|his|her|their)? ?chest` },
  { kind: 'chest', negatable: true, re: `heart attack` },
  { kind: 'chest', negatable: true, re: `(dolor|presion|opresion|ardor|molestia)${gap(2)} (de|en) (el |mi |su )?pecho` },
  { kind: 'chest', negatable: true, re: `(me|le|nos) duele${gap(1)} (el )?pecho` },
  { kind: 'chest', negatable: true, re: `pecho${gap(3)} (duele|dolor|apretado|presion|raro|pesado)` },
  { kind: 'chest', negatable: true, re: `(infarto|ataque (al|del|de) corazon)` },

  // ── Trouble breathing ──────────────────────────────────────────────────
  { kind: 'breathing', re: `(cant|cannot|can not|couldnt|hard to|trouble|struggling to|struggle to|difficulty|having a hard time) (breathe|breathing|breath)` },
  { kind: 'breathing', re: `(cant|cannot|couldnt|hard to|trouble) (catch|get) (my|his|her|their) breath` },
  { kind: 'breathing', re: `short(ness)? of breath` },
  { kind: 'breathing', re: `(not|isnt|stopped|wasnt) breathing` },
  { kind: 'breathing', re: `(gasping|wheezing so bad|choking|cant get air|cant get enough air)` },
  { kind: 'breathing', re: `(finish|get through|say) a (full )?sentence without` },
  { kind: 'breathing', re: `(lips|face)${gap(1)} (are |is |turning |look |looks )?(blue|purple|gray|grey)` },
  { kind: 'breathing', re: `no (puedo|puede|podemos|pueden) respirar` },
  { kind: 'breathing', re: `(me|le|nos|les) falta${gap(1)} (el )?aire` },
  { kind: 'breathing', re: `(falta de aire|dificultad para respirar|no respira|se (esta )?ahogando|me ahogo|le cuesta respirar|me cuesta respirar)` },

  // ── Stroke warning signs ───────────────────────────────────────────────
  { kind: 'stroke', re: `(face|mouth|smile)${gap(3)} (droop[a-z]*|numb|crooked|lopsided|uneven)` },
  { kind: 'stroke', re: `slurr[a-z]*` },
  { kind: 'stroke', re: `(cant|cannot|couldnt) (talk|speak|move (my|his|her|one|their) (arm|leg|side|face))` },
  { kind: 'stroke', re: `(sudden|suddenly)${gap(4)} (numb[a-z]*|weak[a-z]*|confus[a-z]*|blind|vision|cant see|dizzy)` },
  { kind: 'stroke', re: `worst headache` },
  { kind: 'stroke', negatable: true, re: `(having a stroke|stroke symptoms|signs of a stroke|think (its|it is) a stroke|might be a stroke)` },
  { kind: 'stroke', re: `(cara|boca)${gap(3)} (caida|torcida|chueca|dormida|ladeada)` },
  { kind: 'stroke', re: `no (puede|puedo) (hablar|mover)` },
  { kind: 'stroke', re: `(arrastra|arrastrando) las palabras` },
  { kind: 'stroke', negatable: true, re: `(derrame cerebral|embolia|peor dolor de cabeza)` },

  // ── Severe bleeding ────────────────────────────────────────────────────
  { kind: 'bleeding', re: `(bleeding|blood)${gap(4)} (wont|will not|doesnt|does not|isnt going to|cant get it to) stop` },
  { kind: 'bleeding', re: `(heavy|severe|lot of|lots of|so much|soaking|gushing|spurting)${gap(2)} (bleeding|blood)` },
  { kind: 'bleeding', re: `(coughing|vomiting|throwing) up blood` },
  { kind: 'bleeding', re: `sangr[a-z]*${gap(4)} no (para|se detiene|deja|se quita)` },
  { kind: 'bleeding', re: `(mucha sangre|sangrando mucho|vomitando sangre|tosiendo sangre)` },

  // ── Unconscious or unresponsive ────────────────────────────────────────
  { kind: 'unconscious', re: `(passed out|fainted|blacked out|unconscious|unresponsive|wont wake up|will not wake up|not waking up|cant wake (him|her|them|my))` },
  { kind: 'unconscious', re: `(se desmayo|desmayad[oa]|inconsciente|no despierta|no reacciona|no responde)` },

  // ── Seizure ────────────────────────────────────────────────────────────
  { kind: 'seizure', re: `(having a seizure|had a seizure|seizing|convuls[a-z]*|is shaking and wont stop)` },
  { kind: 'seizure', re: `(convulsion[a-z]*|convulsionando|ataque epileptico)` },

  // ── Overdose or poisoning ──────────────────────────────────────────────
  { kind: 'overdose', re: `(overdos[a-z]*|took too many|took a bunch of|took a whole bottle|swallowed (pills|bleach|poison|something|a battery|batteries|detergent)|drank (bleach|poison|antifreeze|cleaner))` },
  { kind: 'overdose', re: `(sobredosis|tomo demasiadas|se tomo (todas|muchas)|trago (pastillas|cloro|veneno|una pila|algo)|tomo cloro|bebio cloro)` },

  // ── Suicide or self-harm risk ──────────────────────────────────────────
  { kind: 'self-harm', re: `(kill (myself|my self)|end (my|it) (life|all)|ending (my life|it all)|want to die|wanna die|suicid[a-z]*|hurt myself|harm myself|cut myself|take my (own )?life|better off dead|dont want to (live|be alive|be here anymore)|no reason to live)` },
  { kind: 'self-harm', re: `(matarme|suicid[a-z]*|quitarme la vida|quiero morir[a-z]*|no quiero vivir|hacerme dano|lastimarme|cortarme)` },

  // ── Severe allergic reaction ───────────────────────────────────────────
  { kind: 'allergy', re: `(throat|tongue|lips?)${gap(3)} (swell[a-z]*|swollen|closing|closing up|tight)` },
  { kind: 'allergy', re: `(anaphyla[a-z]*|epi ?pen|cant swallow)` },
  { kind: 'allergy', re: `(garganta|lengua|labios?)${gap(3)} (hinchad[a-z]*|cerrando|inflamad[a-z]*|cerrada)` },
  { kind: 'allergy', re: `reaccion alergica (grave|fuerte|severa)` },

  // ── Serious injury ─────────────────────────────────────────────────────
  { kind: 'injury', re: `(hit (his|her|my|their) head${gap(3)} (and|now)${gap(3)} (confused|vomit[a-z]*|throwing up|wont wake|passed out)|bone${gap(1)} (is )?sticking out|car (crash|accident|wreck)|been shot|was shot|got shot|gunshot|stabbed|severe burn|bad burn|burned badly)` },
  { kind: 'injury', re: `(hueso${gap(1)} (salido|afuera)|accidente de (carro|coche|auto)|le dispararon|balazo|apunalad[oa]|quemadura (grave|fuerte))` },
];

const COMPILED = RULES.map((r) => ({ ...r, regex: new RegExp(` ${r.re}(?= )`, 'g') }));

function negatedBefore(norm, index) {
  // Look at up to 3 words right before the match, stopping at punctuation.
  const before = norm.slice(0, index).trim().split(' ').slice(-3);
  for (let i = before.length - 1; i >= 0; i--) {
    const w = before[i];
    if (/^[,.;:!?]$/.test(w)) return false;
    if (NEGATORS.has(w)) return true;
  }
  return false;
}

/**
 * Screen a message. Returns:
 *   { emergency: boolean, kinds: string[], matches: [{ kind, phrase }], action }
 * action is '988' when the only signal is suicide or self-harm risk, '911'
 * otherwise. Self-harm replies still include 911 for immediate danger.
 */
export function screenEmergency(text) {
  const norm = normalizeText(text);
  const matches = [];
  for (const rule of COMPILED) {
    rule.regex.lastIndex = 0;
    let m;
    while ((m = rule.regex.exec(norm))) {
      const phrase = m[0].trim();
      if (rule.negatable && (negatedBefore(norm, m.index) || INNER_NEGATION.test(` ${phrase} `))) continue;
      matches.push({ kind: rule.kind, phrase });
    }
  }
  const kinds = [...new Set(matches.map((m) => m.kind))];
  const emergency = kinds.length > 0;
  const action = !emergency ? null : kinds.every((k) => k === 'self-harm') ? '988' : '911';
  return { emergency, kinds, matches, action };
}

export const EMERGENCY_KINDS = [...new Set(RULES.map((r) => r.kind))];
