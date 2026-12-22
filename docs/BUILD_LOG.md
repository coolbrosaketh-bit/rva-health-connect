# Build log

What shipped, newest first, with a plain-language explanation of how each piece works.

## 2026-12-22 (branch `redesign`, waiting for Saketh's approval): The community board redesign

**Not live.** Everything below is on the `redesign` branch. `main` and the live site are unchanged until Saketh approves. The nightly builder is paused until then, so it can't edit `main` underneath the branch.

**What changed:** the whole look and the homepage order, built for the person looking for care.
1. **A community board.** The page looks like the corkboard in a clinic or laundromat: dark green felt, a paper flyer with tear-off tabs for each kind of help, sticky notes, push-pins and tape. Familjen Grotesk (free, self-hosted) for headlines, Atkinson Hyperlegible Next stays for reading. Red is kept for 911 and 988.
2. **Finding care comes first.** The first screen is the headline, one search box and the six kinds of help, with "open right now" and "describe your situation" notes beside them. The story sections moved to a new [About page](../about/), with the week-by-hour chart.
3. **Spanish interface.** An Español button (or `?lang=es`) switches about 270 interface strings: labels, filters, cards, statuses, the map, toasts and messages. Listing text stays in English, and the page says so. A native speaker still needs to review it.
4. **Safer search box.** The hero search sends sentences and anything that reads like an emergency to the navigator. Before, "chest pain" matched clinics (the word "chest" matched "Chesterfield"); now it shows the 911 screen, and the directory shows a red 911/988 note above any results.
5. **Cards that scan.** Each listing card has three labelled lines (who can go, cost and insurance, where and when), a status sticker, and a Call / Directions / Details tab row with the phone number on the Call tab. Places that only keep office hours say "Office open · call first" instead of "Open now".
6. **Open now.** The gold note counts locations open at this moment by their listed hours, Richmond time; one tap filters the list.
7. **Phones.** The search box sits right under the headline. A round red help button appears once the urgent strip scrolls away and opens 911, 988, RBHA, Poison Help and 211; it steps aside when a 911 message is already on screen.

**How it works (interview version):**
- Still no framework and no build step. The board is one extra stylesheet (`identity.css`) over the old base. Tilted paper is a pseudo-element behind each sheet, so text and inputs never rotate and stay sharp on cheap screens.
- Spanish is a string table (`assets/js/lib/i18n.js`): static HTML carries `data-i18n` keys, JavaScript calls `t(key, englishFallback)`, and switching languages re-renders in place without reloading.
- The header measures itself: if the section links would collide with the logo or overflow (long Spanish labels, zoomed text), it folds them into Menu at any width.
- Motion follows one rule: one entrance per container, and nothing used many times a day staggers. The flyer settles once on load; the results list arrives in one 200 ms beat; tabs tear off when tapped but never delay the call or link. With reduced motion on, nothing moves.
- Before touching anything, `tests/safety-copy.test.mjs` locked the urgent strip, the red-flag box text and the 911/988/211 wording, so the redesign couldn't weaken them.

**Checked:** two design reviews by fresh agents (33 findings, then 13), with every material one fixed or noted below; an independent verifier passed all 15 acceptance checks (before the last two fix rounds; everything after this was rerun on the final commit). `npm test`: 289 of 289. `npm run check:layout`: 84 of 84 (home in English and Spanish, About, benefits, flyers, lab, 14 widths each). Browser flows at 390 and 1440 px: search, filters, the deep link `?cat=rx&ins=medicaid#urgent`, the drawer, saving, the navigator (dental answer, 911 screen for "chest pain", empty submit), Spanish and back, no sideways scroll, no script errors. No listing data changed (`resources.js` untouched), and the navigator's rules (`assets/js/lib/navigator/`) are untouched, so the eval numbers stand.

**Not done or known gaps:** the command palette (desktop only) and the guided "Help me choose" dialog are still English; the palette's "Help me choose" entry was removed because its button is gone (the tear-off tabs and the navigator replace it). The benefits, flyers and lab pages keep their old look and don't have the urgent strip yet. The About page isn't in the offline copy.

