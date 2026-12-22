---
name: RVA Health Connect
description: A checked directory of free and low-cost health care in Richmond, pinned to a community board.
colors:
  felt: "#17513e"
  felt-deep: "#0f3a2c"
  felt-ink: "#f3f8f5"
  felt-ink-2: "#c7ddd3"
  flyer: "#fffdf7"
  note-gold: "#f4d35e"
  note-mint: "#c6eedf"
  note-teal: "#acdcd5"
  note-ink: "#13261e"
  ink-paper-2: "#34473e"
  ink-paper-tag: "#3b4f45"
  ink-paper-hint: "#4b5e55"
  ink-paper-label: "#56685f"
  ink-note-2: "#2a3d34"
  press-ink: "#24402f"
  perf: "#7a8880"
  field-rule: "#b9c4bd"
  pin-teal: "#0f6f66"
  pin-gold: "#d9a400"
  tape: "rgb(255 255 255 / 0.58)"
  teal: "#0b6b64"
  sos: "#c4122f"
  sos-deep: "#9d0d24"
  focus: "#0a58ca"
  open-green: "#1d7a4e"
  closed-paper: "#e6e9e5"
  unconfirmed-paper: "#f3f4f0"
  page-paper: "#f4f6f1"
  cat-medical: "#1d7a4e"
  cat-mental: "#6247aa"
  cat-dental: "#a35c00"
  cat-rx: "#1f5fa8"
  cat-food: "#a2386c"
  cat-coverage: "#3b5670"
typography:
  display:
    fontFamily: "Familjen Grotesk, Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 1.3rem + 3.8vw, 4.5rem)"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Familjen Grotesk, Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(1.8rem, 1.2rem + 2vw, 2.6rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  note-big:
    fontFamily: "Familjen Grotesk, Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.1rem + 1.2vw, 2rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Familjen Grotesk, Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "clamp(1.375rem, 1.2rem + 0.6vw, 1.625rem)"
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  tab-label:
    fontFamily: "Familjen Grotesk, Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 650
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 750
    lineHeight: 1.3
  number:
    fontFamily: "Atkinson Hyperlegible Next, Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "0.01em"
rounded:
  note: "2px"
  status: "3px"
  paper: "4px"
  sm: "6px"
  search: "8px"
  sheet-top: "10px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "20px"
  s-6: "24px"
  s-8: "32px"
  s-10: "40px"
  s-12: "48px"
  s-16: "64px"
  gutter: "clamp(1rem, 0.5rem + 2.5vw, 2rem)"
  wrap: "1240px"
  tap: "44px"
components:
  card:
    backgroundColor: "{colors.flyer}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.paper}"
    padding: "24px 20px 0"
  card-unconfirmed:
    backgroundColor: "{colors.unconfirmed-paper}"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.note-ink}"
    typography: "{typography.body-sm}"
    height: "64px"
  tab-call:
    backgroundColor: "{colors.note-ink}"
    textColor: "#ffffff"
  tab-call-hover:
    backgroundColor: "{colors.press-ink}"
  pull-tab:
    backgroundColor: "transparent"
    textColor: "{colors.note-ink}"
    typography: "{typography.tab-label}"
    height: "112px"
  note-gold:
    backgroundColor: "{colors.note-gold}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.note}"
    padding: "20px"
  note-mint:
    backgroundColor: "{colors.note-mint}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.note}"
    padding: "20px"
  note-teal:
    backgroundColor: "{colors.note-teal}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.note}"
    padding: "20px"
  status-open:
    backgroundColor: "{colors.note-mint}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.status}"
    padding: "5px 10px"
  status-closed:
    backgroundColor: "{colors.closed-paper}"
    textColor: "{colors.ink-paper-tag}"
    rounded: "{rounded.status}"
    padding: "5px 10px"
  status-always:
    backgroundColor: "{colors.note-gold}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.status}"
    padding: "5px 10px"
  button-primary:
    backgroundColor: "{colors.note-ink}"
    textColor: "#ffffff"
    rounded: "{rounded.sm}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.press-ink}"
  search-field:
    backgroundColor: "#ffffff"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.search}"
    height: "50px"
  urgent-link:
    backgroundColor: "{colors.sos}"
    textColor: "#ffffff"
    typography: "{typography.number}"
    height: "48px"
  urgent-link-hover:
    backgroundColor: "{colors.sos-deep}"
  help-fab:
    backgroundColor: "{colors.sos}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    size: "56px"
  header:
    backgroundColor: "{colors.felt-deep}"
    textColor: "{colors.felt-ink}"
    height: "64px"
