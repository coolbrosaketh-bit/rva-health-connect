# Roadmap

Ranked: the top item is next. The scheduled builder reads this file every run, picks the top item it can finish and test in one run, and updates the list.

## Next up
0. **Refresh the Medicaid table** from the July 1, 2026 DMAS income chart (the benefits check and coverage section use the January 2026 table). Tried 2026-12-21: the builder's page fetch for coverva.dmas.virginia.gov needs an approval nobody was there to give, so nothing changed. Do it in a run where the page can be read (see Needs Saketh).
1. **Spanish version of the site.** Richmond has a large Spanish-speaking population. The navigator already reads and answers in Spanish; the rest of the interface (filters, cards, drawer, guide) doesn't. Start with an interface string table plus a language switch, leaving listing text in English until a Spanish speaker can review it (see Needs Saketh).
2. **GRTC transit directions.** Add a "By bus" link next to Directions on every mappable location (the listings already carry a `transit` field for a few; a transit-mode directions link works for any address).
3. **Medicaid eligibility screener.** A three-question check (household size, income, age) using the 2026 limits already in the data, ending with how to apply. Never says "you qualify"; says "you may qualify". (Check overlap with the benefits check first; it may already cover this.)
4. **Data freshness page.** A page showing when each listing was last checked and which are older than 90 days (the monthly freshness Action already computes this).
5. **Accessibility audit (WCAG 2.1 AA).** Screen-reader and keyboard pass over the map, filters, navigator and the offline banner. `npm run check:layout` now covers widths, header names and tap sizes; add axe-core to it.
6. **Run the layout guard in CI.** Install Playwright's Chromium in `.github/workflows/test.yml` so `tests/layout.test.mjs` runs on every push instead of skipping (costs about a minute per run).
7. **Phone menu polish.** The open menu panel is the same night color as the hero, so its edge is hard to see, and the link text sits 8 px from the screen edge instead of on the page gutter.
8. **Trip plan with GRTC buses.** "Leave by 8:12 on Route 5" from GRTC's public GTFS schedule, processed at build time so it works offline. Needs the GTFS zip (Saketh can download it, or approve the fetch).
9. **Care-desert research.** Census ACS (uninsured, no-car households) vs clinic locations and bus travel time; write-up for Saketh to check before publishing.
10. **Offline, phase 2.** Show "Saved places" first when offline, and add an "Install app" hint for Android (the manifest and service worker now qualify the site).

## Needs Saketh
- **Let the builder read official pages.** Scheduled runs can't open web pages without an approval nobody is there to give, and can't open the live site at all (github.io is blocked by the network settings). That blocks the Medicaid table refresh and any listing re-check, and means each run checks the site locally instead of live. Allowing coverva.dmas.virginia.gov, dmas.virginia.gov and coolbrosaketh-bit.github.io for scheduled runs (Settings → Capabilities on claude.ai) would fix both.
- **Publish the safety study.** Add `ANTHROPIC_API_KEY` as an Actions secret and run "AI screen evaluation"; then the rules-vs-AI write-up can be drafted from /lab.
- **Check the offline copy on your phone.** Open the live site, wait for the footer line "Saved on this device…", switch on airplane mode and reload. The builder's sandbox couldn't open the live site this run.
- **Run the AI check.** Add `ANTHROPIC_API_KEY` as a GitHub Actions secret, then run "AI screen evaluation" from the Actions tab; results land in /lab. Decide from the blind-set numbers whether a model check belongs on the live site (it would mean sending messages off the device, so it needs a clear opt-in).
- **AI check for the navigator (background).** The homepage navigator runs in the browser on hand-written rules (blind test: caught 11 of 25 emergencies). The Supabase `navigator` function can add a model as a second check once an `ANTHROPIC_API_KEY` secret is set. Score it in /lab against the same blind scenarios before showing it to anyone.
- **Clinician and Spanish-speaker review** of the emergency rules and Spanish replies before calling the lab results final.
- **Keep Supabase in sync after listing edits.** Run `node scripts/sync-supabase.mjs` and paste the SQL into the Supabase SQL editor, or ask Claude to run it through the Supabase connector. (The scheduled builder can't reach Supabase.)

## Done
- 2026-12-21: Phone header overflow fixed (no sideways scroll from 320 to 1440 px), Leaflet "getCenter" error fixed at its cause, and a layout guard (`npm run check:layout`). See BUILD_LOG.md.
- 2026-12-18: Benefits check and hospital bill helper (`benefits/`), merged live at Saketh's request.
- 2026-12-18: Offline copy (service worker with a hash-checked, all-or-nothing saved copy; offline banner; footer note). See BUILD_LOG.md.
- 2026-12-18: "Open now" and hours logic (structured hours, live open/closed status on cards, the hero map and the palette).
- 2026-12-18: Supabase backend (directory database, read-only to the public) and the care navigator chat. See BUILD_LOG.md.
