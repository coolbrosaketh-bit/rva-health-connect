# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (confirmed 2026-12-22): a person in Richmond, Virginia, looking for care for themselves or their family who has little or no insurance. Often stressed, sick, in pain or worried about a child; often on an older or cracked phone, a prepaid data plan, a bus or in a waiting room with weak signal. Their job: find a place they can actually go (cost, insurance, eligibility, hours, location) and call it, or know right away when to call 911, 988 or 211 instead. Some read Spanish first.

Secondary: helpers looking things up for someone else (case workers, librarians, volunteers), and reviewers of the owner's portfolio. The homepage is not designed for them first; story and method content lives behind the directory or on its own page.

## Product Purpose

A checked directory of free and low-cost health care in Richmond (medical, dental, mental health, prescriptions, food, Medicaid/FAMIS coverage) that tells people which door is open to them and how to get through it. Success: someone in pain or worry finds a fitting place and its correct phone number in under a minute, on any phone, without being misled.

## Positioning

Every listing is checked against the organization's own or a government page, shows the date it was checked and its sources, and is marked unconfirmed (and kept off the map) when it can't be confirmed. Structured fields follow one rule: true = verified yes, false = verified no, missing = not verified. The navigator reads a situation typed in English or Spanish, screens for emergency warning signs first, and runs entirely on the device: nothing typed, searched or located leaves the browser.

## Operating Context

Used on phones first, often one-handed, with interruptions. Phone numbers are tapped to call. Visitors arrive from search, printed flyers with QR codes and tear-off tabs (`flyers/`), and shared links that carry filters in the URL (for example `?cat=rx&ins=medicaid#urgent`). Works offline after one visit via a service worker. Richmonders orient by neighborhood (Northside, Southside, East End, West End), the James River and GRTC bus routes.

## Capabilities and Constraints

- Static site on GitHub Pages, no build step: `index.html`, ES modules in `assets/js`, CSS in `assets/css`. Additional budget is $0: free and open-source tools only, no paid services, no new hosting.
- Search, category/cost/insurance filters, sort, list and Leaflet map views, "near me" (location kept in memory only), saved places (localStorage), share, print, detail drawer, guided chooser, ⌘K palette, live open-now status from structured hours, week-by-hour chart, read-aloud with on-device voices, offline copy, benefits check (`benefits/`), evaluation lab (`lab/`), printable flyers (`flyers/`).
- Navigator (beta): in-browser rules, English and Spanish, emergency screen before matching, an always-visible bilingual red-flag box. Its blind-set emergency recall is measured and incomplete; the site must never claim it catches every emergency.
- Spanish interface (confirmed 2026-12-22, in scope for the redesign): interface text gets a Spanish version with a language switch; listing details stay in English until a Spanish speaker reviews them.
- Listing data is never invented or changed without a fetched official source. No medical advice.
- 284 automated tests (data, schema, hours, search, navigator, evaluation gate, offline copy, layout at 14 widths) must keep passing.

## Brand Commitments

- Name: RVA Health Connect. Logo mark: the plus-and-ring mark in `index.html` / `assets/img/favicon.svg`.
- Voice: plain, direct, honest about uncertainty ("call first", "not verified", "a wrong phone number is a closed door"). No hype.
- Identity family the owner wants to build on: deep forest green, warm off-white surfaces, rich teal, mint used sparingly; Atkinson Hyperlegible Next for reading text (chosen for low-vision legibility).
- Safety copy keeps its meaning and visibility: 911 / 988 / 211 always reachable, 211's hours stated accurately (people answer Mon–Fri 9 a.m.–5 p.m.).

## Evidence on Hand

Real content only: 20 listings with sources and check dates (`assets/js/data/resources.js`), 2026 Medicaid income limits, evaluation results in `evals/runs/`, the week-by-hour finding (of 14 locations listing hours, 4 stay open past 5 p.m. on a weekday and none lists weekend hours). No photos, testimonials, partner logos, usage numbers or press exist; none may be invented.

## Product Principles

1. Finding and calling a place comes before everything else on the page.
2. Never mislead: unknown is shown as unknown, and claims stay inside what the sources say.
3. Safety paths (911, 988, 211, the red-flag box) are never hidden, delayed or weakened.
4. Built for the worst phone and the weakest signal, then made beautiful.
5. Private by construction: nothing typed, searched or located leaves the device.

## Accessibility & Inclusion

WCAG 2.2 AA. 44 px touch targets, visible focus, keyboard and screen-reader support, reduced-motion respected, low-vision legibility, plain language, English and Spanish.
