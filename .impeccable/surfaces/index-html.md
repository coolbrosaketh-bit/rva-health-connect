---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface brief: homepage (index.html)

Scope: full homepage redesign plus About page; benefits/, lab/, flyers/ inherit tokens. Mode: Persuade opening over an Operate directory (the directory follows operate rules: scanability, consistency, real usage scene).
Audience and job: see PRODUCT.md. Proof on hand: 20 checked listings with sources and dates, live open-now from structured hours, Medicaid 2026 limits. No photos or testimonials.
Constraints: $0; no build step; all JS hooks, URL params and anchors in the preserve contract; safety copy unchanged in meaning; offline manifest; 284+ tests.
Open decisions: James River outline needs a public-domain source; Spanish copy needs native review; navigator logic changes are out of scope.

## Direction contract

THESIS: The homepage is the community board where people already find free-clinic flyers: one big flyer carries the headline, the working search and tear-off tabs for each kind of care, with live notes pinned around it. It refuses the hospital-SaaS template and the dark "AI premium" night.

OWN-WORLD: Forest-green felt (fine fiber texture in CSS) is the ground of every board section; white flyer paper and colored note papers (goldenrod, mint, pale teal) carry content, held by push-pins and translucent tape. Ink is near-black green. Familjen Grotesk sets flyer headlines; Atkinson Hyperlegible Next sets everything read closely. Dashed perforations and tear-off tabs are the component signature; red is reserved for 911/988 only.

STORY: In three seconds the visitor reads "free and low-cost health care in Richmond", types a need (words or a sentence, English or Spanish) or tears a tab for a kind of care, sees what is open now, then lands on flyer cards whose tabs call, give directions or open details. Urgent numbers are always one tap away.

FIRST VIEWPORT: Slim red urgent strip (three 44 px segments) over a dark header; felt board below. Desktop: main flyer at ~60% width, slightly rotated, headline 3 lines, lede 1 line, search input with Find care, six tear-off category tabs along its bottom edge; right column of three pinned notes (open now, pinned map, describe your situation). Phone: flyer full width, search visible above 55% of a 640 px screen, tabs as a 3×2 grid.

FORM: Tear-off board, position 1 of my grounded list (Impeccable's pick card, chosen by the user over the assigned Label direction); seed:2c1aee192a08c1c1.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature interaction: tear-off tabs that lift and tear when used (category tabs, card Call/Directions/Details tabs); notes and cards pin onto the board as results change. Motion grammar: pin (press + settle), tear (rotate + lift), unfold (drawer). One orchestrated entrance; no infinite loops.
