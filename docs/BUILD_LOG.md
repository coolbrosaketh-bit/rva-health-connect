# Build log

What shipped, newest first, with a plain-language explanation of how each piece works.

## 2026-12-18 (late): Directory clarity, night map, 211, and a correction

**Correction:** the site said 211 Virginia answers "at any hour". Since September 27, 2026, 211 Virginia's live help (phone, text, chat, email) runs Monday–Friday 9 a.m.–5 p.m. ET; its online search works 24/7. Every mention was corrected (urgent bar, urgent section, story section, navigator replies in English and Spanish, Help me choose tips, empty state, no-JavaScript message) and recorded in the README's corrections table. Source: 211virginia.org announcements.

**What shipped:** cards show "Who can go" and "First step" word for word from the listing, so eligibility isn't hidden behind Details. The directory map is a night panel (OpenStreetMap tiles recolored with CSS) whose popups show live status, cost and who can go. A mint 211 band sits right after the directory as the next step for anyone who didn't find what they need. The detail drawer has an editorial title and live status. Filter changes ease new results in, in order (skipped with reduced motion). Numbers people dial stay in Atkinson Hyperlegible, because the display serif's "1" can be misread as "l".

## 2026-12-18 (evening): Creative-direction round

**What shipped:** the hero is now one composition instead of text-beside-picture: the city's checked locations spread full-bleed behind the headline on a one-mile grid, and dashed lines join locations run by the same organization (CAHN's four centers, the health department's four clinics, Daily Planet's and CrossOver's two each) — a real network, from the data. Cards show live open/closed status and only the practical details a listing confirms (walk-ins, appointment needed, rides for patients, interpreters, Spanish). A new section, "Five things that keep people from care", pairs each barrier (cost, insurance, getting there, language, knowing where to start) with what the site does about it and links to a working filtered view. Night sections carry a faint film grain; the logo draws itself once on load; /lab uses the same identity.

**Kept on purpose:** the forest-night palette (the brand mark and six category colors are built on it; charcoal plus electric lime is one of the most common generated looks), and the plain-language headline, so a stressed visitor knows what the site is in one glance.

**Review fixes after screenshots at 1440, 820 and 390 px:** logo stroke length; map labels regrouped clear of pins; scale bar moved; map no longer spills into the facts strip; navigator form text was white on white; urgent bar wrapped on tablets; live status moved beside category tags; Spanish link tagged lang="es"; lab numbers in the display face; header overflow re-checked. Deep link `?cat=rx&ins=medicaid#urgent` re-tested.

## 2026-12-18 (afternoon): AI check pipeline, freshness checker, live layer

**AI emergency check (measured, not live).** Blind set 3 (32 emergencies, 22 calm requests that mention alarming words) was written without looking at the rules and committed on its own before any AI code existed. The live rules caught 26 of 32 emergencies (81%, 95% CI 65–91%) with 3 false alarms in 22; the misses were a pill overdose, a seizure, three heavy-bleeding cases and a broken leg. `evals/ai-run.mjs` scores rules alone, a model alone and rules + model on the same scenarios; the model's unreadable replies count as alarms (fail safe). It runs on GitHub Actions with the API key as a repository secret, and results appear in `/lab`. Nothing typed on the site is sent anywhere.

**Freshness checker.** On the 1st of each month a GitHub Action re-reads every page each listing was verified against. It fingerprints only the phone numbers on each page (whole pages change for harmless reasons), and opens an issue listing broken pages, listings whose numbers no longer appear on their sources, numbers that changed since last month, and listings not re-checked in 90 days. It never edits a listing.

**Live layer.** The hero map now shows which places are open right now, in Richmond time whatever the visitor's time zone, using the listings' structured hours; it updates every minute. A 24/7 crisis phone line doesn't make an office count as open. ⌘K / Ctrl+K (or the header's Search button) opens a command palette with instant results and live open/closed badges. The navigator sits on the dark "console" treatment.