**Files:** `index.html`, `about/` (new), `assets/css/tokens.css`, `base.css`, `identity.css` (rewritten), `assets/js/lib/i18n.js` (new), `url.js`, `format.js`, `search.js`, `assets/js/main.js`, `ui/results.js`, `ui/render.js`, `ui/detail.js`, `ui/navigator.js` (screen only), `ui/hero-map.js`, `ui/palette.js`, `map/map.js`, fonts, `scripts/check-layout.mjs`, `tests/safety-copy.test.mjs` (new), `PRODUCT.md`, `DESIGN.md` (new), `README.md`, `sw.js`.

## 2026-12-21: The site fits every phone, the map error is gone, and a layout guard

**What shipped:** three things that make the site feel solid on cheap phones.
1. **Header fits the screen.** At 390 px (the most common iPhone width) the header's Search button ended at 426 px, so every page on a phone scrolled sideways. It also overflowed at 320 px and between 961 and 1180 px on desktops. Now Menu, Saved and Search are icon-only 44 px buttons below 640 px (Saved and Search also on narrow desktops), and under 375 px the logo text stacks "RVA Health / Connect". Phone menu rows now span the full width.
2. **The Leaflet "getCenter" error is fixed at its cause.** It was our bug, not Leaflet's: when map tiles failed, our code cleared the tile layer's listeners and then removed it. Leaflet unhooks a layer from the map in a one-time listener on that layer, so clearing listeners first deleted that hook, and the removed layer kept reacting to every zoom and crashed. Before: 12 of 12 desktop loads with tiles blocked threw the error. After: 0 of 12, and 0 of 24 across phone and desktop widths with tiles working, failing, or slow.
3. **A layout guard.** `npm run check:layout` opens the home page, benefits check, flyer maker and lab in a real browser at 14 widths (320 to 1440 px) and fails on sideways scrolling, header buttons that are off-screen, overlapping, unnamed or under 44 px on phones, a Menu that doesn't open, or any script error. All 56 checks pass. It found the map error on its own on its first run.

**How it works (interview version):**
- On small screens the button words are hidden visually, not deleted, so screen readers and voice control still hear "Menu", "Saved places, 3" and "Search". A test fails if anyone switches that to `display: none`, which would leave the buttons nameless.
- The map bug came down to the order of two lines. I found it by wrapping Leaflet's own functions in a test browser to log when a removed layer was still being called, then read how Leaflet attaches and detaches layer events. A "generation" number also stops a slow failure from an old tile layer replacing a newer one after someone taps "Try again".
- The guard is a Node script driving Chromium through Playwright, with its own tiny file server and every outside request blocked, so the result doesn't depend on the network. For each page and width it measures the page against the screen, finds the elements that stick out, and checks every header control's position, name and size.
- `tests/layout.test.mjs` runs the guard inside `npm test` when Playwright and Chromium are installed and skips otherwise, so GitHub Actions stays fast (adding it to CI is on the ROADMAP).

**Files:** `assets/css/base.css` (header fit), `assets/css/identity.css` (search button and ⌘K hint), `assets/js/map/map.js` (tile layer swap), `scripts/check-layout.mjs` (new), `tests/layout.test.mjs` (new, 4 tests), `package.json` (`check:layout`), `sw.js` (rebuilt file hashes), `README.md`. `npm test`: 284 of 284.

**Verified:** locally in Chromium at 390 and 1440 px: search ("dentist" shows 4 of 20), the navigator answers a dental request, "chest pain" shows the 911 screen, /lab loads, no script errors, no sideways scroll; header screenshots at 320, 390, 1024 and 1440 px and with 3 saved places. On GitHub: the test workflow and the Pages build and deploy all passed for commit `f25070d`.

**Not verified on the live site:** this run's sandbox can't open github.io (blocked by the network settings), the same as the last two runs. The deploy is the same files that passed locally.

**Not done:** the Medicaid table refresh (top of the ROADMAP). Reading the Cover Virginia page needed an approval nobody was there to give, so no listing data changed. See Needs Saketh.

**Saketh should check:** open the live site on your phone and drag sideways: the page shouldn't move. Tap the three-line Menu button: the section links should open as full-width rows.

## 2026-12-18 (late night, with Saketh): After-hours chart, read aloud, flyers; benefits check on a branch

