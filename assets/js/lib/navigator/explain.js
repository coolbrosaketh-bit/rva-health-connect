/**
 * Plain-language wording for the navigator, in English and Spanish.
 * Every sentence is a fixed template filled from listing fields: nothing here
 * can state a fact that isn't in the data.
 *
 * Spanish wording needs review by a fluent speaker before real people rely on
 * it, especially the emergency messages.
 */
import { REGIONS } from './regions.js';

const CAT = {
  en: { medical: 'doctor visits', dental: 'dental care', mental: 'mental health care', rx: 'help with medicine costs', food: 'food', coverage: 'help getting health coverage' },
  es: { medical: 'consultas médicas', dental: 'atención dental', mental: 'salud mental', rx: 'ayuda con el costo de medicinas', food: 'comida', coverage: 'ayuda para conseguir seguro médico' },
};

const DAY = {
  en: { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' },
  es: { mon: 'lun', tue: 'mar', wed: 'mié', thu: 'jue', fri: 'vie', sat: 'sáb', sun: 'dom' },
};

export function formatClock(hhmm, lang = 'en') {
  const [h, m] = hhmm.split(':').map(Number);
  if (h === 24 || h === 0) return lang === 'es' ? 'medianoche' : 'midnight';
  if (h === 12 && m === 0) return lang === 'es' ? 'mediodía' : 'noon';
  const hour12 = ((h + 11) % 12) + 1;
  const suffix = lang === 'es' ? (h < 12 ? 'a. m.' : 'p. m.') : h < 12 ? 'a.m.' : 'p.m.';
  return `${hour12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${suffix}`;
}

function formatDays(days, lang) {
  const d = DAY[lang];
  if (days.length === 1) return d[days[0]];
  return `${d[days[0]]}–${d[days[days.length - 1]]}`;
}

export function categoryLabel(cat, lang = 'en') {
  return CAT[lang][cat] || cat;
}

/** One reason → one short line. */
export function reasonText(reason, lang = 'en') {
  const es = lang === 'es';
  switch (reason.code) {
    case 'category': return es ? `Ofrece ${CAT.es[reason.category]}` : `Offers ${CAT.en[reason.category]}`;
    case 'serves-children': return es ? 'Confirmado: atiende a niños' : 'Confirmed to see children';
    case 'serves-adults': return es ? 'Atiende a adultos' : 'Sees adults';
    case 'accepts-uninsured': return es ? 'Atiende a personas sin seguro' : 'Serves people without insurance';
    case 'accepts-medicaid': return es ? 'Acepta Medicaid' : 'Accepts Medicaid';
    case 'accepts-private': return es ? 'Acepta seguro privado' : 'Accepts private insurance';
    case 'open-late': return es ? `Abierto hasta las ${formatClock(reason.close, 'es')} (${formatDays(reason.days, 'es')})` : `Open until ${formatClock(reason.close)} (${formatDays(reason.days, 'en')})`;
    case 'open-weekend': return es ? 'Abre en fin de semana' : 'Open on the weekend';
    case 'cost-free': return es ? 'Gratis' : 'Free';
    case 'cost-sliding': return es ? 'Precio según sus ingresos (escala móvil)' : 'Sliding-scale fees based on income';
    case 'cost-reduced': return es ? 'Precio reducido' : 'Reduced cost';
    case 'walk-in': return es ? 'Acepta pacientes sin cita' : 'Takes walk-ins';
    case 'spanish': return es ? 'Se habla español' : 'Spanish spoken';
    case 'interpreters': return es ? 'Tiene intérpretes' : 'Interpreters available';
    case 'bus-nearby': return reason.routes?.length
      ? es ? `Cerca de las rutas de autobús GRTC ${reason.routes.join(' y ')}` : `Near GRTC bus routes ${reason.routes.join(' and ')}`
      : es ? 'Cerca de rutas de autobús GRTC' : 'Near GRTC bus routes';
    case 'ride-help': return es ? 'Ofrece transporte a las citas' : 'Offers rides to appointments';
    case 'same-zip': return es ? `En su código postal (${reason.zip})` : `In your ZIP code (${reason.zip})`;
    case 'in-area': return es ? `En ${REGIONS[reason.region]?.es || 'su zona'}` : `In ${REGIONS[reason.region]?.en || 'your area'}`;
    case 'near-area': return es ? `Cerca: en ${REGIONS[reason.region]?.es || 'una zona vecina'}` : `Nearby: in ${REGIONS[reason.region]?.en || 'a neighboring area'}`;
    default: return '';
  }
}

/** One unknown → one short "not verified" line. */
export function unknownText(unknown, lang = 'en') {
  const es = lang === 'es';
  switch (unknown.code) {
    case 'ages-unknown': return es ? 'No hemos confirmado qué edades atiende' : 'Ages served not verified';
    case 'cost-unknown': return es ? 'Costo no confirmado: pregunte al llamar' : 'Cost not verified — ask when you call';
    case 'walkin-unknown': return es ? 'No confirmado si aceptan sin cita' : 'Walk-ins not verified';
    case 'language-unknown': return es ? 'Idiomas no confirmados' : 'Languages not verified';
    case 'transit-unknown': return es ? 'Rutas de autobús no confirmadas' : 'Bus access not verified';
    default: return '';
  }
}

const MISSING = {
  en: { children: 'Not confirmed to see children — call to ask', insurance: 'The insurance you named isn’t confirmed', after: 'No verified hours at the time you asked', weekend: 'No verified weekend hours' },
  es: { children: 'No confirmado que atiende a niños; llame para preguntar', insurance: 'No confirmado que acepta ese seguro', after: 'Sin horario confirmado a la hora que pidió', weekend: 'Sin horario confirmado en fin de semana' },
};

export function missingText(code, lang = 'en') {
  return MISSING[lang][code] || '';
}

/** What the navigator understood, as short labels for removable chips. */
export function understoodChips(need, lang = 'en', { assumedCategory = false, category } = {}) {
  const es = lang === 'es';
  const chips = [];
  if (category) chips.push({ key: 'category', label: (assumedCategory ? (es ? 'Supuesto: ' : 'Assumed: ') : '') + categoryLabel(category, lang) });
  if (need.patient === 'child') chips.push({ key: 'patient', label: es ? 'Para un niño' : 'For a child' });
  if (need.insurance) chips.push({ key: 'insurance', label: { uninsured: es ? 'Sin seguro' : 'No insurance', medicaid: 'Medicaid', private: es ? 'Seguro privado' : 'Private insurance' }[need.insurance] });
  if (need.costSensitive) chips.push({ key: 'costSensitive', label: es ? 'Bajo costo' : 'Low cost' });
  if (need.after) chips.push({ key: 'after', label: es ? `Después de las ${formatClock(need.after, 'es')}` : `After ${formatClock(need.after)}` });
  if (need.weekend) chips.push({ key: 'weekend', label: es ? 'Fin de semana' : 'Weekend' });
  if (need.walkIn) chips.push({ key: 'walkIn', label: es ? 'Sin cita / hoy' : 'Walk-in / today' });
  if (need.transport) chips.push({ key: 'transport', label: need.transport === 'bus' ? (es ? 'En autobús' : 'By bus') : (es ? 'Sin carro' : 'No car') });
  if (need.spanishSpeaking) chips.push({ key: 'spanishSpeaking', label: es ? 'Español' : 'Spanish' });
  if (need.zip) chips.push({ key: 'zip', label: need.zip });
  else if (need.regions?.length) chips.push({ key: 'regions', label: REGIONS[need.regions[0]]?.[lang] || need.regions[0] });
  return chips;
}

/** Fixed messages. */
export const MESSAGES = {
  en: {
    emergencyTitle: 'This could be an emergency. Call 911 now.',
    emergencyBody: 'Some of what you described can be a sign of a medical emergency. Don’t wait for a clinic appointment. Call 911 or go to the nearest emergency room. Emergency rooms must screen and stabilize you whether or not you can pay.',
    selfHarmTitle: 'You don’t have to go through this alone. Call or text 988 now.',
    selfHarmBody: '988 is free, confidential and open 24/7 (press 2 for Spanish). If you might act on these thoughts or are in danger right now, call 911.',
    poisonLine: 'For poisoning or overdose questions, you can also call Poison Help at 1-800-222-1222.',
    emergencyBrowse: 'We’ve paused clinic suggestions for this message. If you’re not in danger, you can still browse the directory below.',
    found: (n, cat) => `${n} verified ${n === 1 ? 'place matches' : 'places match'}: ${cat}.`,
    noMatch: 'No verified place matches everything you asked for.',
    noMatch211: 'Call 211 (free; a person answers weekdays 9 a.m.–5 p.m.) to talk through other options, or remove one of the needs above.',
    nearMisses: 'Close, but one thing isn’t verified',
    otherOptions: 'Other ways to get help',
    assumed: 'You didn’t say what kind of care, so we showed doctor visits. Remove that chip or describe what you need.',
    privacy: 'You don’t need to give your name or immigration status to use this site. We don’t list each clinic’s policies on immigration status; you can ask when you call.',
    unknownPlace: (name) => `We don’t have a verified listing called “${name}”, so we won’t give an address or phone number for it. It may exist; 211 can help you check.`,
    knownPlace: (name) => `Here is the verified listing that matches “${name}”.`,
    needMore: 'Tell us what kind of help you need, for example a doctor, a dentist or counseling.',
    whyTitle: 'Why it matches',
    unknownTitle: 'Not verified',
  },
  es: {
    emergencyTitle: 'Esto podría ser una emergencia. Llame al 911 ahora.',
    emergencyBody: 'Algo de lo que describió puede ser señal de una emergencia médica. No espere una cita en una clínica. Llame al 911 o vaya a la sala de emergencias más cercana. Las salas de emergencia deben evaluarle y estabilizarle aunque no pueda pagar.',
    selfHarmTitle: 'No tiene que pasar por esto solo. Llame o envíe un mensaje de texto al 988 ahora.',
    selfHarmBody: 'El 988 es gratis, confidencial y está abierto las 24 horas (marque 2 para español). Si cree que podría actuar según esos pensamientos o está en peligro ahora, llame al 911.',
    poisonLine: 'Para preguntas sobre envenenamiento o sobredosis, también puede llamar a Poison Help al 1-800-222-1222.',
    emergencyBrowse: 'Pausamos las sugerencias de clínicas para este mensaje. Si no está en peligro, puede ver el directorio más abajo.',
    found: (n, cat) => `${n} ${n === 1 ? 'lugar verificado coincide' : 'lugares verificados coinciden'}: ${cat}.`,
    noMatch: 'Ningún lugar verificado cumple con todo lo que pidió.',
    noMatch211: 'Llame al 211 (gratis; atienden de lunes a viernes, de 9 a. m. a 5 p. m.) para hablar de otras opciones, o quite una de las necesidades de arriba.',
    nearMisses: 'Casi: falta confirmar una cosa',
    otherOptions: 'Otras formas de recibir ayuda',
    assumed: 'No dijo qué tipo de atención necesita, así que mostramos consultas médicas. Quite esa opción o describa lo que necesita.',
    privacy: 'No necesita dar su nombre ni su estatus migratorio para usar este sitio. No tenemos la política de cada clínica sobre estatus migratorio; puede preguntar cuando llame.',
    unknownPlace: (name) => `No tenemos un lugar verificado llamado “${name}”, así que no damos su dirección ni teléfono. Puede que exista; el 211 le puede ayudar a confirmarlo.`,
    knownPlace: (name) => `Este es el lugar verificado que coincide con “${name}”.`,
    needMore: 'Díganos qué tipo de ayuda necesita, por ejemplo un médico, un dentista o consejería.',
    whyTitle: 'Por qué coincide',
    unknownTitle: 'No confirmado',
  },
};
