# DESIGN.md — filmprint

**Direction: House Lights.**

A cinema has two states: house lights up, when you find your seat and read the
programme, and house lights down, when the picture is the only thing lit.
filmprint has the same two themes. Light is warm paper and black ink; dark is
near-black with the data glowing in it. Everything else is a calm, confident
product site: one accent color, crisp 1px borders, generous space, short
headlines that end in a period.

References this was built against: skillsui.app (warm neutrals, light/dark
switch, category chips with counts, card catalog) and illos.dev (marketing
structure: badge, hero with a live visual, numbered steps, FAQ, closing call to
action, full footer).

Tokens live in `web/src/styles.css` and chart tokens in `web/src/viz/tokens.ts`.
This file is the spec; change it first.

---

## 1. Site structure

A real multi-page site, not one long scroll. Routes are real URLs (pushState),
so back/forward, reload and shared links work.

| Route | Page | Job |
|---|---|---|
| `/` | Home | Explain it in 10 seconds: hero + example result, three steps, the five categories, the privacy proof, FAQ, closer |
| `/start` | Upload | Steps on the left, dropzone on the right; becomes a progress card while working |
| `/stats` | Catalog | All 28 stats as cards, filterable by category (`?c=taste`); after an upload each card shows *In your results / Not enough data / Coming soon* |
| `/you` | Results overview | KPIs, the 3 strongest findings, category tiles, "what your films didn't say" |
| `/you/<category>` | Results tab | That category's stat cards in a 2-column grid |
| `/you/held` | Results tab | Every held-back stat and exactly what it needed |
| `/privacy` | Privacy | What stays in the browser, what's sent, what's stored |

Results live only in the tab that made them. Reloading `/you` shows an empty
state that explains why. That's the privacy model, not a bug.

**Chrome.** A sticky 64px header: logo, nav, theme switch, primary button. Below
640px, nav and theme move into a menu. A four-column footer with the TMDB
attribution, which is required by TMDB's terms. On results, a sticky tab bar
sits under the header.

## 2. What it is not

