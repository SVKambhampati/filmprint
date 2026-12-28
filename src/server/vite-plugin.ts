/**
 * Dev-time transport for the lookup handler, so the browser app talks to a real
 * endpoint during development instead of a static file.
 */
import type { Plugin } from "vite";
import { createFilmsHandler } from "./handler.ts";

export function filmprintApi(dbPath = process.env.FILMPRINT_DB ?? "data/filmprint.db"): Plugin {
  let handler: ReturnType<typeof createFilmsHandler> | null = null;
  return {
    name: "filmprint-api",
    configureServer(server) {
      handler = createFilmsHandler(dbPath, (m) => server.config.logger.error(m));
      server.middlewares.use("/api/films", (req, res) => void handler!(req, res));
    },
    closeBundle() {
      handler?.close();
      handler = null;
    },
  };
}
