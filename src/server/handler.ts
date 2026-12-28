/**
 * HTTP transport for /api/films, shared by the Vite dev server and the production
 * server so both exercise the same wire format and error paths.
 *
 * Films the store has never seen are resolved against TMDB on the spot, cache-first,
 * so the store keeps compounding: the first user to upload a film pays for it and
 * everyone after gets a hit. Without a TMDB key it serves the store as-is.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Store } from "../store/db.ts";
import { TmdbClient, mapLimit } from "../tmdb/client.ts";
import { emptyStats, fetchCollection, resolveOne } from "../generator/resolve.ts";
import { BadRequest, etagFor, lookupPayload, parseRequest, type LookupRequest } from "./lookup.ts";

/** Request bodies are film keys and titles; 4 MB covers MAX_KEYS comfortably. */
const MAX_BODY = 4 * 1024 * 1024;

export type FilmsHandler = ((req: IncomingMessage, res: ServerResponse) => Promise<void>) & { close(): void };

export function createFilmsHandler(
  dbPath = process.env.FILMPRINT_DB ?? "data/filmprint.db",
  log: (msg: string) => void = console.error,
): FilmsHandler {
  let store: Store | null = null;
  let client: TmdbClient | null | undefined;

  const getStore = () => {
    if (!store) {
      if (dbPath !== ":memory:") mkdirSync(path.dirname(dbPath), { recursive: true });
      store = new Store(dbPath);
    }
    return store;
  };

  const getClient = () => {
    if (client !== undefined) return client;
    try {
      process.loadEnvFile();
    } catch {
      // no .env file; fall back to the real environment
    }
    const key = process.env.TMDB_API_KEY ?? "";
    client = key ? new TmdbClient(key, Number(process.env.TMDB_RPS ?? 20)) : null;
    if (!client) log("[filmprint-api] TMDB_API_KEY not set: serving only films already in the store.");
    return client;
  };

  const handler = (async (req, res) => {
    const send = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(body));
    };

    if (req.method !== "POST") return send(405, { error: "POST only" });

    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const c of req) {
        size += (c as Buffer).length;
        if (size > MAX_BODY) throw new BadRequest("Request too large.");
        chunks.push(c as Buffer);
      }
      let body: unknown;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      } catch {
        throw new BadRequest("Body was not valid JSON.");
      }
      const request = parseRequest(body);
      const s = getStore();

      await resolveMissing(s, getClient(), request, log);

      // Stamp after resolving, so a response's etag reflects what it actually contains.
      const etag = etagFor(request.filmKeys, String(s.stats().films));
      if (req.headers["if-none-match"] === etag) {
        res.statusCode = 304;
        res.end();
        return;
      }

      res.setHeader("etag", etag);
      // Private because the key set identifies a library.
      res.setHeader("cache-control", "private, max-age=86400");
      send(200, lookupPayload(s, request.filmKeys));
    } catch (err) {
      if (err instanceof BadRequest) return send(400, { error: err.message });
      log(`[filmprint-api] ${(err as Error).stack ?? err}`);
      send(500, { error: "Lookup failed." });
    }
  }) as FilmsHandler;

  handler.close = () => {
    store?.close();
    store = null;
  };
  return handler;
}

/** Resolve and fetch any requested film (and its collection) the store lacks. */
async function resolveMissing(
  store: Store,
  client: TmdbClient | null,
  { filmKeys, titles }: LookupRequest,
  log: (msg: string) => void,
): Promise<void> {
  if (!client) return;

  const todo = filmKeys.flatMap((filmKey) => {
    const hit = store.lookupFilm(filmKey);
    // A recorded miss stays a miss (resolveOne enforces that too); a resolved id
    // whose metadata is absent still needs fetching.
    if (hit && (hit.tmdbId == null || store.hasFilm(hit.tmdbId))) return [];
    const t = titles[filmKey];
    return t ? [{ filmKey, name: t.name, year: t.year }] : [];
  });
  if (todo.length === 0) return;

  const stats = emptyStats();
  await mapLimit(todo, 12, (input) => resolveOne(input, client, store, stats));
  if (stats.errors.length > 0) log(`[filmprint-api] ${stats.errors.length} films failed to resolve, e.g. ${stats.errors[0]!.message}`);

  const collectionIds = [
    ...new Set(
      [...store.joinedFilms(filmKeys).values()]
        .map((f) => f.collectionId)
        .filter((id): id is number => id != null && !store.hasCollection(id)),
    ),
  ];
  await mapLimit(collectionIds, 8, (id) => fetchCollection(id, client, store).catch(() => undefined));
}
