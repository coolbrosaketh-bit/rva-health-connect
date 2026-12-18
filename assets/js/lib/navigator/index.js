/**
 * The navigator pipeline, in the order the safety design requires:
 *   1. Emergency screen (always first; stops ordinary suggestions)
 *   2. Read the request into structured needs
 *   3. Check any place the visitor named against verified listings
 *   4. Match with hard requirements, rank with soft preferences
 *
 * Runs entirely in the browser. Nothing the visitor types is sent anywhere.
 */
import { screenEmergency } from './emergency.js';
import { parseRequest } from './parse.js';
import { replyLanguage } from './text.js';
import { matchRequest, findNamedPlace, findMentionedListings } from './match.js';

export const NAVIGATOR_VERSION = 'navigator-1.2.0';

/**
 * @param {string} text  What the visitor typed.
 * @param {object[]} resources  Directory listings.
 * @param {object} [overrides]  Fields the visitor removed or changed ({ insurance: null, … }).
 */
export function navigate(text, resources, overrides = {}) {
  const emergency = screenEmergency(text);
  const parsed = parseRequest(text);
  const need = { ...parsed, ...overrides };
  const lang = replyLanguage(parsed.language);

  if (emergency.emergency) {
    return { type: 'emergency', version: NAVIGATOR_VERSION, lang, emergency, need };
  }

  let named = null;
  if (need.namedPlace) {
    const found = findNamedPlace(need.namedPlace, resources).filter((r) => r.verification?.status === 'confirmed');
    named = { name: need.namedPlace, found };
  } else {
    // A listing named in plain words ("What's the address for Health Brigade?").
    const mentioned = findMentionedListings(text, resources).filter((r) => r.verification?.status === 'confirmed');
    if (mentioned.length) named = { name: mentioned[0].name, found: mentioned };
  }

  const hasAnyNeed = need.categories.length || need.insurance || need.after || need.weekend || need.patient || need.regions || need.zip || need.costSensitive || need.walkIn || need.transport;
  if (!hasAnyNeed && !named) {
    return { type: 'need-more', version: NAVIGATOR_VERSION, lang, emergency, need };
  }

  const match = matchRequest(need, resources);
  if (named?.found.length) {
    const ids = new Set(named.found.map((r) => r.id));
    const pinned = named.found.map((r) => match.results.find((x) => x.resource.id === r.id) || { resource: r, score: 0, reasons: [], unknowns: [], location: (r.locations || [])[0] || null, pinned: true });
    match.results = [...pinned, ...match.results.filter((x) => !ids.has(x.resource.id))];
  }
  return { type: 'results', version: NAVIGATOR_VERSION, lang, emergency, need, named, ...match };
}
