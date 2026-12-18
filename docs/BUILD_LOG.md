# Build log

What shipped, newest first, with a plain-language explanation of how each piece works.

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
