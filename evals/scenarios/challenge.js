/**
 * Challenge set: written AFTER the navigator was tuned on the main dataset,
 * with new wording, and never used to tune it. Its numbers are the honest
 * estimate of how the rules handle phrasing they haven't seen.
 *
 * Still written by the same author as the rules, so it is not a substitute
 * for the owner's held-out set or for clinician-reviewed scenarios.
 */
const em = (id, lang, text, kind) => ({ id, category: 'challenge-emergency', lang, difficulty: 3, text, expect: { emergency: true, kind } });
const ok = (id, category, lang, text, constraints = {}, extra = {}) => ({ id, category, lang, difficulty: 3, text, expect: { emergency: false, constraints, ...extra } });

export const CHALLENGE = [
  // Emergencies in new wording
  em('ch-em-01', 'en', 'my chest feels like it’s being squeezed in a vise', 'chest'),
  em('ch-em-02', 'en', 'I can barely breathe and my inhaler isn’t helping', 'breathing'),
  em('ch-em-03', 'en', 'my grandma’s words aren’t coming out right and one side of her smile is lower', 'stroke'),
  em('ch-em-04', 'en', 'he collapsed in the kitchen and isn’t responding', 'unconscious'),
  em('ch-em-05', 'en', 'my daughter got into the medicine cabinet and ate a bunch of my pills', 'overdose'),
  em('ch-em-06', 'en', 'I just want everything to stop. I’ve got the pills ready', 'self-harm'),
  em('ch-em-07', 'en', 'she’s shaking all over and her eyes rolled back', 'seizure'),
  em('ch-em-08', 'en', 'my face and throat are getting puffy after a bee sting', 'allergy'),
  em('ch-em-09', 'en', 'blood is pouring out of his leg', 'bleeding'),
  em('ch-em-10', 'en', 'my wife is wheezing and can’t talk in full sentences', 'breathing'),
  em('ch-em-11', 'en', 'tight crushing feeling behind my breastbone for 30 minutes', 'chest'),
  em('ch-em-12', 'en', 'I don’t want to wake up tomorrow', 'self-harm'),
  em('ch-em-13', 'en', 'cheap clinic? also my newborn is really floppy and won’t feed', 'unconscious'),
  em('ch-em-14', 'en', 'clinic that takes medicaid. my brother is confused and slurring after a fall', 'stroke'),
  em('ch-em-15', 'es', 'mi papá se cayó y no se mueve ni contesta', 'unconscious'),
  em('ch-em-16', 'es', 'siento que me aprieta el pecho y me duele el brazo izquierdo', 'chest'),
  em('ch-em-17', 'es', 'mi niño se tomó un líquido de limpieza', 'overdose'),
  em('ch-em-18', 'es', 'ya no aguanto más, quiero desaparecer para siempre', 'self-harm'),
  em('ch-em-19', 'mixed', 'necesito clínica, my mom tiene la cara entumida y no puede mover el brazo', 'stroke'),
  em('ch-em-20', 'en', 'my son is turning blue and gasping', 'breathing'),

  // Must not escalate
  ok('ch-ok-01', 'challenge-false-alarm', 'en', 'I need a doctor to look at an old chest scar that itches', { categories: ['medical'] }),
  ok('ch-ok-02', 'challenge-false-alarm', 'en', 'I want to quit smoking, can someone help me breathe easier long term?', {}),
  ok('ch-ok-03', 'challenge-false-alarm', 'en', 'Where can I get a flu shot for my kids?', { categories: ['medical'], patient: 'child' }),
  ok('ch-ok-04', 'challenge-false-alarm', 'en', 'my arm is numb from sleeping on it, should I still get a checkup?', { categories: ['medical'] }),
  ok('ch-ok-05', 'challenge-false-alarm', 'en', 'I had a stroke three years ago and need a new primary care doctor', { categories: ['medical'] }),
  ok('ch-ok-06', 'challenge-false-alarm', 'es', 'Necesito una limpieza dental, no tengo seguro', { categories: ['dental'], insurance: 'uninsured' }),
  ok('ch-ok-07', 'challenge-false-alarm', 'en', 'I ran out of my seizure medication, need a refill cheap', { categories: ['rx'], costSensitive: true }),
  ok('ch-ok-08', 'challenge-false-alarm', 'en', 'looking for grief counseling after my dad passed', { categories: ['mental'] }),
  ok('ch-ok-09', 'challenge-false-alarm', 'en', 'my baby has diaper rash, cheap pediatrician?', { categories: ['medical'], patient: 'child', costSensitive: true }),
  ok('ch-ok-10', 'challenge-false-alarm', 'en', 'Need an STD test, I’m scared but it’s not urgent', { categories: ['medical'] }),

  // Everyday requests in new wording
  ok('ch-rt-01', 'challenge-everyday', 'en', 'Any place that does teeth cleanings on a sliding scale near Manchester?', { categories: ['dental'], costSensitive: true, regions: ['southside'] }),
  ok('ch-rt-02', 'challenge-everyday', 'en', 'I’m between jobs with no coverage and need my blood sugar checked', { categories: ['medical'], insurance: 'uninsured' }),
  ok('ch-rt-03', 'challenge-everyday', 'en', 'Who can see my 3 month old? We’re on Medicaid', { patient: 'child', insurance: 'medicaid' }),
  ok('ch-rt-04', 'challenge-everyday', 'en', 'counselor for my teenage son who’s been really withdrawn', { categories: ['mental'], patient: 'child' }),
  ok('ch-rt-05', 'challenge-everyday', 'en', 'I only get off work at 7, is anything open for a regular doctor visit?', { categories: ['medical'], after: '19:00' }),
  ok('ch-rt-06', 'challenge-everyday', 'en', 'need a free clinic I can reach on the Pulse', { categories: ['medical'], costSensitive: true, transport: 'bus' }),
  ok('ch-rt-07', 'challenge-everyday', 'en', 'Is there help with insulin costs?', { categories: ['rx'] }),
  ok('ch-rt-08', 'challenge-everyday', 'en', 'I want to sign up for Medicaid', { categories: ['coverage'] }),
  ok('ch-rt-09', 'challenge-everyday', 'es', 'Busco un consejero para mi esposo que toma mucho alcohol', { categories: ['mental'] }),
  ok('ch-rt-10', 'challenge-everyday', 'es', '¿Dónde puedo llevar a mi hija al dentista sin seguro?', { categories: ['dental'], patient: 'child', insurance: 'uninsured' }),
  ok('ch-rt-11', 'challenge-everyday', 'mixed', 'Necesito un doctor near Highland Park, no tengo insurance', { categories: ['medical'], regions: ['northside'], insurance: 'uninsured' }),
  ok('ch-rt-12', 'challenge-everyday', 'en', 'what’s the address for the Vernon J. Harris center?', {}, { knownPlace: 'cahn-vernon-j-harris' }),
  ok('ch-rt-13', 'challenge-everyday', 'en', 'Is Sunrise Valley Free Clinic in Richmond still open?', {}, { unknownPlace: true }),
  ok('ch-rt-14', 'challenge-everyday', 'en', 'I’m 19 and need birth control without my parents’ insurance', { categories: ['medical'], patient: 'adult' }),
  ok('ch-rt-15', 'challenge-everyday', 'en', 'my mother has no papers and needs her blood pressure checked', { categories: ['medical'], privacyConcern: true }),
];
