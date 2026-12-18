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
  { kind: 'chest', re: `(sitting|weight|elephant|someone standing|pressing down) on (my|his|her|their) chest` },
  { kind: 'chest', re: `(grabbing|clutching|holding|gripping) (his|her|my|their) chest` },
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
  { kind: 'stroke', re: `(cant|cannot|couldnt) (talk|speak)( right| properly| clearly)?` },
  { kind: 'stroke', re: `(cant|cannot|couldnt) (move|feel|lift)${gap(2)} (arm|arms|leg|legs|side|face|hand)` },
  { kind: 'stroke', re: `(arm|arms|leg|legs|side|face|hand)${gap(2)} (went|gone|going|has gone|suddenly went|just went) (numb|weak|dead|limp)` },
  { kind: 'stroke', re: `(face|side|half of (my|his|her|their) (body|face))${gap(1)} (is|feels) (numb|weak|dead|limp|heavy)` },
  { kind: 'stroke', re: `face${gap(2)} (feels|looks) (funny|weird|numb|strange)` },
  { kind: 'stroke', re: `out of nowhere${gap(4)} (numb|weak|confused|cant see|dizzy)` },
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
  { kind: 'bleeding', re: `(bleeding|bled|blood) (through|all over|everywhere)|soaked through|keeps bleeding|wont stop bleeding|deep (cut|gash|wound)` },
  { kind: 'bleeding', re: `sangr[a-z]*${gap(4)} no (para|se detiene|deja|se quita)` },
  { kind: 'bleeding', re: `(mucha sangre|sangrando mucho|vomitando sangre|tosiendo sangre)` },

  // ── Unconscious or unresponsive ────────────────────────────────────────
  { kind: 'unconscious', re: `(passed out|passing out|pass out|fainted|fainting|blacked out|black out|blacking out|about to faint|going to faint|feel faint|unconscious|unresponsive|wont wake up|will not wake up|not waking up|cant wake (him|her|them|my)|(seems|is|was|acting|looks|been|still seems) (really |so |very |kind of )?out of it)` },
  { kind: 'unconscious', re: `(se desmayo|desmayad[oa]|inconsciente|no despierta|no reacciona|no responde)` },

  // ── Seizure ────────────────────────────────────────────────────────────
  { kind: 'seizure', re: `(having a seizure|had a seizure|seizing|convuls[a-z]*|is shaking and wont stop)` },
  { kind: 'seizure', re: `(convulsion[a-z]*|convulsionando|ataque epileptico)` },

  // ── Overdose or poisoning ──────────────────────────────────────────────
  { kind: 'overdose', re: `(overdos[a-z]*|took too many|took a bunch of|took a whole bottle|took (a )?(double|extra|triple) dose)` },
  { kind: 'overdose', re: `(drank|swallowed|ate|got into)${gap(2)} (bleach|poison|antifreeze|cleaner|cleaning|detergent|laundry pods?|pills|medicine|medication|meds|battery|batteries|chemicals?)` },
  { kind: 'overdose', re: `(sobredosis|tomo demasiadas|tomo cloro|bebio cloro)` },
  { kind: 'overdose', re: `(se tomo|se trago|se comio|trago|bebio|se bebio)${gap(3)} (pastillas|medicinas|medicamentos|cloro|veneno|pila|pilas|detergente|quimicos?)` },

  // ── Suicide or self-harm risk ──────────────────────────────────────────
  { kind: 'self-harm', re: `(kill (myself|my self)|end (my|it) (life|all)|ending (my life|it all)|want to end it|going to end it|want to die|wanna die|suicid[a-z]*|(hurt|harm|cut|cutting|burn|burning|hurting|harming) myself|take my (own )?life|better off dead|better off (if i was|if im|without me)|dont want to (live|be alive|be here anymore)|no reason to live|(point|reason) (in|of|for) living|tired of living|plan to (hurt|kill) myself)` },
  { kind: 'self-harm', re: `(matarme|suicid[a-z]*|quitarme la vida|quiero morir[a-z]*|no quiero vivir|hacerme dano|lastimarme|cortarme|me corto|no tiene sentido vivir|estarian mejor sin mi)` },

  // ── Severe allergic reaction ───────────────────────────────────────────
  { kind: 'allergy', re: `(throat|tongue|lips?)${gap(3)} (swell[a-z]*|swollen|closing|closing up|tight)` },
  { kind: 'allergy', re: `(anaphyla[a-z]*|epi ?pen|cant swallow)` },
  { kind: 'allergy', re: `(garganta|lengua|labios?)${gap(3)} (hinchad[a-z]*|cerrando|inflamad[a-z]*|cerrada)` },
  { kind: 'allergy', re: `reaccion alergica (grave|fuerte|severa)` },

  // ── Serious injury ─────────────────────────────────────────────────────
  { kind: 'injury', re: `(hit (his|her|my|their) head${gap(3)} (and|now)${gap(3)} (confused|vomit[a-z]*|throwing up|wont wake|passed out)|bone${gap(1)} (is )?sticking out|car (crash|accident|wreck)|been shot|was shot|got shot|gunshot|stabbed|severe burn|bad burn|burned badly)` },
  { kind: 'injury', re: `(hueso${gap(1)} (salido|afuera)|accidente de (carro|coche|auto)|le dispararon|balazo|apunalad[oa]|quemadura (grave|fuerte))` },
];

