import test from "node:test";
import assert from "node:assert/strict";
import { buildContext, type StatContext } from "./context.ts";
import { emptyProfile } from "./profile.ts";
import { normalizeExport, filmKeyFromId } from "../hygiene/normalize.ts";
import type { JoinedFilm } from "../store/types.ts";
import { GATES } from "../hygiene/thresholds.ts";
import { monthlyBreakdown, wrapped, wrappedYears, PERSON_MIN_FILMS, WRAPPED_MIN_ENTRIES } from "./wrapped.ts";

/**
 * One diary entry per day from `start`, logged the day it was watched. The 1st of
 * each month is skipped: normalize treats it as a likely placeholder date.
 */
function ctxOf(n: number, start = "2024-01-02", rating = (i: number) => 3 + (i % 3) * 0.5): StatContext {
  const days: string[] = [];
  for (let t = Date.parse(start); days.length < n; t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (!d.endsWith("-01")) days.push(d);
  }
  const films = days.map((date, i) => ({ id: `f${i}`, name: `Film ${i}`, rating: rating(i), date }));
  const ratings = ["Date,Name,Year,Letterboxd URI,Rating", ...films.map((f) => `${f.date},${f.name},2020,https://boxd.it/${f.id},${f.rating}`)].join("\n");
  const diary = ["Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date",
    ...films.map((f, i) => `${f.date},${f.name},2020,https://boxd.it/d${i},${f.rating},No,,${f.date}`)].join("\n");
  const summary = normalizeExport({ ratings, diary });
  const joined = new Map<string, JoinedFilm>();
  films.forEach((f, i) =>
    joined.set(filmKeyFromId(f.id), {
      filmKey: filmKeyFromId(f.id), tmdbId: i, title: f.name, releaseDate: "2020-01-01", runtime: 100,
      originalLanguage: "en", voteAverage: 7, voteCount: 5000, collectionId: null, posterPath: null,
    }),
  );
  // Film 0..3 share a director; every film is a drama, every third also a comedy.
  const genres = new Map(films.map((_, i): [number, string[]] => [i, i % 3 === 0 ? ["Drama", "Comedy"] : ["Drama"]]));
  const crew = new Map(films.map((_, i): [number, { id: number; name: string; job: string }[]] => [i, [{ id: i < 4 ? 1 : 100 + i, name: i < 4 ? "Ana" : `D${i}`, job: "Director" }]]));
  return buildContext({ summary, profile: { ...emptyProfile(), nRated: n }, joined, genres, crew });
}

test("monthly breakdown is withheld below the clean-dated gate", () => {
  const m = monthlyBreakdown(ctxOf(GATES.cleanDated - 1));
  assert.deepEqual(m, { ok: false, need: GATES.cleanDated, have: GATES.cleanDated - 1 });
});

test("monthly breakdown counts, sums runtime and gates the mean per month", () => {
  const m = monthlyBreakdown(ctxOf(120));
  assert.ok(m.ok);
  assert.equal(m.entries, 120);
  assert.equal(m.months.reduce((a, x) => a + x.entries, 0), 120);
  const jan = m.months[0]!;
  assert.equal(jan.key, "2024-01");
  assert.equal(jan.entries, 30); // Jan 2..31
  assert.equal(jan.minutes, 3000);
  assert.equal(jan.topGenre, "Drama");
  assert.equal(jan.standout?.rating, 4);
  assert.ok(jan.mean != null);
  // The last month holds only the tail and is too thin to average.
  const last = m.months.at(-1)!;
  if (last.rated < GATES.subgroupMean) assert.equal(last.mean, null);
});

test("wrapped years need enough entries in the calendar year", () => {
  const c = ctxOf(WRAPPED_MIN_ENTRIES + 12, "2023-12-20");
  // 12 entries in 2023, 30 in 2024.
  assert.deepEqual(wrappedYears(c).map((y) => y.year), [2024]);
});

test("wrapped summarises one year", () => {
  const w = wrapped(ctxOf(120), 2024);
  assert.equal(w.entries, 120);
  assert.equal(w.minutes, 12000);
  assert.equal(w.perMonth.reduce((a, b) => a + b, 0), 120);
  assert.equal(w.busiestMonth, 0); // Jan 30, Feb 28, Mar 30: the earliest of a tie wins
  assert.equal(w.genres[0]!.name, "Drama");
  assert.equal(w.director?.name, "Ana");
  assert.ok(w.director!.n >= PERSON_MIN_FILMS);
  assert.deepEqual(w.director!.films, ["Film 0", "Film 1", "Film 2", "Film 3"]);
  assert.equal(w.histogram.reduce((a, b) => a + b, 0), 120);
  assert.equal(w.top?.rating, 4);
  assert.ok(w.personality, "120 ratings clear the distribution gate");
});

test("wrapped drops the director when nobody reaches the minimum", () => {
  const w = wrapped(ctxOf(2), 2024);
  assert.equal(w.director, null);
  assert.equal(w.personality, null);
});
