/**
 * Coarse areas of the Richmond region, used only to rank results ("in or near
 * Southside"). They are approximate on purpose: ZIP codes and neighborhoods
 * don't line up exactly with these areas, so the navigator never claims a
 * distance or travel time from them. Real distances come only from the
 * browser's location, which the visitor chooses to share.
 */

export const REGIONS = {
  downtown: { en: 'Downtown', es: 'el centro' },
  'east-end': { en: 'the East End', es: 'el East End' },
  northside: { en: 'Northside', es: 'Northside' },
  southside: { en: 'Southside', es: 'Southside (sur de Richmond)' },
  west: { en: 'the West End and Near West End', es: 'el West End' },
  henrico: { en: 'Henrico County', es: 'el condado de Henrico' },
  chesterfield: { en: 'Chesterfield County', es: 'el condado de Chesterfield' },
};

/** Areas that border each other, for "near" matches. */
export const NEIGHBORS = {
  downtown: ['east-end', 'northside', 'southside', 'west'],
  'east-end': ['downtown', 'northside', 'henrico'],
  northside: ['downtown', 'east-end', 'west', 'henrico'],
  southside: ['downtown', 'chesterfield'],
  west: ['downtown', 'northside', 'henrico'],
  henrico: ['east-end', 'northside', 'west'],
  chesterfield: ['southside'],
};

/** ZIP code → area (approximate; used when a place's `area` label is missing). */
const ZIP_REGION = {
  23219: 'downtown', 23220: 'downtown', 23298: 'downtown', 23284: 'downtown',
  23223: 'east-end',
  23222: 'northside', 23227: 'northside',
  23224: 'southside', 23225: 'southside',
  23221: 'west', 23226: 'west', 23230: 'west',
  23228: 'henrico', 23229: 'henrico', 23231: 'henrico', 23233: 'henrico', 23238: 'henrico', 23294: 'henrico', 23060: 'henrico', 23059: 'henrico', 23150: 'henrico', 23075: 'henrico',
  23237: 'chesterfield', 23832: 'chesterfield', 23234: 'chesterfield', 23235: 'chesterfield', 23236: 'chesterfield', 23112: 'chesterfield', 23113: 'chesterfield', 23114: 'chesterfield', 23120: 'chesterfield', 23831: 'chesterfield', 23836: 'chesterfield', 23838: 'chesterfield',
};

/** A listing location's `area` label → area. */
const AREA_REGION = {
  downtown: 'downtown',
  'vcu medical campus': 'downtown',
  'church hill': 'east-end',
  'east end': 'east-end',
  northside: 'northside',
  southside: 'southside',
  manchester: 'southside',
  'st. mary’s hospital campus': 'west',
  'near west end': 'west',
  'chesterfield county': 'chesterfield',
  'eastern henrico': 'henrico',
  'western henrico': 'henrico',
  'northern henrico': 'henrico',
};

/** The area of one listing location. */
export function regionOfLocation(location) {
  if (!location) return null;
  const area = (location.area || '').toLowerCase();
  if (area === 'west end') return ZIP_REGION[location.zip] === 'henrico' ? 'henrico' : 'west';
  return AREA_REGION[area] || ZIP_REGION[location.zip] || null;
}

export function regionOfZip(zip) {
  return ZIP_REGION[zip] || null;
}

/**
 * Place words a visitor might type (normalized text), mapped to areas.
 * Order matters: longer phrases first.
 */
export const PLACE_WORDS = [
  ['south side', ['southside']], ['southside', ['southside']], ['south richmond', ['southside']], ['sur de richmond', ['southside']], ['lado sur', ['southside']], ['manchester', ['southside']], ['hull street', ['southside']], ['broad rock', ['southside']], ['jefferson davis', ['southside']], ['midlothian turnpike', ['southside']],
  ['east end', ['east-end']], ['eastend', ['east-end']], ['church hill', ['east-end']], ['fulton', ['east-end']], ['creighton', ['east-end']], ['mosby', ['east-end']], ['fairfield', ['east-end']],
  ['north side', ['northside']], ['northside', ['northside']], ['highland park', ['northside']], ['brookland park', ['northside']], ['gilpin', ['northside']],
  ['downtown', ['downtown']], ['jackson ward', ['downtown']], ['monroe park', ['downtown']], ['vcu', ['downtown']], ['el centro', ['downtown']], ['centro de richmond', ['downtown']],
  ['near west end', ['west']], ['west end', ['west', 'henrico']], ['the fan', ['west']], ['museum district', ['west']], ['carytown', ['west']],
  ['short pump', ['henrico']], ['glen allen', ['henrico']], ['henrico', ['henrico']], ['sandston', ['henrico']], ['varina', ['henrico']], ['highland springs', ['henrico']], ['lakeside', ['henrico']],
  ['chesterfield', ['chesterfield']], ['midlothian', ['chesterfield']], ['chester', ['chesterfield']], ['bensley', ['chesterfield']], ['ettrick', ['chesterfield']],
];
