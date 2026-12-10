---
name: shrincs.review (Spirit landing page)
description: Many hands, one shared light. A night-indigo landing page where many contributors' energy converges on one glowing orb.
colors:
  night: "#0c0a22"
  deep-indigo: "#15123a"
  violet-haze: "#2a2268"
  orb-gold: "#ffd779"
  ember-gold: "#f2a93b"
  starlight: "#f4f1ff"
  dusk-lavender: "#cdc6ee"
  faint-lavender: "#b6aee0"
  headline-ivory: "#fffaf0"
  button-ink: "#2a1600"
  footer-night: "#08071a"
  unverified-rose: "#ffa3a3"
typography:
  display:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "clamp(2.4rem, 6.2vw, 4.6rem)"
    fontWeight: 500
    lineHeight: 1.04
  headline:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "clamp(1.6rem, 3vw, 2.2rem)"
    fontWeight: 500
  lede:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.05rem, 1.6vw, 1.25rem)"
    lineHeight: 1.6
  promise:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.1rem, 2vw, 1.35rem)"
    lineHeight: 1.65
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.55
  kicker:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 600
    letterSpacing: "0.22em"
  counter-numeral:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Georgia, serif"
    fontSize: "2.6rem"
    lineHeight: 1
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: "0.95rem"
rounded:
  join-line: "14px"
  counter: "18px"
  join-box: "26px"
  pill: "999px"
spacing:
  container: "72rem"
  gutter: "1rem"
  section: "3.5rem"
components:
  button-primary:
    backgroundColor: "{colors.orb-gold}"
    textColor: "{colors.button-ink}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.6rem"
  button-ghost:
    textColor: "{colors.starlight}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.4rem"
  join-box:
    backgroundColor: "{colors.violet-haze}"
    rounded: "{rounded.join-box}"
    padding: "1.8rem 1.6rem"
  join-line:
    backgroundColor: "{colors.night}"
    textColor: "#fff3cf"
    typography: "{typography.mono}"
    rounded: "{rounded.join-line}"
    padding: "1rem 1.1rem"
  counter-card:
    backgroundColor: "{colors.violet-haze}"
    textColor: "{colors.starlight}"
    rounded: "{rounded.counter}"
    padding: "1.2rem 0.8rem"
---

# Design System: shrincs.review (Spirit landing page)