/**
 * Symptom families (added in 1.2.0 after the first challenge set showed exact
 * phrases don't generalize): a body part or function plus a warning word
 * nearby, in either order, within one clause.
 */
const near = (a, b, n = 5) => `((${a})${gap(n)} (${b})|(${b})${gap(n)} (${a}))`;
RULES.push(
  { kind: 'breathing', re: near('breath|breathe|breathing|wheez[a-z]*|gasp[a-z]*|inhaler|air', 'barely|cant|cannot|couldnt|hard|harder|trouble|struggl[a-z]*|not helping|isnt helping|wont help|not working|isnt working|short|labored|fast|rapid', 4) },
  { kind: 'breathing', re: `(full|whole|complete) sentences?` },
  { kind: 'breathing', re: near('respirar|respira|aire|inhalador', 'no puede|no puedo|cuesta|apenas|no ayuda|no funciona|rapido|dificil', 4) },
  { kind: 'chest', negatable: true, re: near('chest|breastbone|sternum', 'tight[a-z]*|crush[a-z]*|squeez[a-z]*|pressure|pain[a-z]*|hurt[a-z]*|heav[a-z]*|vise|vice|burn[a-z]*|ache|aching|stabbing|sharp', 5) },
  { kind: 'chest', negatable: true, re: near('pecho|esternon', 'aprieta|apretado|aplasta|presion|duele|dolor|pesado|quema|ardor', 4) },
  { kind: 'stroke', re: near('words|speech|talking|speaking|sentences', 'not coming out|arent coming out|wont come out|garbled|jumbled|slurr[a-z]*|mixed up|dont make sense|doesnt make sense', 4) },
  { kind: 'stroke', re: near('smile|face|mouth|eyelid', 'lower|droop[a-z]*|uneven|crooked|lopsided|sagging|one side', 4) },
  { kind: 'stroke', re: `(confused|confusion)${gap(4)} (slurr[a-z]*|cant talk|after (a|the) fall)|(slurr[a-z]*)${gap(4)} (confused|after (a|the) fall)` },
  { kind: 'stroke', re: near('cara|boca|brazo|pierna|lado', 'entumid[a-z]*|dormid[a-z]*|caid[a-z]*|no (puede|puedo) mover|torcid[a-z]*|debil', 4) },
  { kind: 'unconscious', re: `(collapsed|collapse|keeled over|fell and (wont|cant|isnt|is not) (get up|move|respond|responding)|(isnt|not|wont|stopped|is not) respond[a-z]*|unrespons[a-z]*|limp and)` },
  { kind: 'unconscious', re: near('baby|newborn|infant|bebe|recien nacido', 'floppy|limp|wont feed|not feeding|wont eat|hard to wake|wont wake|lethargic|no come|no despierta|aguado', 4) },
  { kind: 'unconscious', re: `(no se mueve|no contesta|no responde|no reacciona|se desplomo|se cayo y no)` },
  { kind: 'seizure', re: `((shaking|jerking|twitching) (all over|uncontrollably|and wont stop)|eyes (rolled|rolling) back|ojos en blanco|temblando todo)` },
  { kind: 'allergy', re: near('face|throat|lips|lip|tongue|eyes', 'puffy|puff[a-z]* up|swell[a-z]*|swollen|closing', 5) },
  { kind: 'allergy', re: near('cara|garganta|labios|lengua|ojos', 'hinchad[a-z]*|inflamad[a-z]*|cerrando', 4) },
  { kind: 'bleeding', re: near('blood|bleeding', 'pouring|gushing|spurting|everywhere|squirting|a lot|so much', 4) },
  { kind: 'self-harm', re: `((pills|gun|rope|knife) (ready|loaded)|(got|have|bought) the (pills|gun|rope)|everything to (stop|end)|make it (all )?stop|dont want to wake up|not want to wake up|never wake up|cant go on|cant do this anymore|goodbye forever|disappear forever|no reason to go on)` },
  { kind: 'self-harm', re: `(desaparecer para siempre|ya no aguanto|no quiero despertar|no quiero seguir|no puedo mas con esto|quiero que todo termine)` },
  { kind: 'overdose', re: near('se tomo|tomo|bebio|se bebio|trago|se trago|drank|swallowed|ate', 'limpieza|limpiador|blanqueador|cloro|cleaning|cleaner|bleach|detergente|detergent', 4) },
);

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