---

# Design System: RVA Health Connect

Source of truth: `assets/css/tokens.css` (tokens), `assets/css/identity.css` (the board layer, loaded last), with `base.css` and `components.css` as the older structural layer the board overrides. Card markup lives in `assets/js/ui/results.js`. Recorded from the shipped `redesign` branch at 78f56bf, not from the plan.

## Overview

**Creative North Star: "The Community Board"**

The site is the corkboard in a clinic lobby or library where people already find free-care flyers. Forest-green felt is the ground of every section; everything a person reads sits on paper pinned or taped to it: a white flyer, colored notes, sheets. Dashed perforations and tear-off tabs are the signature: the category tabs along the bottom of the main flyer and the Call / Directions / Details row on every listing card tear when used. Red is not part of the palette; it is the emergency channel.

The board is physical but quiet. Paper tilts by a degree or less, shadows are soft and short, there is one orchestrated entrance per visit, and nothing loops. Legibility outranks the metaphor everywhere: text and inputs never rotate, only the paper behind them. It refuses the hospital-SaaS template and the dark "AI premium" night.

Direction contract: `.impeccable/surfaces/index-html.md` (tear-off board, seed 2c1aee192a08c1c1). Pages on the board: `index.html`, `about/`, and `lab/` (which loads `identity.css`). `benefits/` and `flyers/` load `tokens.css` only and do not carry the board layer.

**Key Characteristics:**
- Felt ground, paper content: nothing readable sits directly on a box inside a box.
- Perforations (2px dashed) and tear-off tabs as the component signature.
- Tilt lives only on a `::before` paper layer; content stays square.
- Red means 911 / 988 / emergency, nothing else.
- Familjen Grotesk for headlines on paper; Atkinson Hyperlegible Next for everything read closely.

## Colors

A forest-felt board with warm white flyer paper, three note papers, one near-black green ink, and a red held back for emergencies.

