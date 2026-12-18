# Build progress: AI health-access platform

This log lets any future working session pick up where the last one stopped.
The full plan is the Stage 0 audit and architecture doc:
https://claude.ai/artifact/Ax3FBP6fFATJA3HfuAmNnM

## Current stage

**Stage 1a: data foundation**, first half done (schema, JSON export, structured
fields for the existing 15 listings). Second half (growing the directory to
roughly 40 to 60 sourced listings) is next.

## Decisions made

| Date | Decision |
| --- | --- |
| 2026-12-17 | Architecture approved: GitHub Pages front end, one Cloudflare Worker for AI calls (Stage 1c), GitHub Actions for scheduled jobs, the repo as the database, pull requests as the approval queue. |
| 2026-12-17 | Directory expansion approved: about 40 to 60 sourced listings across Richmond, Henrico and Chesterfield; the owner spot-checks at least 1 in 5. |
| 2026-12-17 | Work arrives as pull requests for the owner to review and merge. |
| 2026-12-17 | `resources.js` stays the file people edit; `data/resources.json` is generated from it and checked in CI. |
| 2026-12-17 | Structured fields use one rule everywhere: `true` = verified yes, `false` = verified no, `null`/missing = not verified. They are filled only from the listing's own sources. |
| 2026-12-17 | `serves` means "accepting as new patients" (so Care-A-Van records adults: false). |

## Completed

### Stage 0 (2026-12-17)
- Audited commit `e9d33d4`: 15 listings, 76 passing tests, no backend.
- Wrote the architecture doc linked above.

### Stage 1a, part 1 (2026-12-17), branch `stage-1a-data-foundation`
- `data/schema/resource.schema.json`: JSON Schema (draft 2020-12) for every listing, including the new structured fields. Rejects unknown fields, wrong types and unknown categories.
- `assets/js/lib/hours.js`: parses the written hours ("Mon–Thu 8 a.m.–5 p.m., Fri 8 a.m.–noon") into data, refuses formats it doesn't understand, and answers `isOpenAt` / `opensLaterThan`.
- Structured fields added to the 15 listings from their own verified text only: `serves`, `walkIn`, `appointmentRequired`, `languages`, `transportAssistance`, `alwaysOpen`, `locations[].openHours`, `locations[].transit`, `verification.structured`.
- `scripts/build-data.mjs` and the generated `data/resources.json`.
- Tests: schema validation per listing, `openHours` must equal the parsed `hours`, structured keys must be the listing's own categories, the JSON must be current, plus hours-parser tests.
- CI now runs `npm ci` then `npm test`.

## Files created or changed in Stage 1a, part 1

- New: `assets/js/lib/hours.js`, `data/schema/resource.schema.json`, `data/resources.json`, `scripts/build-data.mjs`, `tests/schema.test.mjs`, `tests/hours.test.mjs`, `docs/PROGRESS.md`, `.gitignore`, `package-lock.json`
- Changed: `assets/js/data/resources.js` (structured fields and field reference), `package.json` (Ajv dev dependency, `build:data` and `check:data` scripts), `.github/workflows/test.yml`, `README.md`
- Not changed: every UI, CSS and map file. The site looks and behaves exactly as before.

## Tests

| Date | Result |
| --- | --- |
| 2026-12-17 | 144 of 144 pass on Node 22 (76 existing + 68 new). Deliberately breaking an `openHours` value or a field type makes the suite fail, as intended. |

## Dependencies

- Development only: `ajv` 8 (schema validation in tests).
- Runtime: none added. The site still ships zero packages beyond Leaflet.

## Environment variables and secrets

None yet. Needed from Stage 1c: `ANTHROPIC_API_KEY` (Worker secret and Actions secret) and `CLOUDFLARE_API_TOKEN` (Actions secret).

## Known gaps

- Languages are verified for only 2 listings (988 offers Spanish; Care-A-Van offers interpreters). CrossOver is tagged "spanish" but its listing text names no language, so it was left unverified.
- No listing states walk-in policy for medical care.
- Only 6 in-person medical clinics; one medical site is open past 6 p.m. (CrossOver Henrico, Mondays).
- The site was loaded in a simulated browser (jsdom) on this branch and on `main`: both render all 15 cards, a "dentist" search shows the same 4, and no script errors. It hasn't yet been opened in a real browser; no UI file was touched.

## Next steps

1. Stage 1a, part 2: research and add new listings, each with sources and structured fields, in batches the owner can spot-check.
2. Neighborhood and ZIP lookup table for the navigator's location reading.
3. Bus-stop data for transit estimates, after reading GRTC's developer license.
4. Stage 1a gate review with the owner.

## Open questions for the owner

Budget (needed for Stage 1c), clinical reviewer, Spanish reviewer, analytics wording, and about 60 held-out test scenarios. Details in the Stage 0 doc.
