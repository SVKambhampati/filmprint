# DESIGN.md — filmprint

**Direction: Newsprint.** A sticker book printed on newsprint: black and white paper,
huge condensed headlines, everything outlined like it was cut out by hand, film
stickers scattered over the page headers, and a single cobalt ink for the highlighter,
the primary button and the data.
Read this before changing anything visual; change this file first, then
`web/src/styles.css`.

## 1. Principles

- **Headlines are objects.** Anton, uppercase, crushed leading (0.86–0.92). The key words
  of a headline sit on a cobalt highlighter (`<em>` inside `.display`/`.h1`/`.h2`).
- **Hand-cut outlines.** Interactive things and panels carry a 1.5px `--edge` outline
  (`--outline`): buttons, tabs, the theme button, the hero card, the drop zone, the
  caveat box, the header and section rules. Rows inside lists keep the quieter 1px `--line`.
- **Pills and soft corners.** Buttons and tabs are pills; panels are 16–24px radius.
- **One ink.** Cobalt marks the highlighter, the primary button, rank numerals, strong
  signals and the first chart series. Everything else is black, white and grey.
- **Stickers decorate, never inform.** `components/Stickers.tsx`: a ticket stub, a rating
  seal, a film frame and a popcorn bucket on the home hero and the results header.
  They are `aria-hidden`, coloured only from tokens, and hidden below 900px so they
  never sit on words.
- **Label column + content.** Sections still use `.split`: mono eyebrows in a 26% column
  on desktop, stacked below 900px.
- **Charts stay calm.** The data layer keeps thin marks, grey context and validated
  colours; the loud styling stops at the chart frame.

Banned: Inter, Roboto; gradients of any kind; drop shadows; purple gradients; emoji as
icons; stock 3D renders. filmprint takes the sticker-book attitude from playful product
sites but none of their specifics: no inflatable 3D ribbons, no rainbow sticker palette,
no Lateral/Aeonik type, no sky-blue pastel ground.

## 2. Typography

Self-hosted via Fontsource (`web/src/main.tsx`); never a font CDN, because the privacy
promise is that only film titles leave the browser.

| Role | Family | Use |
|---|---|---|
| Display | **Anton** 400 | `.display`, `.h1`, `.h2`, entry titles, row titles, big numbers, drop zone |
| Serif | **Bodoni Moda** (variable, + italic) | logo, `.h3`, ledger and notes subheads, prose headings |
| Sans | **Hanken Grotesk** (variable) | body, UI; buttons and tabs at 700, uppercase, 0.05em |
| Mono | **IBM Plex Mono** 400 | eyebrows, chart text, code |

| Token | Size | Leading |
|---|---|---|
| `.display` | clamp(64px, 10vw, 168px) | 0.86 |
| `.h1` | clamp(54px, 7.6vw, 128px) | 0.88 |
| `.h2` | clamp(40px, 5.4vw, 80px) | 0.9 |
| `.entry-title` | clamp(34px, 3.8vw, 56px) | 0.92 |
| body | 16px | 1.6 |
| `.lede` | 17px, `--muted` | 1.6 |
| `.eyebrow` | 12px mono, 0.04em | — |

All display text is uppercase with no tracking. Chart text is IBM Plex Mono at a 0.6em
advance; `Primitives.tsx` (Bars label width, 6.6px/char at 11px) and `Scatter.tsx`
(`textW = len * size * 0.6`) depend on it.

## 3. Colour tokens