### Primary
- **Felt** (#17513e): `body` background, overlaid with `--felt-texture` (a 140px SVG fractal-noise tile at 7.5% white, no blend modes). The ground of every board section.
- **Felt Deep** (#0f3a2c): the board's frame: sticky header, footer, compact nav menu, stuck toolbar, `html` background.
- **Note Ink** (#13261e): the one ink on every paper (15.6:1 on flyer, 10.5:1 or better on every note). Also the fill of primary buttons and the Call tab. Pressed/hover ink is #24402f.

### Secondary
- **Flyer** (#fffdf7): flyer, sheet, card, map frame, drawer, palette, help sheet, toolbar strip.
- **Note Gold** (#f4d35e), **Note Mint** (#c6eedf), **Note Teal** (#acdcd5): note papers. Gold also marks selection (`::selection`, `.card.is-selected` ring, empty state, saved count, "open 24/7" sticker); mint marks "open now", active controls and selected palette rows.
- **Teal** (#0b6b64): links on paper and icons inside tabs, features and notes (6.3:1 on flyer).

### Tertiary
- **Pins**: teal (#0f6f66) and gold (#d9a400), radial-highlighted 20px discs.
- **Tape** (rgb(255 255 255 / 0.58)): translucent strips on notes; card tape takes its category color instead.
- **Category colors** (`--cat-*`: medical #1d7a4e, mental #6247aa, dental #a35c00, rx #1f5fa8, food #a2386c, coverage #3b5670) are always paired with an icon and a text label: tab icons, card tape, pressed-tab underline, map pins, legend dots.

### Neutral
- **Felt Ink** (#f3f8f5, 8.6:1 on felt) and **Felt Ink 2** (#c7ddd3, 6.4:1 on felt, 8.9:1 on felt-deep): text set directly on the board (section heads, counts, map notes, footer).
- Secondary inks on paper are literal hex values in `identity.css`, not yet custom properties: #34473e ledes and body copy (9.8:1), #3b4f45 tags and tab subs (8.6:1), #4b5e55 hints and card kind (6.8:1), #56685f field labels and card foot (5.8:1), #2a3d34 small text on notes.
- **Perf** (#7a8880, 3.6:1 on flyer): perforation dashes only. **Field rule** (#b9c4bd): the 1px dotted line between card fields, and input/control borders.
- **Page Paper** (#f4f6f1): the global `--paper` token is the old page colour (now visible only on `lab/` main). It is not a sheet colour.

### Named Rules
**The Red Line Rule.** `--sos` (#c4122f, hover #9d0d24) is reserved for emergencies: the urgent strip, 911 blocks (`.line--sos`, `.help-line--sos`), the 988 outline (`.line--crisis`, `.help-line--crisis`), the red-flag box (`.ask-flags`), emergency alerts (`.query-alert`, `.ask-alert`, `.btn--sos`) and the phone help button. Food uses berry (#a2386c) so no category reads as red. Never use red for decoration, errors in forms, sale-style emphasis or a category.

**The Paper Rule.** Felt is the ground; content sits on paper (flyer, sheet, note). Board text uses felt inks; paper text uses note ink. Don't nest a bordered box inside a sheet: rows on one sheet are split by perforations, not boxed.

## Typography

**Display Font:** Familjen Grotesk (self-hosted, 400 to 700), fallback Atkinson Hyperlegible Next, system-ui. Headlines only: `h1, h2, h3` at weight 650 and -0.02em by default; flyer headline, section titles, card titles, note headlines, tear-off tab labels, step numbers.
**Body Font:** Atkinson Hyperlegible Next (self-hosted variable 200 to 800), fallback Atkinson Hyperlegible, system-ui. Everything read closely: ledes, fields, buttons, inputs, and every phone number (`.urgent-bar__num`, `.line__number`, `.call211__title .num`, `.limits td` with tabular figures).

### Hierarchy
- **Display** (700, `--display-xl`, 0.96, -0.035em, max 15ch, `text-wrap: balance`): the main flyer headline and the About flyer headline only.
- **Headline** (700, `--display-md`, -0.03em): section titles on the board (white) and on sheets (note ink).
- **Note big** (700, clamp 1.5 to 2rem, 1.05): the headline fact on a note ("13 locations open now").
- **Title** (650, clamp 1.375 to 1.625rem, 1.1; 1.3125rem under 760px): card titles, detail drawer title.
- **Tab label** (650, 1.0625rem, display font): pull-tab labels.
- **Body** (400, 17px, 1.55): default reading size; hero lede 17 to 20px at 50ch.
- **Body small** (15px, 1.45): card field values, tab labels on cards, note small text.
- **Label** (750, 13px): field `dt`, tab counts, features, card foot.
- **Number** (800, 1.375rem; 1.25rem on phones): urgent numbers and help-sheet numbers.

**The Square Text Rule.** Type never rotates. Only sticker-scale elements turn (status sticker -1.2deg, tape -3deg to 2deg).

## Layout

- **Container:** `.wrap`, max 1240px, gutter `clamp(1rem, 0.5rem + 2.5vw, 2rem)`. Spacing is the 4px grid `--s-1` to `--s-24`; section padding uses `clamp()` ranges (for example hero `clamp(2.25rem, 1.25rem + 3vw, 4rem)`).
- **Board grid:** one column; from 1000px `.board__grid`, `.before__grid` use `7fr / 3.6fr` and `.ask__grid` uses `7fr / 3.2fr` (flyer left, notes right). About week grid `4fr / 7fr`.
- **Results:** `.results__list` gap 32px (24px under 760px); map panel goes sticky beside the list from 1100px.
- **Breakpoints in use:** 340, 380, 420, 480, 560, 640/641, 760, 999/1000, 1100, 1180/1181, 1200, 1399 (plus older 900/960 in the base layer).
  - 1399: palette shortcut `⌘K` hidden. 1180: palette button leaves the header; nav becomes the menu. 1000: two-column board, main flyer tilts. 999: notes go 2-up, map note hidden. 760: urgent strip stacks number over short label; tabs 3x2; toolbar stops being sticky; phone help button appears; tilts flatten on steps, checklist, barrier notes. 640: language button shows `ES`/`EN`. 480: search moves directly under the headline; notes 1-up and flat; brand name wraps to two lines. 420/340: card field label column narrows, then stacks.
- **Header compact fold:** `initNavFit()` in `main.js` adds `.site-header.is-compact` whenever brand, links or actions collide (long Spanish labels, zoomed text), at any width; the links then fold into the `nav-toggle` menu (52px rows, felt-deep panel).
- **Sticky chrome:** urgent strip scrolls away; header sticks at top (min 64px); toolbar sticks below it above 760px and gets `.is-stuck` (felt-deep band) via IntersectionObserver.

**The Urgent First Rule.** On every board page (`index.html`, `about/`) the red urgent strip is the first element, above the header: three equal segments for 911, 988, 211, each at least 48px tall (56px on phones). It is never hidden, collapsed or moved below the header.

## Elevation & Depth

Paper on felt, lit softly from above. Two shadows carry everything; there are no hard offset shadows and no glows.

**Shadow Vocabulary**
- `--shadow-paper` (`0 1px 1px rgb(8 30 22 / 0.18), 0 10px 22px -12px rgb(8 30 22 / 0.55)`): every resting sheet, flyer, note, card, map frame, empty state.
- `--shadow-lift` (`0 2px 2px rgb(8 30 22 / 0.16), 0 22px 36px -16px rgb(8 30 22 / 0.6)`): hover on cards (with `translateY(-2px)`) and on interactive notes; the selected card.
- Tab tear shadow `0 10px 16px -12px rgb(8 30 22 / 0.7)` on hovering tabs; pins and tape carry small contact shadows.

**The Tilted Sheet Rule.** Rotation lives only on `.tilted::before`, a pseudo paper layer behind the content. Each tilted element sets `--tilt` (between -1.6deg and 1.4deg in use) and, when it isn't flyer white, `--sheet` (for example `--sheet: var(--note-gold)`). `.tilted` forces its own background and shadow off so only the turned layer shows. Never use `--paper` for a sheet colour. Tilts flatten to 0 on phones for notes, steps and checklists.

## Shapes

Paper corners are almost square (`--r-paper` 4px; notes 2px; status stickers 3px). Controls keep `--r-sm` 6px; the hero search field is 8px with a 2.5px note-ink border; the help sheet has a 10px top. Pills (`--r-pill`) are only for filter chips, removable filter pills and the round help button.

**The Perforation Rule.** A perforation is `2px dashed var(--perf)`. It marks tear lines (above and between tear-off tabs, above card tab rows) and splits rows on one sheet (urgent help lines, coverage limits table top, drawer bar, palette field, navigator output, About checks, week panel). Card fields use a lighter `1px dotted #b9c4bd` rule between them; the card foot uses `1px solid #e4e9e5`.

## Components

### Flyer card (`.card`, rendered by `results.js`)
A listing as a taped flyer with its tabs ready to tear. Order, top to bottom:
1. `.card__tape`: 76x20px strip, category color (split into equal stripes for multiple categories), opacity 0.8, -2.5deg; even cards move it right and turn it 2deg.
2. `.card__top`: `.card__title` (link to `?r=id`, `data-open`) and `.card__kind` (kind, org), with the save `.pin-btn` (44px round icon button; pressed fills pin-teal and turns the icon -20deg, `pin-press` animation).
3. `.card__stickers`: one status sticker (`.card__status--open` mint with green dot, `--closed` grey, `--always` gold, `--office` white outlined, unrotated) then `.card__cats` category tags (icon + label).
4. Optional `.card__alert` (warn paper #fff4d6, line #e9c97a).
5. `.card__fields` `<dl>`: exactly three labelled fields: Who can go, Cost (cost in bold plus what insurance it takes, or "ask about insurance when you call"), Where (address, `.card__hours`, `.card__dist`). Label column 6.5rem (4.75rem under 420px, stacked under 340px).
6. `.card__features`: label-size icon + text features (appointment needed, rides).
7. `.card__tabs`: tear-off row, `--tabs` columns, bleeding to the card edges under a perforation. `.tab--call` first (note-ink fill, mint icon and number), then Text if SMS exists, then Directions (or Website when not mappable), then Details (`data-open`). Tabs are 64px tall (58px on phones), separated by vertical perforations.
8. `.card__foot`: "Checked <date>" line and "Show on map" link-button.
States: hover lifts (hover devices only); `.is-selected` adds a 3px gold ring; `.is-unconfirmed` uses #f3f4f0 paper.

### Tear-off category tabs (`.tabs`, `.pull-tab`)
Six tabs on the bottom edge of the main flyer, under a perforation, 6 across (3x2 under 760px). Each: category-colored icon, display-font label, place count. Min height 112px (96px phones). Pressed: 10% category tint and a 4px category underline. Hover (hover devices): rotate ±2.5deg and drop 3px; active: drop 6px.

### Notes (`.note`, `.note--gold|mint|teal|map`)
Small papers pinned (`.pin`) or taped (`.tape`) to the felt, 20px padding, 2px corners. `.note__big` headline fact, `.note__small` detail, `.note__link` action. Interactive notes (`.note--open` button, `.note--ask` link) straighten and lift on hover; `.note--open[aria-pressed=true]` gets a 3px note-ink ring.

### Sheets (`.flyer`, `.sheet`)
Flyer-white paper for long content: main flyer, navigator sheet, coverage, steps, urgent help, About sections. The urgent help sheet carries a 3px sos border.

### Urgent strip and help (`.urgent-bar`, `.help-fab`, `.help-sheet`)
Strip: red, 3 equal links, number in Atkinson 800 with a long label (short label under 760px), white focus outline inset -4px. Phone help button: 56px round red, bottom-right inside safe areas, slides in once the strip scrolls out of view, steps aside when an emergency message or any dialog is open; opens a bottom sheet listing 911 (red block), 988 (red outline) and the other lines.

### Buttons and controls
`.btn` 44px min, 6px radius; `.btn--primary` and `.btn--call` note-ink fill, hover #24402f, press `translateY(1px) scale(0.985)`. On `(hover: none)` hover colors are neutralized. Header buttons are quiet on felt with 1.5px white-22% borders; pressed Saved turns gold. Filter `.chip` is a pill at 44px min, pressed fills its category color. Hero search: 2.5px note-ink border, white field, 50px input and Find care button (button goes full width under 480px).

### Dialogs
Drawer, guide, palette and help sheet are flyer paper over `rgb(8 30 22 / 0.55)` backdrop; drawer bar and palette field end in a perforation.

### Motion
Tokens: `--dur-1` 120ms (press, hover), `--dur-2` 200ms (state), `--dur-3` 320ms (panels), `--dur-4` 600ms (reserved for the entrance); `--ease-out` cubic-bezier(0.22, 1, 0.36, 1); `--ease-settle` linear() with a whisper of overshoot for pins.
- **One entrance per visit:** the main flyer's paper settles 8px (420ms, settle), its pin presses in at 260ms, then the three notes slide 10/7/5px at 200/280/330ms. Notes slide but never fade, so they read from the first frame. Content never moves; only `::before` paper and translates.
- **Results list:** no stagger. After the first render, each change gives all cards one shared 200ms `card-pin` (6px drop and fade). First render shows cards at once.
- **Tear:** `tab-tear` 520ms on `.pull-tab.is-torn` and `.tab.is-torn`, set by `tear()` in `main.js`. It never delays the call, link or filter, and is skipped under reduced motion.
- **Pin:** `pin-press` 420ms with `--ease-settle` on saving.
- **Unfold:** drawer `drawer-unfold` 320ms (from the side, from below under 640px); help sheet `sheet-up`; palette and guide `fade-rise` 200ms.
- **Scroll arrival:** where `animation-timeline: view()` exists, sheets translate up 28px over entry 0 to 45%.
- Navigator results (`.ask-list`) keep a short 0/50/90/120ms stagger; list/map swap uses a 220ms view transition.
- **Reduced motion:** every animation is wrapped in `prefers-reduced-motion: no-preference`, and `base.css` collapses all animation and transition durations to 0.01ms under `reduce`.

### Language
Spanish covers the interface only: static text via `data-i18n`, `data-i18n-html`, `data-i18n-attr`, and JS strings via `t(key, englishText)` in `assets/js/lib/i18n.js`. Listing content (names, eligibility, hours text) stays English and the page shows `.lang-note` saying so. Layouts must survive Spanish label length; the header fold exists for this.

## Do's and Don'ts

### Do:
- **Do** put every readable block on paper (`--flyer`, a note color, or `.sheet`) over felt (#17513e with `--felt-texture`).
- **Do** tilt with `.tilted` plus `--tilt` and `--sheet`, keeping tilts within about ±1.6deg and flattening them on phones.
- **Do** separate rows on one sheet with a perforation (`2px dashed var(--perf)`) instead of a nested box.
- **Do** keep the urgent strip first on every board page, above the header, with 911, 988, 211 at 48px+ each.
- **Do** keep listing cards in the recorded anatomy: tape, title, kind, status sticker + category tags, three labelled fields, features, tab row (Call first), checked date foot.
- **Do** pair every category color with its icon and text label.
- **Do** keep targets at 44px minimum (`--tap`); urgent links 48px, card tabs 64px, help button 56px.
- **Do** use a white focus outline (3px) on felt, header, footer and the strip, and `--focus` (#0a58ca, 3px, offset 2px) on paper, cards and the toolbar.
- **Do** set phone numbers in Atkinson Hyperlegible Next at weight 800.
- **Do** route new interface strings through `t()` or `data-i18n`, and leave listing text in English.
- **Do** wrap new motion in `prefers-reduced-motion: no-preference` and use the `--dur-*` and `--ease-*` tokens.

### Don't:
- **Don't** use `--sos` red for anything but 911 / 988 / emergency surfaces.
- **Don't** rotate text, inputs or buttons; rotate only the `::before` paper.
- **Don't** use `--paper` (#f4f6f1) as a sheet colour; it is the old page colour.
- **Don't** put a bordered box inside a card or sheet, or use pills outside filter chips, filter pills and the help button.
- **Don't** stagger the results list or add a second entrance; the hero owns the one entrance.
- **Don't** let a tear or pin animation delay a call, a link or a filter.
- **Don't** add infinite loops, hard offset shadows or glows.
- **Don't** set body or field text in Familjen Grotesk, or headlines in the body font.
- **Don't** translate or rewrite listing details in Spanish mode.
