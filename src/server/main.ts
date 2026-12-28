#!/usr/bin/env node
/**
 * Production server: the built web app from dist/web plus /api/films.
 *
 *   npm run build && npm start      (PORT defaults to 8080)
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { createFilmsHandler } from "./handler.ts";

const ROOT = path.resolve(process.env.FILMPRINT_WEB ?? "dist/web");
const PORT = Number(process.env.PORT ?? 8080);
const APP_ROUTES = /^\/(start|stats|privacy|you(\/[a-z-]+)?)?\/?$/;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const films = createFilmsHandler();

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname === "/api/films") return films(req, res);
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    return res.end();
  }

  // Resolve under ROOT and refuse anything that escapes it.
  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) {
    res.statusCode = 403;
    return res.end();
  }
  const isFile = await stat(file).then((s) => s.isFile(), () => false);
  if (!isFile) {
    file = path.join(ROOT, "index.html"); // single-page app
    // Mirror the routes in web/src/App.tsx so unknown paths are a real 404 (the app still renders its 404 page).
    if (!APP_ROUTES.test(url.pathname)) res.statusCode = 404;
  }

  try {
    const body = await readFile(file);
    res.setHeader("content-type", TYPES[path.extname(file)] ?? "application/octet-stream");
    // Vite fingerprints everything under assets/, so those can be cached forever.
    res.setHeader("cache-control", file.includes(`${path.sep}assets${path.sep}`) ? "public, max-age=31536000, immutable" : "no-cache");
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.statusCode = 404;
    res.end("Not found. Run `npm run build` first.");
  }
});

server.listen(PORT, () => console.log(`filmprint on http://localhost:${PORT}`));

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => {
    films.close();
    server.close(() => process.exit(0));
  });
}
