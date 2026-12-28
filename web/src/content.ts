/**
 * Site copy that the stats layer doesn't own: category names, and a one-line
 * description of each stat for the catalog. The registry stays the source of
 * truth for names, gates and status.
 */
import { STATS, type StatCategory, type StatDefinition } from "../../src/stats/registry.ts";

export const CATEGORIES: { id: StatCategory; slug: string; label: string; blurb: string }[] = [
  { id: "taste", slug: "taste", label: "Taste", blurb: "What your ratings reward: genres, eras, languages, the people behind the camera." },
  { id: "rating-behaviour", slug: "rating", label: "Rating habits", blurb: "How you use the scale itself, and the habits hiding in it." },
  { id: "crowd", slug: "crowd", label: "You vs. the crowd", blurb: "Where you agree with everyone else, and where you don't." },
  { id: "behaviour", slug: "habits", label: "Watching habits", blurb: "When you watch, how fast you log, what you come back to." },
  { id: "discovery", slug: "discovery", label: "Discovery", blurb: "What you found, what you dropped, and what opened a door." },
];

export const categoryOf = (id: StatCategory) => CATEGORIES.find((c) => c.id === id)!;
export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);

export const BLURBS: Record<string, string> = {
  "harshness-split": "Whether you rate below the crowd, rank films in a different order, or both.",
  "taste-crystallization": "The release years you rate highest: the era your taste formed around.",
  "watchlist-graveyard": "The released films that have sat on your watchlist longest.",
  "invisible-signature": "The below-the-line crew and recurring themes you respond to without noticing.",
  "scale-collapse": "How much of the five-star scale you actually use.",
  "taste-radius": "How many languages, countries and decades your taste really spans.",
  "abandoned-discovery": "Directors who made a film you loved, and whom you never watched again.",
  "one-and-done": "Directors you sample once and drop.",
  "the-45-barrier": "What a five-star film has that a four-and-a-half doesn't.",
  "rewatch-delta": "Whether films go up or down for you the second time.",
  "comfort-object": "Your most-rewatched film, and how what you rewatch differs from what you seek out.",
  "ip-share": "How much of your watching is sequels, franchises and adaptations, year by year.",
  "bulk-log-confession": "Days you logged more film than a day can hold.",
  "genre-conviction": "Genres you rate consistently, and genres that are a coin flip.",
  "log-lag": "Whether you log the films you love faster than the rest.",
  "obscurity-ledger": "Your highest-rated films that hardly anyone has seen.",
  "zeitgeist-lag": "Whether you watch new releases in opening week or years later.",
  "runtime-prestige": "Whether longer films get better ratings from you.",
  "review-asymmetry": "Which films move you to write a review.",
  "language-entry-points": "The film that started your run in each language.",
  "drought-and-binge": "The rhythm of your logging: steady, or feast and famine.",
  "popularity-correlation": "Whether your ratings track how widely a film has been seen.",
  "studio-capture": "The studio or distributor most of your favourites come from.",
  "private-vocabulary": "The tags you use that nobody else does.",
  "half-star-tell": "Where on the scale you reach for half stars, and where you never do.",
  "cast-blindspot": "The actor you keep watching but rarely rate highly.",
  "completionist-index": "For every franchise you started, how much of it you actually finished.",
  "rating-seasonality": "The months you rate generously, and the months you don't.",
};

/** Human wording for a stat's minimum sample, e.g. "150 rated films". */
const METRIC_LABELS: Record<string, string> = {
  nRated: "rated films",
  nWatched: "watched films",
  nDiary: "diary entries",
  nCleanDated: "reliably dated diary entries",
  nWatchlist: "watchlist films",
  nWatchlistReleased: "released watchlist films",
  nRewatchEntries: "logged rewatches",
  nPairedRewatch: "films watched and rewatched",
  nReviews: "reviews",
  nTaggedEntries: "tagged entries",
  nRatedWithCrowd: "rated films with enough crowd votes",
  nDistinctFilms: "distinct films",
  nYearsWithData: "years of diary data",
  nCollectionsEntered: "franchises started",
};
export const metricLabel = (m: string) => METRIC_LABELS[m] ?? m;

export const needs = (def: StatDefinition) =>
  def.requires.map((r) => `${r.min.toLocaleString()} ${metricLabel(r.metric)}`).join(" and ");

export { STATS };
