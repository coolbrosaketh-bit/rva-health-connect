# Roadmap

Ranked: the top item is next. The scheduled builder reads this file every run, picks the top item it can finish and test in one run, and updates the list.

## Next up
1. **Spanish version of the site and the navigator.** Richmond has a large Spanish-speaking population, and several listings (CrossOver, Care-A-Van) already serve Spanish speakers. Start with the interface text, then listing summaries.
2. **"Open now" and hours logic.** Parse each location's hours into structured data and show "Open now / Opens at 8 a.m." on cards, with tests for edge cases (noon, Friday half-days).
3. **Offline support (PWA).** Cache the directory so it works with no signal; the site already has a web manifest.
4. **GRTC transit directions.** Add a "By bus" link next to Directions on every mappable location.
5. **Medicaid eligibility screener.** A three-question check (household size, income, age) using the 2026 limits already in the data, ending with how to apply. Never says "you qualify"; says "you may qualify".
6. **Data freshness dashboard.** A page showing when each listing was last checked and which are older than 90 days.
7. **Accessibility audit (WCAG 2.1 AA).** Screen-reader and keyboard pass over the map, filters and navigator.

## Needs Saketh
- **Run the AI check.** Add `ANTHROPIC_API_KEY` as a GitHub Actions secret, then run "AI screen evaluation" from the Actions tab; results land in /lab. Decide from the blind-set numbers whether a model check belongs on the live site (it would mean sending messages off the device, so it needs a clear opt-in).
- **AI check for the navigator (background).** The homepage navigator runs in the browser on hand-written rules (blind test: caught 11 of 25 emergencies). The Supabase `navigator` function can add a model as a second check once an `ANTHROPIC_API_KEY` secret is set. Score it in /lab against the same blind scenarios before showing it to anyone.
- **Clinician and Spanish-speaker review** of the emergency rules and Spanish replies before calling the lab results final.
- **Keep Supabase in sync after listing edits.** Run `node scripts/sync-supabase.mjs` and paste the SQL into the Supabase SQL editor, or ask Claude to run it through the Supabase connector. (The scheduled builder can't reach Supabase.)

## Done
- 2026-12-18: Supabase backend (directory database, read-only to the public) and the care navigator chat. See BUILD_LOG.md.
