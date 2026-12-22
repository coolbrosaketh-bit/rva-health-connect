# RVA Health Connect

A directory of free and low-cost health care in Richmond, Virginia — clinics, dental care, mental health support, prescription help, food and Medicaid — built for people with little or no insurance, on whatever phone they have.

**Live site:** https://coolbrosaketh-bit.github.io/rva-health-connect/

## What it does

- **Find care fast.** Search in plain language (“dentist”, “fiebre”, “meds”, a clinic name, or a ZIP code), or tear off a kind of help from the flyer at the top of the page. A whole sentence, or anything that reads like an emergency, goes to the navigator instead, so “chest pain” gets the 911 screen rather than a list of clinics.
- **Open right now.** The gold note at the top counts the locations open at this moment by their listed hours (Richmond time), and one tap filters the list to them.
- **Filter by what matters.** Cost (free, sliding scale), insurance (none, Medicaid/FAMIS, private) and category filters work together. Every filter and search is reflected in the URL, so any view can be bookmarked or shared.
- **Interactive map.** Real Richmond streets (Leaflet + OpenStreetMap data), custom category pins, clustering, popups with Call / Directions / Details, and two-way sync with the list. Online, phone-only, referral-only and unconfirmed listings are deliberately kept *off* the map so nobody is sent to a door that won’t open for them.
- **Near me, privately.** “Show places near me” sorts by distance using the browser’s location. The location is never stored, sent to us, or put in the URL.
- **Spanish interface.** An Español button (or `?lang=es`) switches every label, button, filter, status and message to Spanish; listing text (clinic descriptions, hours as written) stays in English until a Spanish speaker reviews it, and a note on the page says so. The choice is remembered on the device.
- **Details that answer the next question.** Services, who can go, how to get started, what to bring, hours, every location, every phone number, and where the information came from.
- **Save, share, print.** Saved places stay on the device (localStorage). Share uses the native share sheet or copies a link. Print produces a clean contact sheet.
- **Honest about uncertainty.** Each listing shows the date it was last checked and links to its sources. Unconfirmed listings are labeled and kept off the map. The [About page](about/) explains how listings are checked and holds the week-by-hour chart.
- **The week, hour by hour** (on the About page). A heat grid counts how many checked locations are open at each hour of the week, from their listed hours (crisis lines don't count as an open door). Select an hour to see which places are open then.
- **Read aloud.** Listing details and navigator answers can be read out, with phone numbers spoken digit by digit and hours in full words. It uses only voices that run on the device, so nothing is sent anywhere; with no on-device voice, the button doesn't appear.
- **Printable flyers.** [`flyers/`](flyers/) makes a one-page flyer for each kind of help (doctor visits, dental, mental health and more) for libraries, laundromats and shelters: big phone numbers, who can go, addresses and hours copied word for word from confirmed listings, an emergency box, optional tear-off phone tabs, and a QR code that opens the live list. The QR codes are pre-built SVGs (`npm run build:flyers`), and the tests decode each one to confirm it opens the right page.
- **Works with no signal.** After one visit, a checked copy of the directory is saved on the device, so it still opens offline and every phone number can still be called (calls don't need data). See [Offline copy](#offline-copy).

## Navigator (beta): describe your situation

Visitors can type what they need in plain English or Spanish ("No insurance, my son has a fever, we live in Southside and take the bus") and get verified places that fit, each with the reasons it fits and anything that isn't verified.

- **Runs entirely in the browser.** Nothing the visitor types is sent or saved. No AI model is involved.
- **Emergency screen first.** Every message is checked for emergency warning signs in English and Spanish before any matching. A match replaces clinic suggestions with 911 (or 988) guidance. Because rules miss emergencies worded in new ways, a red-flag checklist is always visible too.
- **Hard requirements filter, preferences rank.** A child is only matched to places verified to see children, an insurance type only to places verified to accept it, and "after 6" only to places with verified later hours. For these requirements, unknown never counts as yes.
- **Facts come from listings, not generated text.** Phone numbers, addresses and hours on result cards come straight from the data, and every "why it matches" line is computed from a listing field.
- **Honest answers.** If nothing verified fits, it says so and points to 211. If someone asks about a clinic that has no verified listing, it says so instead of inventing details.

Code: `assets/js/lib/navigator/` (emergency screen, request reader, matcher, wording) and `assets/js/ui/navigator.js`.

## Evaluation lab

`npm run eval` runs the navigator and the site's original keyword search on 390 synthetic scenarios and saves the results to `evals/runs/`. The [lab page](lab/) shows them: emergency recall and false alarms with 95% confidence intervals, results that break a stated need, unsupported claims, handling of made-up clinic names, Spanish replies, and a searchable table of every scenario.

- **Development set (300):** 180 hand-written plus 120 templated scenarios across 13 categories. The rules were tuned on it.
- **Blind sets (45 each):** written after a version was finished and run once before any changes. On blind set 2, version 1.2.0 caught 11 of 25 emergencies. This measured gap is why the site never relies on detection alone.
- `tests/eval.test.mjs` fails the build if the navigator misses an emergency on the development set, makes an unsupported claim, accepts a made-up clinic, or breaks stated needs more than 0.5% of the time.

## How listings are verified

All listings live in [`assets/js/data/resources.js`](assets/js/data/resources.js). Every record carries a `verification` block:

```js
verification: {
  status: 'confirmed',          // or 'unconfirmed' (requires a `note`)
  checked: '2026-11-19',        // the date someone last checked it
  sources: [{ label, url }],    // the pages it was checked against
}
```

Rules:

1. Check facts against the organization’s own website, a government directory (VDH, county health pages, Cover Virginia), or 211 Virginia. Don’t add anything you can’t source.
2. Never claim live availability. Phrase appointment policies as what the organization says (“Daily Planet says registered patients can get same-day or next-day appointments”).
3. Coordinates come from the [US Census geocoder](https://geocoding.geo.census.gov/geocoder/), using the listed street address.
4. If you can’t confirm a listing is still operating, set `status: 'unconfirmed'` with a `note`. It stays in the list with a warning and is kept off the map.

`npm test` validates every record: required fields, known categories, phone and URL formats, dates, sources, and that every coordinate falls inside Greater Richmond. Every record is also checked against a JSON Schema ([`data/schema/resource.schema.json`](data/schema/resource.schema.json)), which rejects misspelled fields and wrong value types.

### Structured fields

Listings also carry structured fields that software can filter on: who each service sees (`serves`), walk-ins (`walkIn`), whether an appointment is needed, languages, ride help, 24/7 lines, opening hours as data (`openHours`) and nearby bus routes (`transit`). They follow one rule: `true` = verified yes, `false` = verified no, `null` or missing = not verified. They are only filled in from what the listing's own sources say, and `verification.structured` records how and when. `npm test` fails if `openHours` disagrees with the written `hours`.

### Generated JSON

[`data/resources.json`](data/resources.json) is generated from `resources.js` for tools that aren't the browser. After editing a listing, run `npm run build:data`; `npm test` fails if the JSON is out of date.

### Corrections made in this version (checked November 19, 2026)

| Listing | Before | Now |
| --- | --- | --- |
| Medicaid income limit | ~$20,783/yr (2024 figure) | $22,025/yr for one person, $45,540 for four (2026 guidelines) |
| Medicaid phone | 1-800-552-3431 | Cover Virginia 1-855-242-8282; apply at commonhelp.virginia.gov |
| RBHA crisis line | (804) 819-4000 | (804) 819-4100 (24/7); 819-4000 is the main line |
| Daily Planet address | 713 W Broad St | 517 W Grace St, plus the Southside Health Center at 180 E Belt Blvd |
| Bon Secours Care-A-Van | “Open to all Richmond-area residents” | Not accepting new adult patients; children only. Doesn’t accept Medicaid, Medicare or private insurance |
| FeedMore | Pinned at 8020 Villa Park Dr | Main campus is 1415 Rhoadmiller St and isn’t a pantry, so it’s not pinned; links to the agency locator |
| Health Brigade eligibility | “No proof of income required” | Income between 139% and 200% FPL, with income documentation; testing and PrEP have no requirements |
| VCU School of Dentistry | “40–70% less”, “some procedures under $50” | Removed (unsourced); describes the screening visit and walk-in urgent evaluation |
| St. Joseph’s Outreach Clinic | Listed as active | Marked unconfirmed (no current listing on Bon Secours’ site) and kept off the map |
| Added | — | CrossOver Healthcare Ministry, Vernon J. Harris Medical & Dental Center (CAHN), 988 Suicide & Crisis Lifeline |

## Optional server-side navigator (not on the page yet)

`supabase/functions/navigator` is a Supabase Edge Function with a read-only Postgres copy of the directory. It isn't wired to the page: the homepage navigator runs entirely in the browser. The function is kept as the planned "AI check": with an `ANTHROPIC_API_KEY` secret it lets a model pick listing ids (contact details always come from the database), so it can be scored in the lab against the in-browser rules before anything changes for users. After editing listings, `node scripts/sync-supabase.mjs` prints the SQL that refreshes the database copy.

### Correction made December 18, 2026

| What | Before | Now |
| --- | --- | --- |
| 211 Virginia hours | “Free at any hour”, “24/7” | Live help (phone, text, chat, email) Mon–Fri 9 a.m.–5 p.m. ET since September 27, 2026; the online resource search works 24/7. Source: [211 Virginia announcements](https://211virginia.org/community-resources/announcements/) |

## Offline copy

People on prepaid plans run out of data, and clinic waiting rooms and buses often have no signal. A service worker ([`sw.js`](sw.js)) keeps one complete copy of the site on the device after the first visit.

- **Online, nothing changes.** Every request still goes to the network, so visitors always get the latest listings. The saved copy is used only when the network fails.
- **All or nothing, and checked.** `scripts/build-sw.mjs` lists every file the page loads with its SHA-256 hash and writes that list into `sw.js`. The worker downloads each file, checks its hash, and saves the copy only if every file matches; otherwise it keeps the previous copy and tries again on the next visit. So an offline visitor never gets a mix of old and new files.
- **Offline, it says so.** A banner explains that this is the saved copy (with the directory's date), that calls still work, and that the street map and directions need a connection. The footer says when the copy has been saved.
- **Kept out:** the lab, Leaflet and its map tiles, and the social preview image. Nothing typed, searched, saved or located is stored or sent by the worker.
- After changing any file the page loads, run `npm run build:sw`; `npm test` fails if `sw.js` is out of date.

**Kill switch.** If the worker ever needs to come off visitors' devices, keep the GENERATED block in `sw.js` and replace everything below it with:

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('rhc-offline-')) await caches.delete(name);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
```

## Project structure

```
index.html                 Semantic page shell (landmarks, static sections, dialogs)
sw.js                      Service worker: the checked offline copy (file list generated)
assets/
  css/
    tokens.css             Design tokens: color, type scale, spacing, radii, the board palette, motion
    base.css               Reset, typography, page chrome, sections (the original base layer)
    identity.css           The community-board layer: felt, paper, notes, tear-off tabs, cards, motion
    components.css         Toolbar, chips, cards, detail drawer, guided chooser, toast
    map.css                Map frame, loading/error states, pins, clusters, popups
    print.css              Print-only styles
  js/
    main.js                Entry point: state → views wiring, events, observers
    data/
      resources.js         ← all listings (edit here)
      taxonomy.js          Categories, cost types, access types, filter options
    lib/                   Pure logic, no DOM — unit tested in Node
      search.js            Tokenizing, synonyms, scoring, filtering, sorting
      geo.js               Distances, which listings are mappable
      hours.js             Parses written hours into data; open-at checks
      format.js            Escaping, phone/tel links, dates, directions URLs
      url.js               Filters, language and "open now" ↔ query string
      i18n.js              Spanish interface strings, t(), the language switch
      store.js             Minimal observable store
      storage.js           Safe localStorage for saved places
    ui/                    Rendering: cards, detail drawer, guided flow, icons, offline banner
    map/map.js             Leaflet integration (lazy-loaded)
  fonts/                   Atkinson Hyperlegible Next and Familjen Grotesk (self-hosted, OFL)
  img/                     Favicon, touch icons, social preview
vendor/                    Leaflet 1.9.4 and Leaflet.markercluster 1.5.3 (pinned, with licenses)
data/
  resources.json           Generated copy of the listings (don't edit by hand)
  schema/                  JSON Schema every listing must pass
scripts/build-data.mjs     Writes data/resources.json from resources.js
scripts/build-sw.mjs       Writes the offline file list and hashes into sw.js
scripts/build-flyers.mjs   Writes the flyer QR codes (flyers/qr/*.svg)
scripts/check-layout.mjs   Opens every page at phone-to-desktop widths and reports sideways scrolling, header problems and script errors
flyers/                    Printable flyer maker
tests/                     Node test runner: data, schema, hours, search, navigator, eval gate
evals/                     Evaluation lab: scenarios, grader, runner, recorded runs
lab/                       Evaluation dashboard (reads evals/runs/)
about/                     About page: how listings are checked, the week by hour, what gets in the way
DESIGN.md                  The design system: tokens, components, motion and the rules behind them
PRODUCT.md                 Who the site is for and what it must never do
docs/PROGRESS.md           Build log for the AI navigator project
```

### Design decisions

- **No framework, no build step.** The app is a few dozen resources and a handful of views; native ES modules, `<dialog>` and CSS grid cover it with zero runtime dependencies beyond the map. It deploys to GitHub Pages as-is. The only package (Ajv, for schema checks) is a development dependency used by the tests, never shipped to visitors.
- **Data is separate from presentation.** The UI is generated from `resources.js`, so updating a phone number never means touching HTML.
- **State → render.** A tiny store holds the search/filter state; the list, chips, map and URL all render from it. Cards are only re-rendered when the visible set changes, so keyboard focus is never lost.
- **The map is progressive.** Leaflet loads only when the map is about to be seen. If the script or tiles fail (offline, blocked network), the map shows a clear error with *Try again* and *Use the list*, and the tile layer falls back from CARTO to openstreetmap.org first. The list never depends on the map.
- **Legibility first.** Atkinson Hyperlegible Next was designed by the Braille Institute for low-vision readers. Body text is 17px. Category colors always come with an icon and a text label.
- **A community board, not an app.** The page looks like the corkboard in a clinic or laundromat: felt ground, paper flyers and sticky notes, push-pins, tape and tear-off tabs. Only the paper layer behind each sheet is tilted, so text and inputs stay square and sharp. Red is kept for 911 and 988. Motion is short and never holds back a phone number; with reduced motion turned on, nothing moves. Details are in [DESIGN.md](DESIGN.md).
- **Privacy.** No analytics, no cookies, no third-party fonts. Location is used in memory only. The navigator runs in the browser and sends nothing. The offline copy holds site files only.

### Accessibility

Built to WCAG 2.2 AA: semantic landmarks and heading order, a skip link, visible focus styles, 44px touch targets, labeled controls, live-region result counts, native modal dialogs with focus return, keyboard-reachable map pins, `prefers-reduced-motion` support, and a full list alternative to the map. Automated checks (axe-core) run clean on the main page, mobile layout, detail drawer and guided flow. `npm run check:layout` (also run by `npm test` wherever Playwright and Chromium are installed) opens the home page (in English and Spanish), About page, benefits check, flyer maker and lab at 14 widths from 320 to 1440 px and fails on sideways scrolling, header buttons that are off-screen, overlapping, unnamed or smaller than 44 px on phones, section links that collide with the logo, a Menu that doesn't open, or any script error. When the section links don't fit (long Spanish labels, zoomed text), the header folds them into Menu at any width. `tests/safety-copy.test.mjs` locks the urgent strip, the red-flag box and the 911/988/211 wording so a redesign can't weaken them.

## Run it locally

ES modules need to be served over HTTP (opening `index.html` from disk won’t work):

```bash
npm install        # once: installs the schema validator used by the tests
npm start          # python3 -m http.server 8000 → http://localhost:8000
npm test           # validates data, schema, hours and search logic (Node 20+)
npm run build:data # regenerate data/resources.json after editing listings
npm run build:sw   # refresh the offline file list after changing any page file
npm run eval       # run the evaluation lab and update lab/ results
npm run check:layout # every page at 14 widths, 320–1440 px, in Chromium (needs Playwright)
```

## Deploy (GitHub Pages)

The site is static and uses only relative paths, so it works under `/rva-health-connect/`.

1. Merge to `main`.
2. In **Settings → Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)` (this is likely already set).
3. The `.nojekyll` file tells Pages to serve every file as-is.

A GitHub Actions workflow (`.github/workflows/test.yml`) runs `npm ci` and `npm test` on every push and pull request.

## Credits and licenses

- Map: [Leaflet](https://leafletjs.com) (BSD-2), [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) (MIT). Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors; tiles © [CARTO](https://carto.com/attributions).
- Typefaces: [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/) by the Braille Institute, and Familjen Grotesk by Familjen STHLM (both SIL Open Font License; license texts in `assets/fonts/`).
- Icons: [Lucide](https://lucide.dev) (ISC), plus a custom tooth icon.

RVA Health Connect is an independent community project. It isn’t affiliated with any clinic, hospital or government agency, and it doesn’t give medical advice. Always call ahead to confirm hours and eligibility.