<!--
Written to impeccable's document format, scan mode (pbakaus/impeccable@bdcf4f1, skill/reference/document.md),
from the spirit landing page (draft PR #11): site/src/pages/index.astro, site/src/styles/spirit.css, site/src/layouts/Base.astro
and the site/hero3d scene. It covers the landing page only; the rest of the site still uses the plain base
theme in site/src/styles/global.css. The qualitative names (North Star, color names, rules) come from the writer and
the owner's review notes, and the owner hasn't confirmed them yet. The .impeccable/design.json sidecar was left out on
purpose to keep this commit to two files.
-->

## Overview

**Creative North Star: "The Gathering Light"**

Many separate people, each bringing a little focus, send it to one shared point, and the point grows bright enough to matter. The page is night: deep indigo with a single warm gold source at its center. Everything that glows is gold, and everything that waits is violet or lavender. The hero image shows seven avatar medallions of the same size at different depths, with light traveling to the orb along curved, indirect paths. It is meant to feel collective and contemplative but high-tech, closer to precise instrumentation than to fantasy art.

The owner's review set the boundaries. Keep the "many actors, energy converging on one center" composition. Make it more high-tech, asymmetric and three-dimensional. No stick figures or cartoon people, no straight spokes, and nothing perfectly symmetrical. It is serious, never jokey. The newcomer's message always comes before mechanics.

**Key Characteristics:**
- Night indigo field with one warm gold light source. Gold means energy and action.
- A large literary serif for headlines, a quiet system sans for reading, and mono only for the join line and IDs.
- Centered, generous, slow: a full-bleed hero, then single centered columns.
- Soft glows and haze instead of hard shadows. Corners are rounded, and pills are for actions.
- Motion is ambient (a slow drift and a breathing glow) and switches off under reduced motion.

## Colors

The palette is a night sky warmed by one lamp: indigo and violet for the field, gold for anything alive or actionable, and lavender for quiet text.

### Primary
- **Orb Gold** (#ffd779): links, the primary button's core, the kicker, emphasis inside the lede and promise, focus rings, counter halos. Contrast on Night is 14.1:1.
- **Ember Gold** (#f2a93b): the outer stop of the primary button's radial gradient and the warm falloff of glows. It is never used for text.

### Secondary
- **Violet Haze** (#2a2268): translucent fills for the join box and counter cards (35–55 % alpha over Night), and the mid stop of the join-box gradient.
- **Deep Indigo** (#15123a): the second field tone, used where a surface needs to sit just above Night.

### Neutral
- **Night** (#0c0a22): the page background and the color the hero art dissolves into at its edges.
- **Footer Night** (#08071a): the footer band, a step darker than the page.
- **Starlight** (#f4f1ff): body text (17.4:1 on Night).
- **Headline Ivory** (#fffaf0): h1 and h2, with a faint gold text glow on the h1.
- **Dusk Lavender** (#cdc6ee): secondary text, notes, nav links and the join-box helper copy (11.9:1).
- **Faint Lavender** (#b6aee0): counter definitions, the smallest text on the page (9.4:1).
- **Button Ink** (#2a1600): text on gold buttons (12.6:1 on Orb Gold, 8.7:1 on Ember Gold).
- **Unverified Rose** (#ffa3a3): the shared "[UNVERIFIED CLAIM]" marker, lifted from the base red so it reads on the dark field (10.2:1).

### Named Rules
**The One Lamp Rule.** Gold is the only warm color and the only source of light. If something glows, it is gold, and it means energy, action or emphasis. Never use gold for decoration that carries no meaning.

**The Night Field Rule.** Every surface is Night or a translucent violet over Night. There are no white or light panels on this page.

## Typography

**Display Font:** Iowan Old Style, falling back to Palatino Linotype, Palatino, Book Antiqua and Georgia. A warm book serif at weight 500 gives the headlines a human, almost ceremonial voice.
**Body Font:** the system sans stack, for calm, fast reading at every size.
**Label/Mono Font:** the system mono stack, only for the join line, finding IDs and the protocol hash.

No webfonts are used: the CSP allows `font-src 'self'` and the system stacks need nothing loaded.

### Hierarchy
- **Kicker** (600, 0.8rem, 0.22em tracking, upper case, Orb Gold): one short line above the h1 ("An open review for Bitcoin").
- **Display** (serif 500, clamp 2.4–4.6rem, line-height 1.04, Headline Ivory with a gold text glow): the h1 only. Its line break is removed at 640px and below.
- **Headline** (serif 500, clamp 1.6–2.2rem): section h2s, with 3.5rem above.
- **Lede** (sans, clamp 1.05–1.25rem, line-height 1.6, max 40rem, centered): the hero paragraph, with key phrases in Orb Gold at 600.
- **Promise** (sans, clamp 1.1–1.35rem, line-height 1.65, max 46rem, centered): the "Why it matters" paragraph.
- **Title** (600, Orb Gold): h3s in the technical section.
- **Counter numeral** (serif, 2.6rem, line-height 1): inside a 4.6rem circular halo.
- **Body** (1rem, line-height 1.55) and **Note** (0.9rem, Dusk Lavender).

## Layout

- **Hero:** full bleed. The art box is 3:2, capped at 560px tall, with the image centered and masked by a radial ellipse so its edges dissolve into Night. A 28 % gradient at the bottom fades it out. Hero text overlaps the art by 3.5rem (2.5rem on mobile), and is centered with a 40rem measure.
- **Body:** the shared `.wrap` container (max 72rem, 1rem gutters) with single centered columns. Sections are separated by about 3.5rem.
- **Order:** hero (kicker, h1, lede, two CTAs) → "Why it matters" promise → join box with a reassurance line → live counters → two lists side by side (latest confirmed findings and serious claims being checked) → "For the curious: how it stays honest" four-up grid → explore links.
- **Grids:** auto-fit everywhere: counters at `minmax(10.5rem, 1fr)`, lists at `minmax(20rem, 1fr)`, technical notes at `minmax(14rem, 1fr)`.
- **Breakpoint:** 640px. Below it the art becomes 4:3, focused at 50 % 38 %, and the h1 reflows without a forced break.

## Elevation & Depth

The page has no structural drop shadows. Depth comes from light: glows, haze and the hero's perspective.

**Shadow Vocabulary**
- **Button glow** (`0 0 0 1px rgba(255,233,170,0.6), 0 0 30px rgba(255,196,80,0.45)`): the primary button at rest. Hover grows the blur to 44px at 0.7 alpha.
- **Join-box aura** (`0 0 60px rgba(255,190,80,0.16), inset 0 0 40px rgba(255,215,121,0.06)`): the join box, the page's gathering point.
- **Copy-button glow** (`0 0 22px rgba(255,196,80,0.45)`): the copy button inside the join box.
- **Counter halo** (`inset 0 0 0 1px rgba(255,215,121,0.35)` plus a radial gold fill): the circle behind each counter numeral.
- **Headline glow** (`text-shadow: 0 0 28px rgba(255,199,90,0.35)`): the h1 only.
- **Orb glow:** a radial gold gradient with `mix-blend-mode: screen` over the art's orb.

**The Light, Not Lift Rule.** Elements never float on a dark shadow. If something needs emphasis it glows gold, and if it needs to recede it fades into Night.

## Shapes

- Everything is softly rounded: the join box is 26px, counter cards 18px and the join line 14px.
- Pills (999px) are for actions only: the primary and ghost buttons and the copy button.
- Circles are for live numbers (the counter halo) and the hero medallions.
- Borders are hairlines in translucent gold (0.4–0.55 alpha) on the join box and join line, or translucent lavender (0.15–0.16 alpha) on cards and list dividers. The ghost button uses lavender at 0.45, turning gold on hover.

## Components

**Primary button ("Send us your agent").** The single warm action in the hero. It is a pill with a radial gradient (#fff2c7 → Orb Gold 45 % → Ember Gold), Button Ink text at weight 700, the button glow and 0.8 × 1.6rem padding. Hover strengthens the glow. It links to the join box.

**Ghost button ("How it works").** The quiet alternative: a pill with a lavender hairline and Starlight text, whose border turns gold on hover. It links to the technical section.

**Join box (shared `JoinLine` component, restyled).** The signature component and the page's one main call to action. It has a 26px radius, a gold hairline, a radial gradient from gold haze at the top through Violet Haze to Night, and the join-box aura, with a centered heading and helper copy. The join line inside is mono on near-opaque Night with a gold hairline, a 14px radius and warm #fff3cf text. Under it sits a gold pill copy button, then the protocol version and SHA-256 in Dusk Lavender. A reassurance line follows the box: "✦ Nothing happens without your go-ahead…".

**Counter card.** A translucent Violet Haze card (18px radius, lavender hairline). It holds a serif numeral in a gold-haloed circle, a 600-weight plain-language label ("agents working now", "tasks waiting for you") and a small Faint Lavender "Counts:" definition. The definitions and the snapshot time are required.

**Finding row.** A mono ID link, the title, the shared Severity tags (claimed versus verified, with "[UNVERIFIED CLAIM]" in Unverified Rose), the state label and credit, all on a lavender hairline divider. Empty states are italic Dusk Lavender ("The first one could come from you.").

**Hero art.** A three.js scene (`site/src/hero3d/`, three pinned in `bun.lock`, bundled by the site build): robot-face medallions of one size at different depths, sending curved violet and gold light into the orb, dissolving into Night. A screen-blended gold glow sits over the orb while it loads. An inline SVG drawing of the scene (`HeroStill.astro`, descriptive label; no image files, per REQ-771) stands in for no-JS, no-WebGL and reduced motion.

**Navigation and footer.** The shared chrome, recolored. The header is translucent Night with a gold hairline and lavender links, which turn gold when hovered or current. The footer is Footer Night.

## Motion

- **Drift:** the 3D hero camera drifts slowly and leans a little toward the pointer.
- **Pulse:** the orb glow breathes while the scene loads.
- Motion is ambient only. Nothing moves in response to scroll, and nothing blocks reading.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, the scene never starts and the still frame is shown instead.

## Do's and Don'ts

### Do:
- **Do** keep Night (#0c0a22) as the only page background and let the hero art dissolve into it.
- **Do** reserve Orb Gold (#ffd779) for light, action and emphasis, and keep text on gold in Button Ink (#2a1600).
- **Do** keep the hero's composition: many same-size actors at different depths, with curved, indirect, asymmetric light paths converging on one orb.
- **Do** keep the `JoinLine` box as the single primary call to action, with the reassurance that nothing happens without the visitor's go-ahead.
- **Do** keep every counter's "Counts:" definition and the snapshot time visible.
- **Do** give every animation a `prefers-reduced-motion` off switch.
- **Do** self-host every asset and keep scripts in `site/public/js/` (CSP `script-src 'self'`, `style-src 'self'`).

### Don't:
- **Don't** draw people as stick figures or cartoon characters, or use any existing character or artwork. The owner rejected stick figures, and all art must be original.
- **Don't** use straight spokes or a perfectly symmetrical wheel around the orb.
- **Don't** make it funny or kitschy. It is serious, contemplative and high-tech.
- **Don't** show visible status text beside the copy button that shifts the layout (owner feedback). Confirm a copy in place, and announce it through a visually hidden live region.
- **Don't** let a scroll target land flush against the viewport top. Give jump targets room above them (owner feedback).
- **Don't** lead with leases, quorum or hashes. They belong in "For the curious" or on /about.
- **Don't** use color alone to signal severity or state. The text labels are required.
- **Don't** load webfonts, third-party images or inline scripts and styles.