**Live on main:**
- **The week, hour by hour** (`assets/js/lib/week.js`, `assets/js/ui/week-chart.js`): a heat grid of how many checked locations are open each hour, from listed hours. Finding: of 14 locations that list hours, 4 stay open past 5 p.m. on a weekday and none lists weekend hours. Keyboard grid, tap a cell to list places.
- **Read aloud** (`assets/js/lib/speech.js`, `assets/js/ui/speak.js`): listings and navigator answers, phone numbers digit by digit, Spanish answers in Spanish. On-device voices only, so nothing is sent; hidden when no local voice exists.
- **Printable flyers** (`flyers/`, `scripts/build-flyers.mjs`): letter-size flyers per kind of help with tear-off phone tabs and pre-built QR codes; tests decode every QR with jsQR.

**Benefits check (merged live the same night at Saketh's request; was on branch `benefits-and-bills`):** `benefits/` screener for Medicaid/FAMIS, SNAP, WIC and a VCU Health / Bon Secours hospital bill helper with deadline countdown and request letter. Sources read 2026-12-18: VDSS SNAP (Oct 2026–Sep 2027), VDH WIC and USDA 2026–27 guidelines, VCU Financial Assistance Policy (eff. 9/17/2026), Bon Secours HFA Policy 502 v7.0 (eff. 3/1/2026). Open questions noted in the data file: VCU's table lists 55% above 300% FPL but its text caps charity care at 300% (the page says "call and ask"); the site's Medicaid table is dated Jan 13, 2026 and may need the July 2026 DMAS chart.

## 2026-12-18 (night): Offline copy — the directory opens with no signal

**What shipped:** after one visit, a checked copy of the site is saved on the phone. With no signal, the page still opens, with search, filters, details, the navigator and its emergency screen all working, and every phone number can still be tapped to call, because calls don't need data. A banner says you're offline, shows the directory's date, and says the street map and directions need a connection. The footer says when the copy has been saved.

**How it works (interview version):**
- A service worker (`sw.js`) sits between the page and the network. Online, it passes every request straight through, so people always get the latest listings; it only answers from the saved copy when the network fails.
- A build script (`scripts/build-sw.mjs`) lists the 42 files the page needs with a SHA-256 hash of each and writes that list into `sw.js`. The version number is a hash of all of them, so any edit makes phones fetch a new copy.
- When installing, the worker downloads each file, hashes it in the browser, and saves the copy only if every file matches. If any file doesn't match (for example, the CDN is halfway through a deploy), nothing is saved and the old copy stays, so nobody offline gets a mix of old and new code.
- Tests run the real `sw.js` in a simulated worker: full install, a tampered file being refused, online pass-through, the offline fallback for the home page with filters in the URL, and requests it must leave alone (lab, Leaflet, map tiles, other sites).
- Privacy is unchanged: only site files are stored. Nothing typed, searched, saved or located goes into the copy.

**Files:** `sw.js` (new), `scripts/build-sw.mjs` (new), `assets/js/ui/offline.js` (new), `assets/js/main.js`, `index.html` (banner and footer slots), `assets/css/identity.css`, `package.json` (`build:sw`, `check:sw`), `README.md` (Offline copy section and kill switch), `tests/offline.test.mjs` (18 tests). `npm test`: 244 of 244.

**Verified:** in Chromium at 1440 px and 390 px, served locally: the copy saves (42 files), then offline with the page reloaded at `?cat=dental`, the banner shows, 4 dental cards show, the "dentist" search works, the navigator answers a dental request and shows the 911 screen for "chest pain", there are no new console errors, and the banner hides with a "back online" toast when signal returns. CI and the Pages deploy both passed for commit `0b10f8f`.

**Not verified on the live site:** this run's sandbox can't reach github.io (blocked by the network proxy, and the web fetcher needed an approval nobody was there to give). Git stores the files with LF endings and no conversion, and `.nojekyll` means Pages serves them byte for byte, so the hashes should match.

**Saketh should check:** open the live site on your phone, scroll to the footer and wait for "Saved on this device…", then turn on airplane mode and reload. If the footer line never appears, the copy didn't save. The site still works normally either way, but tell the next run. The README has a kill switch if the worker ever needs removing.

**Found, not fixed (both already on main before this run):** (1) at 390 px the header's Search button runs past the right edge (it ends at 426 px), so the page scrolls sideways on phones. (2) Leaflet sometimes throws "Cannot read properties of null (reading 'getCenter')" at the end of a zoom animation. It happens on unchanged main too, whether or not map tiles load. Both are now on the ROADMAP.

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