- **No Inter, Roboto, Arial, Helvetica or bare `system-ui`** as a chosen
  typeface (they're allowed only deep in a fallback stack).
- **No purple, violet or indigo, and no decorative gradients.** The accent is a
  true blue (hue around 220°), never drifting toward indigo.
- **No drop shadows on cards.** Separation is surface plus a 1px border. The only
  blur is the translucent sticky header and tab bar.
- **No emoji as icons.** Icons are 1.8px-stroke inline SVG.
- **No one-long-page results.** New content goes in a tab or a page.
- **No color as the only signal.** Status pills have text; signal dots have labels.

## 3. Typography

Two families, both self-hosted (`@fontsource-variable`). A font CDN would leak
visitors to a third party on a page that promises nothing leaves the browser
except film titles.

| Role | Face | Settings |
|---|---|---|
| Display + UI | **Mona Sans** Variable | headings `font-stretch: 110%`, weight 700, tracking −0.035em; body 400; UI labels 500–650 |
| Data + metadata | **JetBrains Mono** Variable | eyebrows, tags, counts, chart text, code; always `tabular-nums` |

| Token / class | Size | Use |
|---|---|---|
| `.display` | clamp(2.6rem, 6.2vw, 4.75rem) / 0.98 | home hero only |
| `.h1` | clamp(2.1rem, 4.6vw, 3.4rem) / 1.02 | page titles |
| `.h2` | clamp(1.6rem, 3vw, 2.3rem) / 1.08 | section titles |
| `.card-title` | 1.2rem, 650 | card titles (features: up to 1.9rem, 700) |
| `.lede` | clamp(1.05rem, 1.6vw, 1.2rem) | the sentence under a title, max 38em |
| body | 1rem / 1.55 | |
| `.mono` / `.eyebrow` | 0.72–0.75rem | metadata; eyebrows uppercase, +0.06em |

Headlines are short, sentence case, and end in a period ("Five ways in.").
Headings use `text-wrap: balance`.

## 4. Color

Both themes are first-class. The preference is Light / System / Dark, stored in
`localStorage`, defaulting to System, and applied by an inline script in
`index.html` before first paint so there's no flash.

### Surfaces

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f6f4ef` | `#0f0f0f` | page |
| `--bg-alt` | `#efece5` | `#141414` | alternating sections, footer |
| `--surface` | `#ffffff` | `#171717` | cards, inputs, the chart surface |
| `--raised` | `#efece5` | `#222222` | tags, tracks, hover fills, inside cards |
| `--border` | `#e4e0d8` | `#2a2a2a` | every card and divider |
| `--border-strong` | `#8c8578` | `#6e6e6e` | dashed dropzone, hover borders: ≥3:1 for controls |

**Surface contrast.** The step from `--bg` to `--surface` is deliberately small
(about 1.1:1). Every surface edge therefore also carries a 1px `--border`; tone
alone never separates two planes. Cards never nest more than one level (a
`--raised` tag inside a `--surface` card is the limit).

### Text (WCAG contrast, measured)

| Token | Light | on bg / surface | Dark | on bg / surface |
|---|---|---|---|---|
| `--text` | `#1a1a1a` | 15.8 / 17.4 | `#f2f0eb` | 16.8 / 15.7 |
| `--text-2` | `#47443e` | 8.8 / 9.7 | `#c4c1ba` | 10.7 / 10.0 |
| `--muted` | `#69655c` | 5.3 / 5.8 | `#9c9890` | 6.7 / 6.2 |
| `--accent-text` | `#1d55cf` | ≥4.9 | `#8fb0fb` | ≥6.4 |

`--muted` is the floor for any text.

### Accent and status

- `--accent`: `#2160e8` light, `#6b98fa` dark. It's used for the active tab
  underline, focus rings, the "strong signal" dot, primary-button hover, the
  dropzone drag state and links. Primary buttons are **ink** (`--text`
  background) and turn accent on hover; text on accent is 5.4:1 (light) and
  6.8:1 (dark).
- Status pairs (`--good`, `--warn`, `--danger`, each with a `-soft` background)
  are reserved for states: *In your results*, *Not enough data*, errors.
  They're never used as decoration or as a chart series.

### Charts

Chart colors are CSS variables (`--viz-*`), so charts switch with the theme
without re-rendering. `viz/tokens.ts` only references them.

Validated with the dataviz skill's `validate_palette.js --pairs all`; every
check passes in both themes:

| Slot | Light (on `#ffffff`) | Dark (on `#171717`) |
|---|---|---|
| `s0` blue (emphasis) | `#2160e8` | `#4f86f7` |
| `s1` orange | `#e8590c` | `#ec7a3a` |
| `s2` teal | `#11916b` | `#21a9a9` |
| worst CVD ΔE | 9.8 | 14.4 |

- A single series with no singled-out mark is drawn in `--viz-neutral` (the
  muted ink). Blue goes on the mark the chart is about.
- Sequential: six discrete blue steps. Diverging: orange ↔ blue through a gray.
- Chart text is JetBrains Mono, in ink tokens, never in a series color.
- Change any `--viz-s*` hex and the validator must be re-run for that theme.

## 5. Shape and space

- Radius: 8px (buttons, tags), 12px (KPIs, alerts), 16px (cards), 20–24px (the
  dropzone and closer), pill for badges and chips.
- Container 1200px, 24px gutters. Sections are 56–104px tall, scaling with the
  viewport.
- Grids use `minmax(0, 1fr)` columns, so wide content (charts, posters) can
  never push a page sideways.
- Hit targets are at least 44px; the header's small button is 36px with a
  padded hit area.

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 120ms | hover/focus color and border changes |
| `--dur-enter` | 320ms | page enter |
| `--ease` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | the only curve |

1. A route change fades the page in from 6px below, once. Nothing else animates
   by itself.
2. Hover changes color and border only. No lifts, scaling or bounce.
3. The progress bar shows the real fraction of films looked up. The spinner is
   the only looping animation, and it exists only while work is happening.
4. Changing theme is instant; colors don't cross-fade.
5. `prefers-reduced-motion: reduce` turns off every animation and transition.

## 7. Checklist for any UI change

- [ ] Uses only tokens from §4; no new hex in components.
- [ ] Works in light **and** dark (check both before calling it done).
- [ ] Mona Sans and JetBrains Mono only, each in its own role.
- [ ] No horizontal scroll at 390px.
- [ ] Charts: palette re-validated if a `--viz-s*` value changed; no overlapping
      labels.
- [ ] Keyboard: visible focus ring, logical tab order, ≥44px targets.
- [ ] New results content goes in a tab or page, not onto the overview.
