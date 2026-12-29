/**
 * The two calendar views: "Month by month" and the year-in-review "Wrapped".
 *
 * Both are descriptive (counts, hours, favourites), not inferential, so they skip
 * the registry and its significance machinery. They still obey the same gates:
 * only clean-dated diary entries count, since a backfiller's placeholder dates
 * would pile a whole library into one fake month.
 */
import { GATES } from "../hygiene/thresholds.ts";
import type { DiaryEntry } from "../hygiene/normalize.ts";
import { expectedRating } from "./calibration.ts";
import type { StatContext } from "./context.ts";
import { MIN_VOTE_COUNT } from "./calibration.ts";
import { mean, quantile } from "./primitives.ts";

/** A diary entry joined to its film, with a usable watched date. */
type Dated = { e: DiaryEntry & { watchedDate: string }; tmdbId: number | null; minutes: number };

/** Clean-dated entries needed in a calendar year before it gets a Wrapped. */
export const WRAPPED_MIN_ENTRIES = 30;
/** Films a director or actor needs in one year to be "most watched". */
export const PERSON_MIN_FILMS = 3;

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function dated(ctx: StatContext): Dated[] {
  const out: Dated[] = [];
  for (const e of ctx.summary.diary) {
    if (!e.cleanDated || !e.watchedDate) continue;
    const film = ctx.joined.get(e.filmKey);
    out.push({ e: e as Dated["e"], tmdbId: film?.tmdbId ?? null, minutes: film?.runtime ?? 0 });
  }
  return out;
}

/** Most frequent value, ties broken by first appearance. */
function topCounts(values: Iterable<string>): { name: string; n: number }[] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
}

function genresOf(ctx: StatContext, rows: Dated[]): { name: string; n: number }[] {
  return topCounts(rows.flatMap((r) => (r.tmdbId == null ? [] : (ctx.genres.get(r.tmdbId) ?? []))));
}

/** The best-rated entry; on a tie, the earliest watched. */
function standout(rows: Dated[]): { name: string; rating: number; filmKey: string } | null {
  let best: Dated | null = null;
  for (const r of rows) {
    if (r.e.rating == null) continue;
    if (!best || r.e.rating > best.e.rating!) best = r;
  }
  return best ? { name: best.e.name, rating: best.e.rating!, filmKey: best.e.filmKey } : null;
}

export type MonthRow = {
  /** "2024-07" */
  key: string;
  year: number;
  month: number;
  entries: number;
  minutes: number;
  /** Only when the month has GATES.subgroupMean rated entries. */
  mean: number | null;
  rated: number;
  /** Name-only facts, shown from GATES.subgroupName entries. */
  topGenre: string | null;
  standout: { name: string; rating: number } | null;
};

export type Monthly = { ok: true; months: MonthRow[]; entries: number } | { ok: false; need: number; have: number };

export function monthlyBreakdown(ctx: StatContext): Monthly {
  const rows = dated(ctx);
  if (rows.length < GATES.cleanDated) return { ok: false, need: GATES.cleanDated, have: rows.length };

  const byMonth = new Map<string, Dated[]>();
  for (const r of rows) {
    const key = r.e.watchedDate.slice(0, 7);
    byMonth.set(key, [...(byMonth.get(key) ?? []), r]);
  }
  const months = [...byMonth]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]): MonthRow => {
      const ratings = list.flatMap((r) => (r.e.rating == null ? [] : [r.e.rating]));
      const named = list.length >= GATES.subgroupName;
      const best = named ? standout(list) : null;
      return {
        key,
        year: Number(key.slice(0, 4)),
        month: Number(key.slice(5, 7)) - 1,
        entries: list.length,
        minutes: list.reduce((a, r) => a + r.minutes, 0),
        mean: ratings.length >= GATES.subgroupMean ? mean(ratings) : null,
        rated: ratings.length,
        topGenre: named ? (genresOf(ctx, list)[0]?.name ?? null) : null,
        standout: best ? { name: best.name, rating: best.rating } : null,
      };
    });
  return { ok: true, months, entries: rows.length };
}

/** Calendar years with enough clean-dated entries for a Wrapped, newest first. */
export function wrappedYears(ctx: StatContext): { year: number; entries: number }[] {
  return topCounts(dated(ctx).map((r) => r.e.watchedDate.slice(0, 4)))
    .map(({ name, n }) => ({ year: Number(name), entries: n }))
    .filter((y) => y.entries >= WRAPPED_MIN_ENTRIES)
    .sort((a, b) => b.year - a.year);
}

export type Personality = { label: string; line: string };
/** A director or actor, with the titles of their films you logged that year. */
export type Person = { name: string; n: number; films: string[] };

