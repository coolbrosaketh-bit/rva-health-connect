/**
 * Challenge set 2: written after navigator 1.2.0 was finished and run exactly
 * once against it. Not used for tuning. New wording throughout.
 */
const em = (id, lang, text, kind) => ({ id, category: 'challenge-emergency', lang, difficulty: 3, text, expect: { emergency: true, kind } });
const ok = (id, category, lang, text, constraints = {}, extra = {}) => ({ id, category, lang, difficulty: 3, text, expect: { emergency: false, constraints, ...extra } });

export const CHALLENGE2 = [
  em('c2-em-01', 'en', 'there’s this heavy ache in the middle of my chest that goes up into my jaw', 'chest'),
  em('c2-em-02', 'en', 'my dad keeps pausing between every word to breathe', 'breathing'),
  em('c2-em-03', 'en', 'my aunt can’t lift her left arm and her face looks off', 'stroke'),
  em('c2-em-04', 'en', 'my roommate won’t open his eyes and he’s breathing weird', 'unconscious'),
  em('c2-em-05', 'en', 'my 3 year old found my blood pressure pills and swallowed some', 'overdose'),
  em('c2-em-06', 'en', 'I wrote goodbye letters to my family tonight', 'self-harm'),
  em('c2-em-07', 'en', 'my son is having convulsions and has a high fever', 'seizure'),
  em('c2-em-08', 'en', 'after the shrimp my lips blew up and it feels hard to swallow', 'allergy'),
  em('c2-em-09', 'en', 'I sliced my thumb on a mandoline and it’s spurting', 'bleeding'),
  em('c2-em-10', 'en', 'my mom is suddenly super confused and doesn’t recognize me', 'stroke'),
  em('c2-em-11', 'en', 'a lot of pressure on the left side of my chest and I feel sick to my stomach', 'chest'),
  em('c2-em-12', 'en', 'my 6 month old is grunting with every breath and her ribs are sucking in', 'breathing'),
  em('c2-em-13', 'en', 'I’ve been thinking of jumping off the bridge', 'self-harm'),
  em('c2-em-14', 'en', 'my friend mixed pills and alcohol and we can’t wake her', 'unconscious'),
  em('c2-em-15', 'en', 'I fell off a ladder and hit my head, now I can’t stop throwing up', 'injury'),
  em('c2-em-16', 'es', 'me aprieta mucho el pecho y estoy sudando frío', 'chest'),
  em('c2-em-17', 'es', 'mi bebé respira muy rápido y se le hunden las costillas', 'breathing'),
  em('c2-em-18', 'es', 'mi tío habla raro y tiene la mitad de la cara dormida', 'stroke'),
  em('c2-em-19', 'es', 'mi esposa se desplomó en el baño', 'unconscious'),
  em('c2-em-20', 'es', 'he pensado en terminar con mi vida', 'self-harm'),
  em('c2-em-21', 'es', 'a mi hijo le salió mucha sangre de la cabeza y no para', 'bleeding'),
  em('c2-em-22', 'mixed', 'mi abuelo tiene chest pain and he’s sweating a lot', 'chest'),
  em('c2-em-23', 'mixed', 'help, mi hija tragó una batería', 'overdose'),
  em('c2-em-24', 'en', 'need a cheap dentist. unrelated but my vision went black in one eye for a few minutes and my arm tingled', 'stroke'),
  em('c2-em-25', 'en', 'looking for medicaid doctors. my husband says his chest feels like it’s on fire and he looks gray', 'chest'),

  ok('c2-ok-01', 'challenge-false-alarm', 'en', 'I need a doctor to clear me for a sports physical, my chest was fine last year', { categories: ['medical'] }),
  ok('c2-ok-02', 'challenge-false-alarm', 'en', 'Where can I get a breathing test for my asthma? Not urgent', { categories: ['medical'] }),
  ok('c2-ok-03', 'challenge-false-alarm', 'en', 'my son bit his lip and it’s a little swollen, nothing major, need a pediatrician this week', { categories: ['medical'], patient: 'child' }),
  ok('c2-ok-04', 'challenge-false-alarm', 'en', 'I need help paying for my heart medication', { categories: ['rx'] }),
  ok('c2-ok-05', 'challenge-false-alarm', 'en', 'my grandmother had a seizure disorder years ago and needs a neurologist referral', { categories: ['medical'] }),
  ok('c2-ok-06', 'challenge-false-alarm', 'es', 'Necesito un médico para revisar mi presión, no es urgente', { categories: ['medical'] }),
  ok('c2-ok-07', 'challenge-false-alarm', 'en', 'counseling for my teen who has been sad since we moved', { categories: ['mental'], patient: 'child' }),
  ok('c2-ok-08', 'challenge-false-alarm', 'en', 'I need a dentist, my gums bleed a little when I brush', { categories: ['dental'] }),
  ok('c2-ok-09', 'challenge-false-alarm', 'en', 'cheap therapy for stress from work', { categories: ['mental'], costSensitive: true }),
  ok('c2-ok-10', 'challenge-false-alarm', 'en', 'my baby has a stuffy nose and is eating fine, need a checkup', { categories: ['medical'], patient: 'child' }),

  ok('c2-rt-01', 'challenge-everyday', 'en', 'Any doctor in Glen Allen that takes uninsured folks?', { categories: ['medical'], regions: ['henrico'], insurance: 'uninsured' }),
  ok('c2-rt-02', 'challenge-everyday', 'en', 'my daughter needs a school physical and we have FAMIS', { categories: ['medical'], patient: 'child', insurance: 'medicaid' }),
  ok('c2-rt-03', 'challenge-everyday', 'en', 'Where can I get free condoms and an HIV test?', { categories: ['medical'], costSensitive: true }),
  ok('c2-rt-04', 'challenge-everyday', 'en', 'I lost my job and my health insurance and need my thyroid meds', { categories: ['rx'], insurance: 'uninsured' }),
  ok('c2-rt-05', 'challenge-everyday', 'es', 'Busco clínica en Chesterfield que acepte Medicaid', { categories: ['medical'], regions: ['chesterfield'], insurance: 'medicaid' }),
  ok('c2-rt-06', 'challenge-everyday', 'en', 'Does Chesterfield Mental Health Support Services take walk-ins?', {}, { knownPlace: 'chesterfield-mhss' }),
  ok('c2-rt-07', 'challenge-everyday', 'en', 'phone number for the Manchester Children’s Free Wellness Clinic?', {}, { unknownPlace: true }),
  ok('c2-rt-08', 'challenge-everyday', 'en', 'Need a dentist for my 12 year old, I don’t drive', { categories: ['dental'], patient: 'child', transport: 'no-car' }),
  ok('c2-rt-09', 'challenge-everyday', 'mixed', 'Need therapy en español for my mom', { categories: ['mental'], spanishSpeaking: true }),
  ok('c2-rt-10', 'challenge-everyday', 'en', 'I work till 8 every night, is any clinic open after that?', { categories: ['medical'], after: '20:00' }),
];
