# Build progress: AI health-access platform

This log lets any future working session pick up where the last one stopped.
The full plan is the Stage 0 audit and architecture doc:
https://claude.ai/artifact/Ax3FBP6fFATJA3HfuAmNnM

## Current stage

**Stage 1b: safety core and evaluation lab, built free with no AI.** Done on
branch `stage-1b-navigator-lab` (pull request #2, stacked on #1). Stage 1a part 2
(more listings) continues in parallel.

Owner decision (2026-12-17): build everything possible for free first. The
question-free navigator below runs in the browser with fixed rules; the AI
layer (Stage 1c) waits until there is a reason to spend money.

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

### Stage 1a, part 2, batch 1 (2026-12-17), same branch
Five new listings, each checked against the organization's own or a government page, with coordinates from the US Census geocoder:

| Listing | Area | Why it matters for the navigator |
| --- | --- | --- |
| CAHN Bermuda Medical Center | Chesterfield County | First medical clinic south of the river outside the city; open until 6 p.m. |
| CAHN Pediatrics Medical Center | St. Mary's campus | A children-only clinic with a sliding fee |
| Richmond and Henrico Health District Clinics | 4 sites | STI testing, PrEP, family planning, immunizations, TB; open to teens |
| Henrico Area Mental Health & Developmental Services | Glen Allen | Henrico's public mental health provider and 24/7 crisis line |
| Chesterfield Mental Health Support Services | Chesterfield | Walk-in same-day enrollment; open until 9 p.m. Tue to Thu; 24/7 crisis line |

Also: the site's "Listings last reviewed" footer now reads "Directory last updated", because listings now carry different check dates.

**Findings to verify, not applied.** Henrico County's primary care page (undated) disagrees with current data in places. It lists three CAHN sites (Greater Fulton, Henderson, Southside) that CAHN's own site no longer shows, so it is partly out of date. It also says Health Brigade has no pediatrics, that Health Brigade, Daily Planet and CrossOver have Spanish-speaking staff, that Daily Planet offers first-come walk-in medical care at 511 W Grace St, and that CrossOver's Richmond clinic opens at 8:30 a.m. (our listing says 8 a.m.). Each needs checking against the clinic's own site before it changes a listing. This is exactly the kind of drift the Stage 2 verification agent is meant to catch.

### Stage 1b (2026-12-17), branch `stage-1b-navigator-lab`
- **Navigator** (`assets/js/lib/navigator/`, `assets/js/ui/navigator.js`, `assets/css/navigator.css`): emergency screen (English and Spanish, negation-aware) → request reader (care type, child/adult, insurance, cost, time, weekend, walk-in, transport, area/ZIP, language, privacy, clinic names) → matcher (hard requirements filter on verified fields only; preferences rank; reasons and "not verified" notes per result; honest no-match; near misses; refuses unknown clinic names). Runs in the browser; sends nothing. Always-visible bilingual red-flag checklist.
- **Evaluation lab** (`evals/`): 300-scenario development set (180 hand-written, 120 templated, 13 categories) plus two 45-scenario blind sets; grader re-checks every result against ground truth and every reason against listing fields; Wilson 95% intervals; weighted score with critical failures kept separate; baseline = the site's original keyword search.
- **Dashboard** (`lab/`): headline tiles, tuned-versus-blind chart, before/after table, pass rate by category, searchable scenario table with CSV/JSON export.
- **Safety gate** (`tests/eval.test.mjs`): build fails on any missed emergency on the development set, any unsupported claim, any accepted made-up clinic, false alarms over 2% or constraint violations over 0.5%.

### Measured results (all from recorded runs in `evals/runs/`)

| Run | Emergency recall | False alarms | Notes |
| --- | --- | --- | --- |
| Old search box, development set | 0 of 65 | 0% | No emergency screen; reads no needs |
| Navigator 1.0.0, development set (first run, untuned) | 54 of 65 (83%) | 0% | 90% of scenarios fully passed |
| Navigator 1.1.0, development set | 65 of 65 | 0% | Fixes from the first run |
| Navigator 1.1.0, blind set 1 | 7 of 20 (35%) | 0% | New wording; run once before changes |
| Navigator 1.2.0, development set | 65 of 65 | 0% | Symptom-family rules; 299 of 300 passed |
| Navigator 1.2.0, blind set 2 | 11 of 25 (44%) | 10% | Run once; the honest estimate for 1.2.0 |

**Main finding:** phrase rules reach 100% on the scenarios they were tuned on, and fewer than half on new wording. So the site always shows the red-flag checklist and says the tool can miss emergencies. The planned AI check (Stage 1c) should be measured on the same blind sets, plus a new blind set written by someone other than the rules' author.

**Reproducibility note:** version 1.1.0 was evaluated from the working tree before it was committed (runs marked `dc27820+changes`). Versions 1.0.0 (`dc27820`) and 1.2.0 (`6d6d858`, `f993170`) are committed. The single remaining development-set failure (mix-009) is a labeling disagreement ("Trabajo hasta las 5" read as after 5 p.m.; the label says after 6), kept rather than relabeled after seeing the output.

**Pre-existing issue found:** with map tiles blocked (as in the test sandbox), Leaflet throws "Cannot read properties of null (reading 'project')" on load. It also happens on `main` before these changes. Not fixed here.

## Files created or changed in Stage 1a, part 1

- New: `assets/js/lib/hours.js`, `data/schema/resource.schema.json`, `data/resources.json`, `scripts/build-data.mjs`, `tests/schema.test.mjs`, `tests/hours.test.mjs`, `docs/PROGRESS.md`, `.gitignore`, `package-lock.json`
- Changed: `assets/js/data/resources.js` (structured fields and field reference), `package.json` (Ajv dev dependency, `build:data` and `check:data` scripts), `.github/workflows/test.yml`, `README.md`
- Not changed: every UI, CSS and map file. The site looks and behaves exactly as before.

## Tests

| Date | Result |
| --- | --- |
| 2026-12-17 | 144 of 144 pass on Node 22 (76 existing + 68 new). Deliberately breaking an `openHours` value or a field type makes the suite fail, as intended. |
| 2026-12-17 | After batch 1: 184 of 184 pass. Simulated browser shows 20 cards, a "crisis" search finds 8, a "23237" search finds Bermuda, no script errors. |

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

1. Owner: review and merge pull request #1, then #2; try the navigator on the live site after merging.
2. Owner: write about 60 held-out scenarios in `evals/scenarios/heldout/` (never used for tuning), and find a clinician and a Spanish speaker to review the emergency rules and wording.
3. Owner spot-checks batch 1 (at least one of the five listings against its sources).
4. Verify the Henrico-page findings above against each clinic's own site.
5. Next batches toward 40 to 60 listings: free clinics and charitable clinics outside the city, low-cost dental and vision, prescription help, more Spanish-language and evening options.
6. Bus-stop data for transit estimates, after reading GRTC's developer license.
7. Stage 1c when the owner is ready to spend about $5: AI check alongside the rules, measured on the same blind sets.

## Open questions for the owner

Budget (needed for Stage 1c), clinical reviewer, Spanish reviewer, analytics wording, and about 60 held-out test scenarios. Details in the Stage 0 doc.
