/**
 * The whole client-side pipeline: files in, a page's worth of data out.
 *
 * Everything here runs in the tab. The only thing that reaches a server is the
 * list of film identifiers, so metadata can be looked up — never a rating, never
 * a date, never a review. That is what makes the privacy claim true rather than
 * aspirational.
 */
import { unzipSync, strFromU8 } from "fflate";
import { normalizeExport, allFilms, type ExportSummary, type FilmRef } from "../../../src/hygiene/normalize.ts";
import { buildProfile } from "../../../src/stats/profile.ts";
import { buildContext, type StatContext } from "../../../src/stats/context.ts";
import { composePage, type Page } from "../../../src/stats/compose.ts";
import type { MetadataPayload, JoinedFilm } from "../../../src/store/types.ts";
import type { SampleProfile } from "../../../src/stats/registry.ts";

export type ExportFiles = Partial<Record<"diary" | "ratings" | "watched" | "watchlist" | "reviews", string>>;

const WANTED = ["diary", "ratings", "watched", "watchlist", "reviews"] as const;
const isWanted = (stem: string): stem is keyof ExportFiles => (WANTED as readonly string[]).includes(stem);
/** Folders the export uses for removed or unrelated content; never read them. */
const SKIP = /(^|\/)(deleted|orphaned|lists|likes)\//i;

/**
 * Pull the CSVs we care about out of a Letterboxd export zip.
 *
 * Only root-level files are read. The export segregates removed content into
 * `deleted/` and `orphaned/` subdirectories, and reading those would resurrect
 * films the user deleted on purpose.
 */
export function filesFromZip(bytes: Uint8Array): ExportFiles {
  const out: ExportFiles = {};
  for (const [name, data] of Object.entries(unzipSync(bytes))) {
    if (SKIP.test(name)) continue;
    const base = name.split("/").pop() ?? "";
    const stem = base.replace(/\.csv$/i, "").toLowerCase();
    if (isWanted(stem)) out[stem] = strFromU8(data);
  }
  return out;
}

/** Read loose CSVs or an unzipped export folder (same subfolder rules as the zip). */
export async function filesFromList(files: File[]): Promise<ExportFiles> {
  const out: ExportFiles = {};
  for (const f of files) {
    if (SKIP.test(f.webkitRelativePath || "")) continue;
    const stem = f.name.replace(/\.csv$/i, "").toLowerCase();
    if (isWanted(stem)) out[stem] = await f.text();
  }
  return out;
}

/**
 * Files from a drag-and-drop, opening any dropped folders.
 * The entries must be taken synchronously inside the drop handler, so call this
 * before any await.
 */
export function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  const entries = [...dt.items].map((i) => i.webkitGetAsEntry?.()).filter((e): e is FileSystemEntry => !!e);
  if (entries.length === 0) return Promise.resolve([...dt.files]);
  const walk = async (entry: FileSystemEntry): Promise<File[]> => {
    if (entry.isFile) {
      return [await new Promise<File>((ok, fail) => (entry as FileSystemFileEntry).file(ok, fail))];
    }
    if (SKIP.test(entry.fullPath + "/")) return [];
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const all: FileSystemEntry[] = [];
    // readEntries hands back one batch at a time; an empty batch means done.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((ok, fail) => reader.readEntries(ok, fail));
      if (batch.length === 0) break;
      all.push(...batch);
    }
    return (await Promise.all(all.map(walk))).flat();
  };
  return Promise.all(entries.map(walk)).then((lists) => lists.flat());
}

export async function readDrop(files: File[]): Promise<ExportFiles> {
  const zip = files.find((f) => f.name.toLowerCase().endsWith(".zip"));
  if (zip) return filesFromZip(new Uint8Array(await zip.arrayBuffer()));
  return filesFromList(files);
}

/** Turn the wire payload into the Maps the stats layer expects. */
function toMaps(payload: MetadataPayload) {
  const numKeyed = <V,>(rec: Record<string, V>): Map<number, V> =>
    new Map(Object.entries(rec).map(([k, v]) => [Number(k), v]));
  return {
    genres: numKeyed(payload.genres),
    crew: numKeyed(payload.crew),
    cast: numKeyed(payload.cast),
    keywords: numKeyed(payload.keywords),
    countries: numKeyed(payload.countries),
    collectionParts: numKeyed(payload.collectionParts),
    collectionNames: new Map(Object.entries(payload.collectionNames).map(([k, v]) => [Number(k), v])),
  };
}

