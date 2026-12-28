import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createFilmsHandler } from "./handler.ts";

/** A fake TMDB that knows one film in one collection, and counts calls. */
function fakeTmdb() {
  const calls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (url.hostname !== "api.themoviedb.org") return realFetch(input, init);
    calls.push(url.pathname);
    const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { "content-type": "application/json" } });
    if (url.pathname === "/3/search/movie") {
      return json({
        results: url.searchParams.get("query") === "Dune"
          ? [{ id: 438631, title: "Dune", original_title: "Dune", release_date: "2021-09-15", vote_count: 12000, popularity: 90 }]
          : [],
      });
    }
    if (url.pathname === "/3/movie/438631") {
      return json({
        id: 438631, title: "Dune", release_date: "2021-09-15", runtime: 155, original_language: "en",
        belongs_to_collection: { id: 726871, name: "Dune Collection" },
        genres: [{ name: "Science Fiction" }], production_countries: [{ iso_3166_1: "US" }],
        vote_average: 7.8, vote_count: 12000,
        credits: { cast: [{ id: 1, name: "Timothée Chalamet", order: 0 }], crew: [{ id: 2, name: "Denis Villeneuve", job: "Director" }] },
        keywords: { keywords: [{ name: "desert" }] },
      });
    }
    if (url.pathname === "/3/collection/726871") {
      return json({ id: 726871, name: "Dune Collection", parts: [{ id: 438631, title: "Dune", release_date: "2021-09-15" }] });
    }
    return new Response("{}", { status: 404 });
  }) as typeof fetch;
  return { calls, restore: () => (globalThis.fetch = realFetch) };
}

test("unknown films are resolved live, then served from the store with no API calls", async (t) => {
  process.env.TMDB_API_KEY = "test-key";
  process.env.TMDB_RPS = "1000";
  const tmdb = fakeTmdb();
  const handler = createFilmsHandler(":memory:", () => {});
  const server = createServer((req, res) => void handler(req, res)).listen(0);
  t.after(() => {
    tmdb.restore();
    server.close();
    handler.close();
  });
  const { port } = server.address() as AddressInfo;

  const post = (body: unknown) =>
    fetch(`http://127.0.0.1:${port}/api/films`, { method: "POST", body: JSON.stringify(body) });
  const body = {
    filmKeys: ["boxd:aaaa", "boxd:bbbb"],
    titles: { "boxd:aaaa": ["Dune", 2021], "boxd:bbbb": ["Some TV Show", 2019] },
  };

  const first = await (await post(body)).json();
  assert.equal(first.films.length, 1);
  assert.equal(first.films[0].tmdbId, 438631);
  assert.deepEqual(first.unresolved, ["boxd:bbbb"]);
  assert.equal(first.collectionNames["726871"], "Dune Collection");
  assert.equal(first.crew["438631"][0].name, "Denis Villeneuve");

  const callsAfterFirst = tmdb.calls.length;
  const second = await (await post(body)).json();
  assert.equal(second.films.length, 1);
  assert.equal(tmdb.calls.length, callsAfterFirst, "repeat upload must cost zero TMDB calls");

  assert.equal((await post({ filmKeys: "nope" })).status, 400);
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/films`)).status, 405);
});