Chosen per theme, not inverted. The theme pref (system / light / dark) resolves onto
`<html data-theme>` before first paint (inline script in `index.html`, mirrored by
`theme.tsx`); a single button cycles system → light → dark.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--paper` | #f1efe9 | #0d0d0d | page (newsprint / ink-black) |
| `--paper-2` | #ffffff | #161616 | panels, pill fills |
| `--band` | #ffffff | #161616 | home hero and results header |
| `--ink` | #111111 | #f1efe9 | text, filled tab |
| `--ink-2` | #2b2a27 | #d4d1ca | secondary text |
| `--muted` | #55524b | #a3a09a | ledes, labels, metadata (6.8 / 7.5 :1) |
| `--line` | #d6d3cc | #2c2b29 | 1px row hairlines |
| `--edge` | #111111 | #f1efe9 | 1.5px hand-cut outlines |
| `--accent` | #2f5bff | #2f5bff | cobalt: highlighter, button fill, sticker ink |
| `--accent-text` | #2448e0 | #7d9bff | cobalt as text (5.9 / 7.4 :1) |
| `--accent-wash` | #e3e9ff | #10183a | hovers, drop-zone hover |
| `--on-accent` | #ffffff | #ffffff | text on cobalt (5.2 :1) |
| `--sticker-grey` | #d9d6cf | #3a3936 | the film-frame sticker |
| `--good` / `--warn` / `--danger` | #1f7a4d / #8a5600 / #b3261e | #5fcf98 / #e8b04a / #ff8a7a | status, always with a word |

### Surface contrast

Two grounds: `--paper` for the page and a white (light) / near-black (dark) `--band`
for the two loud headers, each closed by an `--edge` rule. The cobalt button is the
strongest object on any screen, and each screen has one.

### Chart palette

Validated with the dataviz skill's `validate_palette.js --pairs all`, all checks pass:

| Slot | Light (on #f1efe9) | Dark (on #0d0d0d) |
|---|---|---|
| s0 cobalt | #2f5bff | #5c7dff |
| s1 tabloid red | #e0442e | #e8604a |
| s2 green | #1a8f63 | #1f9480 |
| worst CVD ΔE | 9.8 | 8.0 |

Most charts draw s0 against grey; s1/s2 appear only where a chart needs a second or
third meaning (paired bars, diverging offsets, flags). Sequential is a cobalt ramp
(`--viz-q0…q5`); diverging runs red → `--viz-mid` → cobalt. Change a hex, re-run the
validator for both themes, and update `web/src/viz/tokens.ts`.

## 4. Components

- **Marquee** (`App.tsx`): a full-bleed ink strip above the header, 12px uppercase,
  scrolling on a 40s loop. Decorative (`aria-hidden`); stills under reduced motion.
- **Button** `.btn`: 46px pill, cobalt fill, `--outline`, 13px 700 uppercase. `.btn-ghost`
  is paper with the outline and fills with ink on hover. `.btn-sm` is 36px.
- **Tabs** (`components/Tabs.tsx`): outlined pills; the current one is filled with ink.
  Shared by header nav, catalog filters and result sections; result tabs stick under the
  header on a paper strip.
- **Theme button**: 36px outlined circle with the current mode's icon.
- **Logo**: a film-frame mark in cobalt + "filmprint" in Bodoni italic.
- **Hero card**: the example finding on the home page, 24px radius, outlined, tilted 1.5°
  on wide screens.
- **Entry** (a stat): label column has the rank numeral (overview only), category and
  signal; the body has title, chart, sentence, and a "How to read this" toggle.

## 5. Spacing & layout

Max width 1360px; gutter clamp(20px, 4vw, 56px). `.band` sections are
clamp(64px, 10vw, 140px) top and bottom. Inside, only `.gap-sm` (10px), `.gap-top`
(32px), `.gap-lg` (56px). Breakpoints: 760px (header → Menu; two-up ledgers), 900px
(label column, wide rows, stickers appear), 1000px (hero and upload two-up, hero card
tilt). Targets are ≥36px; primary actions 46px.

## 6. Motion

- Route change: the page fades up 8px over 360ms.
- Marquee: continuous horizontal scroll.
- Hover: fills shift over 200ms; list arrows nudge 4px.
- Upload: the progress bar eases; the "Reading" label pulses.
- `prefers-reduced-motion: reduce` zeroes all of it and parks the marquee text.