export type Analysis = {
  summary: ExportSummary;
  profile: SampleProfile;
  page: Page;
  /** Kept for the calendar views (src/stats/wrapped.ts), which read the joined films directly. */
  ctx: StatContext;
  matched: number;
  requested: number;
};

export type LookupFn = (films: FilmRef[], onProgress?: (done: number, total: number) => void) => Promise<MetadataPayload>;

/** Films per request. Small enough that a first-time lookup reports progress often. */
const CHUNK = 150;

/**
 * The real lookup: POST film identifiers and titles, get metadata back.
 *
 * The request body contains film keys and their (title, year) — no ratings, no
 * dates, no reviews. Those never leave the tab, which is what makes the claim on
 * the front page true rather than decorative.
 */
export const httpLookup: LookupFn = async (films, onProgress) => {
  const merged: MetadataPayload = {
    films: [], genres: {}, crew: {}, cast: {}, keywords: {}, countries: {},
    collectionParts: {}, collectionNames: {}, unresolved: [],
  };
  for (let i = 0; i < films.length; i += CHUNK) {
    onProgress?.(i, films.length);
    const chunk = films.slice(i, i + CHUNK);
    const res = await fetch("/api/films", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filmKeys: chunk.map((f) => f.key),
        titles: Object.fromEntries(chunk.map((f) => [f.key, [f.name, f.year]])),
      }),
    });
    if (!res.ok) {
      const detail = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(detail?.error ?? `Could not look up your films (${res.status}).`);
    }
    const p = (await res.json()) as MetadataPayload;
    merged.films.push(...p.films);
    merged.unresolved.push(...p.unresolved);
    for (const k of ["genres", "crew", "cast", "keywords", "countries", "collectionParts", "collectionNames"] as const) {
      Object.assign(merged[k], p[k]);
    }
  }
  onProgress?.(films.length, films.length);
  return merged;
};

/** Static-file fallback, for working on the layout without the API running. */
export const fixtureLookup: LookupFn = async () => {
  const res = await fetch("/payload.json");
  if (!res.ok) throw new Error(`Could not load film metadata (${res.status}).`);
  return (await res.json()) as MetadataPayload;
};

export async function analyze(
  files: ExportFiles,
  onProgress?: (done: number, total: number) => void,
  lookup: LookupFn = httpLookup,
): Promise<Analysis> {
  // Step 1 (in the browser): parse and clean the CSVs. See src/hygiene/normalize.ts.
  const summary = normalizeExport(files);
  const refs = [...allFilms(summary).values()];
  const filmKeys = refs.map((f) => f.key);
  if (filmKeys.length === 0) {
    throw new Error("No films found. A Letterboxd export should contain ratings.csv or watched.csv.");
  }

  // Step 2 (the only network call): send film keys + titles, get metadata back.
  // This is where the privacy promise is kept: `refs` holds no ratings or dates.
  const payload = await lookup(refs, onProgress);
  const maps = toMaps(payload);

  // Restrict to films this library actually references, in case the lookup
  // returned a superset.
  const wanted = new Set(filmKeys);
  const joined = new Map<string, JoinedFilm>(
    payload.films.filter((f) => wanted.has(f.filmKey)).map((f) => [f.filmKey, f]),
  );

  if (joined.size === 0) {
    throw new Error("We couldn't match any of your films to film metadata right now. Please try again in a minute.");
  }

  // Step 3 (back in the browser): measure what this user's data can support...
  const profile = buildProfile(summary, { joined });
  // ...build the shared input every stat reads (src/stats/context.ts)...
  const ctx = buildContext({ summary, profile, joined, ...maps });
  // ...then run every eligible stat and order the results into a page (src/stats/compose.ts).

  return { summary, profile, page: composePage(ctx, profile), ctx, matched: joined.size, requested: filmKeys.length };
}
