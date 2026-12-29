/**
 * Browser entry point.
 *
 * filmprint reads a Letterboxd export and turns it into ~28 statistical findings
 * about someone's film taste. The analysis runs entirely in the browser. Only film titles go to our server (to look up metadata like
 * genre and runtime); ratings, dates and reviews never leave this tab.
 *
 * Two halves of the codebase:
 *   web/  React UI (pages, charts, styles), built by Vite
 *   src/  everything else: CSV cleanup, TMDB matching, the SQLite cache, the stats
 *         maths and the tiny Node server. The browser imports src/ code directly,
 *         so the same stats run in the tab and in the CLI tools.
 */
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
// Self-hosted on purpose: a font CDN request would leak visitors to a third party
// on a page that promises nothing leaves the browser but film titles.
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/anton/400.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<App />);
