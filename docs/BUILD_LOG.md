# Build log

What shipped, newest first, with a plain-language explanation of how each piece works.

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
