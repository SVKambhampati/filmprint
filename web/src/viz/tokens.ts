/**
 * Chart tokens. Every value is a CSS variable defined per theme in styles.css, so
 * charts follow light/dark without re-rendering (SVG presentation attributes
 * resolve var() in every current engine).
 *
 * The categorical slots are VALIDATED per theme, not chosen by eye
 * (dataviz validate_palette.js, --pairs all):
 *   light  "#00806a,#c2571b,#5b5fc7" on #f3f7f5 → all pass; worst CVD ΔE 9.7
 *   dark   "#2db08f,#de7a42,#8f93f0" on #0c1615 → all pass; worst CVD ΔE 10.6
 * Change a hex in styles.css and the validator must be re-run. See DESIGN.md §4.
 */

const v = (name: string) => `var(--viz-${name})`;

export const VIZ = {
  surface: v("surface"),
  ink: v("ink"),
  inkSecondary: v("ink-2"),
  inkMuted: v("ink-3"),
  grid: v("grid"),
  axis: v("axis"),

  /** Categorical slots, in fixed order: teal, burnt orange, periwinkle. Never cycled. */
  series: [v("s0"), v("s1"), v("s2")] as const,

  /** Diverging: orange/teal poles through a neutral midpoint. */
  diverging: { positive: v("s1"), midpoint: v("mid"), negative: v("s0") },

  /** Sequential teal, low→high, in discrete steps. */
  sequential: [v("q0"), v("q1"), v("q2"), v("q3"), v("q4"), v("q5")] as const,

  /** A single series where no mark is singled out. */
  neutral: v("neutral"),

  /** De-emphasised mark, for context data that is not the point of the chart. */
  ghost: v("ghost"),
} as const;

/** Mark specs from the method — fixed across every chart here. */
export const MARK = {
  barMaxThickness: 24,
  barRadius: 4,
  lineWidth: 2,
  markerRadius: 4.5,
  /** Ring and gap are drawn in the surface colour, never as a stroke on the mark. */
  surfaceRing: 2,
  surfaceGap: 2,
  areaOpacity: 0.1,
} as const;

/** Pick a sequential step for a 0..1 magnitude. */
export function seqStep(t: number): string {
  const steps = VIZ.sequential;
  if (!Number.isFinite(t)) return VIZ.ghost;
  const i = Math.min(steps.length - 1, Math.max(0, Math.round(t * (steps.length - 1))));
  return steps[i]!;
}

/** Compact number formatting for labels: 1,284 / 12.9K / 1.2M. */
export function compact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
}