**Files:** `evals/scenarios/challenge3.js`, `evals/ai/screen.mjs`, `evals/ai-run.mjs`, `.github/workflows/ai-eval.yml`, `lab/ai.js`, `scripts/check-sources.mjs`, `.github/workflows/freshness.yml`, `assets/js/ui/hero-map.js`, `assets/js/ui/palette.js`, `assets/css/identity.css`; tests in `tests/ai-screen.test.mjs`, `tests/check-sources.test.mjs`, `tests/hero-map.test.mjs`.

**Check:** add `ANTHROPIC_API_KEY` under GitHub → Settings → Secrets and variables → Actions, then run "AI screen evaluation" from the Actions tab. Run "Listing freshness check" once by hand to create the first fingerprints.

## 2026-12-18: Visual redesign

**What shipped:** a new visual identity. Deep forest-night sections (arrival, verification, urgent help, footer) alternate with sage paper sections where people search and compare. Headlines use Instrument Serif; everything people read closely stays in Atkinson Hyperlegible Next, a typeface the Braille Institute designed for low-vision readers. Both fonts are self-hosted, so there's still no third-party tracking.

**How it works:**
- The hero map (`assets/js/ui/hero-map.js`) draws every confirmed, walk-in location as a pin, projected from its real latitude and longitude with equal scale on both axes. The 1-mile scale bar and grid are computed from the same projection. Neighborhood labels come from each location's `area` field. Nothing is invented, and unconfirmed listings stay off it (tested in `tests/hero-map.test.mjs`).
- Each pin is a real button: it shows the name on hover or focus, and opens the listing's details when selected.
- The facts under the hero are counted from the data at page load, not typed in.
- One orchestrated motion: pins arrive west to east on load. It's skipped for people who set "reduce motion".
- Bug fixed: the interactive map had no streets. CARTO's free tiles started returning an "API KEY REQUIRED" image instead of an error, so the fallback never ran. It now uses OpenStreetMap's tiles, recolored with a CSS filter to match the site.

**Files:** `assets/css/identity.css` (new design layer, loaded last), `index.html`, `assets/js/ui/hero-map.js`, `assets/js/main.js`, `assets/js/map/map.js`, `assets/fonts/instrument-serif-latin.woff2`.

## 2026-12-18: Supabase backend and the care navigator

**What shipped:** a "Describe what you need" button under the main search. It opens a chat where people type their situation in their own words ("my tooth hurts and I don't have insurance") and get 1–3 matching listings with a call button and a link to full details.

**How it works:**
- The directory now also lives in a Supabase (Postgres) database. `resources.js` is still the single source of truth; `scripts/sync-supabase.mjs` copies it into the database. Row-level security makes the database read-only to the public.
- The chat calls a Supabase Edge Function (`supabase/functions/navigator`). It first runs safety checks with plain pattern matching, no AI: emergencies get "Call 911" and suicidal messages get 988 plus RBHA's 24/7 crisis line, in about 40 ms.
- Otherwise it matches the message against the listings. With an Anthropic API key configured, Claude reads the message and picks listing ids. Without one, a rule-based matcher scores listings by category, insurance, children, homelessness and verification status.
- The AI only ever returns listing ids and a short reply. Every phone number and address on the result cards comes from the database, so the AI can't invent contact details. Ids that don't exist are thrown away.
- Nothing typed is stored. The API key lives only in the function's server-side secrets.

**Files:** `supabase/functions/navigator/` (core.js logic, index.ts server), `supabase/migrations/`, `scripts/sync-supabase.mjs`, `assets/js/ui/navigator.js`, `assets/js/config.js`, `tests/navigator.test.mjs` (16 tests), styles in `assets/css/components.css`.

**Check:** AI mode is off until an `ANTHROPIC_API_KEY` secret is added in Supabase (see ROADMAP → Needs Saketh).