export type Wrapped = {
  year: number;
  entries: number;
  distinctFilms: number;
  rewatches: number;
  minutes: number;
  /** Entries per calendar month, Jan..Dec. */
  perMonth: number[];
  busiestMonth: number;
  genres: { name: string; n: number }[];
  director: Person | null;
  actor: Person | null;
  top: { name: string; rating: number; filmKey: string } | null;
  fiveStars: number;
  /** Rated entries per half-star step, 0.5..5 (index 0 = half a star). */
  histogram: number[];
  mean: number | null;
  personality: Personality | null;
};

export function wrapped(ctx: StatContext, year: number): Wrapped {
  const rows = dated(ctx).filter((r) => r.e.watchedDate.startsWith(`${year}-`));
  const perMonth = Array.from({ length: 12 }, () => 0);
  for (const r of rows) perMonth[Number(r.e.watchedDate.slice(5, 7)) - 1]!++;

  const person = (pick: (id: number) => string[]): Person | null => {
    // Distinct films, so a rewatch doesn't double a director's count.
    const seen = new Set<number>();
    const films = new Map<string, string[]>();
    for (const r of rows) {
      if (r.tmdbId == null || seen.has(r.tmdbId)) continue;
      seen.add(r.tmdbId);
      for (const name of new Set(pick(r.tmdbId))) films.set(name, [...(films.get(name) ?? []), r.e.name]);
    }
    const top = topCounts([...films].flatMap(([name, list]) => list.map(() => name)))[0];
    return top && top.n >= PERSON_MIN_FILMS ? { ...top, films: films.get(top.name)! } : null;
  };

  const ratings = rows.flatMap((r) => (r.e.rating == null ? [] : [r.e.rating]));
  const histogram = Array.from({ length: 10 }, () => 0);
  for (const x of ratings) histogram[Math.round(x * 2) - 1]!++;

  return {
    year,
    entries: rows.length,
    distinctFilms: new Set(rows.map((r) => r.e.filmKey)).size,
    rewatches: rows.filter((r) => r.e.rewatch).length,
    minutes: rows.reduce((a, r) => a + r.minutes, 0),
    perMonth,
    busiestMonth: perMonth.indexOf(Math.max(...perMonth)),
    genres: genresOf(ctx, rows).slice(0, 5),
    director: person((id) => (ctx.crew.get(id) ?? []).filter((c) => c.job === "Director").map((c) => c.name)),
    // Top-billed only: a bit part in five films isn't "your actor".
    actor: person((id) => (ctx.cast.get(id) ?? []).filter((c) => c.order <= 3).map((c) => c.name)),
    top: standout(rows),
    fiveStars: ratings.filter((x) => x === 5).length,
    histogram,
    mean: ratings.length > 0 ? mean(ratings) : null,
    personality: personalityOf(ctx, rows, ratings),
  };
}

/**
 * A one-label summary of how the year was rated. Each label needs the same sample
 * the matching stat needs: the crowd comparison needs GATES.crowdComparison films,
 * a read of the scale needs GATES.ratingDistribution ratings.
 */
function personalityOf(ctx: StatContext, rows: Dated[], ratings: number[]): Personality | null {
  if (ratings.length < GATES.ratingDistribution) return null;
  const m = mean(ratings);
  const gaps: number[] = [];
  for (const r of rows) {
    const film = r.e.rating == null ? undefined : ctx.joined.get(r.e.filmKey);
    if (film && film.voteCount >= MIN_VOTE_COUNT) gaps.push(r.e.rating! - expectedRating(film.voteAverage));
  }
  const stars = (x: number) => `${Math.abs(x).toFixed(1)}★`;
  if (gaps.length >= GATES.crowdComparison) {
    const gap = mean(gaps);
    if (gap <= -0.3) return { label: "The tough grader", line: `Average ${m.toFixed(1)}★, ${stars(gap)} under the crowd on the same films.` };
    if (gap >= 0.3) return { label: "The soft touch", line: `Average ${m.toFixed(1)}★, ${stars(gap)} over the crowd on the same films.` };
  }
  const sd = Math.sqrt(mean(ratings.map((x) => (x - m) ** 2)));
  if (sd < 0.6) return { label: "The steady hand", line: `Average ${m.toFixed(1)}★, and you rarely strayed far from it.` };
  if (sd > 1.1) return { label: "All or nothing", line: `Average ${m.toFixed(1)}★, with ratings flung to both ends of the scale.` };
  const range = `most of your ratings sat between ${quantile(ratings, 0.1)}★ and ${quantile(ratings, 0.9)}★`;
  if (m >= 3.75) return { label: "The enthusiast", line: `Average ${m.toFixed(1)}★; ${range}.` };
  if (m <= 2.75) return { label: "The skeptic", line: `Average ${m.toFixed(1)}★; ${range}.` };
  return { label: "The fair judge", line: `Average ${m.toFixed(1)}★; ${range}.` };
}
