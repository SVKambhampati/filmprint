# DESIGN.md — filmprint

**Direction: Projector Teal.** An editorial page set in a high-contrast Didone with a
quiet grotesk for reading: teal-black at night, pale green-white by day, and one mint
beam of accent, like a projector throw across a dark room.
Read this before changing anything visual; change this file first, then
`web/src/styles.css`.

## 1. Principles

- **Type carries the page.** Headlines are Bodoni Moda at display sizes; the italic is
  the emphasis voice ("Your films, *read closely.*"). Body text is small, muted and short.
- **Label column + content.** Sections use `.split`: a narrow column of mono eyebrows
  (26% on desktop) and the content beside it. Below 900px the label stacks on top.
- **Lines, not cards.** Rows are separated by 1px `--line` hairlines. The only panels are
  the hero's example finding, the drop zone and code blocks (10px / 8px radius, `--paper-2`).
- **One accent.** The accent marks the primary action, the current tab's bar, the italic
  headline, rank numerals and the first chart series. Nothing else wears it.
- **Underline tabs.** Header nav, catalog filters and result sections share `Tabs`
  (`components/Tabs.tsx`): plain links with a accent bar that slides to the current one.

Banned: Inter, Roboto; purple or decorative gradients; pill badges; numbered step cards;
icon-in-a-square feature tiles; FAQ accordion + centred closing CTA; uniform bordered card
grids; emoji as icons. filmprint borrows a mood from shreyasvk.com (serif + sans, lots of
air) but none of its specifics: no film-grain overlay, no sliding pill nav, no circular
palette picker, no Geist Serif / DM Sans, no warm-grey/sapphire palette.

## 2. Typography

Self-hosted via Fontsource (`web/src/main.tsx`); never a font CDN, because the privacy
promise is that only film titles leave the browser.

| Role | Family | Use |
|---|---|---|
| Serif | **Bodoni Moda** (variable, optical size, + italic) | headlines, titles, big numbers |
| Sans | **Hanken Grotesk** (variable) | body, UI, buttons |
| Mono | **IBM Plex Mono** 400 | eyebrows, chart text, code |

| Token | Size | Weight | Tracking | Leading |
|---|---|---|---|---|
| `.display` | clamp(52px, 7.4vw, 116px) | 500 (italic em 400) | -0.025em | 0.98 |
| `.h1` | clamp(44px, 6.6vw, 104px) | 500 | -0.02em | 0.95 |
| `.h2` | clamp(36px, 5vw, 72px) | 500 | -0.02em | 1 |
| `.entry-title` | clamp(32px, 3.6vw, 52px) | 500 | -0.025em | 1 |
| `.row-title` | clamp(24px, 2vw, 34px) | 500 | -0.02em | 1 |
| body | 16px | 400 | 0 | 1.6 |
| `.lede` | 17px, `--muted` | 400 | 0 | 1.6 |
| `.eyebrow` | 12px mono | 400 | 0.04em | — |

Chart text is IBM Plex Mono at a 0.6em advance. `Primitives.tsx` (Bars label width,
6.6px/char at 11px) and `Scatter.tsx` (`textW = len * size * 0.6`) depend on it.

## 3. Colour tokens

Chosen per theme, not inverted. The theme pref (system / light / dark) resolves onto
`<html data-theme>` before first paint (inline script in `index.html`, mirrored by
`theme.tsx`); a single button cycles system → light → dark.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--paper` | #f3f7f5 | #0c1615 | page |
| `--paper-2` | #e8efec | #122120 | the few panels |
| `--ink` | #0f1f1c | #e8f1ee | text |
| `--ink-2` | #2f433e | #bccbc6 | secondary text |
| `--muted` | #52675f | #8aa19b | ledes, labels, metadata |
| `--line` | #d3ddd9 | #20302e | hairlines, borders |
| `--accent` | #0b7a64 | #4fd1ae | teal/mint: button fill, tab bar, marks |
| `--accent-text` | #0a6e5a | #5fdcb9 | accent as text (AA on paper: 5.7 / 10.9) |
| `--accent-wash` | #ddf1ea | #12302a | drop-zone hover |
| `--on-accent` | #ffffff | #0c1615 | text on an accent button |
| `--good` / `--warn` / `--danger` | #1f7a4d / #8a5600 / #b3261e | #6cc59a / #e3ad5c / #ff8a7a | status, always with a word |

### Surface contrast

One page surface. Hierarchy comes from type size and the label column; panels use
`--paper-2` plus a `--line` border and are rare. The accent button is the strongest
object on any screen, and each screen has one.

### Chart palette

Validated with the dataviz skill's `validate_palette.js --pairs all`, all checks pass:

| Slot | Light (on #f3f7f5) | Dark (on #0c1615) |
|---|---|---|
| s0 teal | #00806a | #2db08f |
| s1 burnt orange | #c2571b | #de7a42 |
| s2 periwinkle | #5b5fc7 | #8f93f0 |
| worst CVD ΔE | 9.7 | 10.6 |

Sequential is a teal ramp (`--viz-q0…q5`); diverging runs orange → `--viz-mid` → teal.
Change a hex, re-run the validator for both themes, and update `web/src/viz/tokens.ts`.

## 4. Components

- **Button** `.btn`: 46px, 6px radius, accent fill, 600 weight. Hover darkens toward ink.
  `.btn-ghost` is a `--line` outline. `.btn-sm` is 36px.
- **Link** `.link`: 500 weight with a 1.5px accent underline offset 5px.
- **Tabs**: see §1. Result tabs stick under the header with a hairline beneath.
- **Theme button**: 36px square outline with the current mode's icon.
- **Logo**: a small film-frame mark in the accent + "filmprint" in Bodoni italic.
- **Entry** (a stat): label column has the rank numeral (overview only), category and
  signal; the body has title, chart, sentence, and a "How to read this" toggle.

## 5. Spacing & layout

Max width 1360px; gutter clamp(20px, 4vw, 56px). `.band` sections are
clamp(64px, 10vw, 140px) top and bottom. Inside, only `.gap-sm` (10px), `.gap-top`
(32px), `.gap-lg` (56px). Breakpoints: 760px (header → Menu; two-up ledgers), 900px
(label column, wide rows), 1000px (hero and upload two-up). Targets are ≥36px; primary
actions 46px.

## 6. Motion

- Route change: the page fades up 8px over 360ms.
- Tabs: the accent bar slides over 380ms.
- Hover: colour shifts over 200ms; list arrows nudge 4px.
- Upload: the progress bar eases; the "Reading" label pulses.
- `prefers-reduced-motion: reduce` zeroes all of it.
