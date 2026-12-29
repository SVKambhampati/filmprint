/**
 * The app shell. Three jobs:
 *   1. Routing: picks a page from the URL (see router.tsx; no React Router).
 *   2. Holding the results: `analysis` lives only in React state, in memory. Reload
 *      the tab and it is gone. That is deliberate; nothing about a user's ratings
 *      is ever saved, not even in localStorage.
 *   3. The upload flow: `upload()` reads the files, `runFiles()` runs the whole
 *      pipeline (lib/analyze.ts) while updating a progress bar, then goes to /you.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { analyze, readDrop, type Analysis, type ExportFiles } from "./lib/analyze.ts";
import { Link, navigate, useLocation } from "./router.tsx";
import { ThemeToggle } from "./theme.tsx";
import { Tabs } from "./components/Tabs.tsx";
import { Home } from "./pages/Home.tsx";
import { Start } from "./pages/Start.tsx";
import { Catalog } from "./pages/Catalog.tsx";
import { Results } from "./pages/Results.tsx";
import { Privacy } from "./pages/Privacy.tsx";
import { Wrapped } from "./components/Wrapped.tsx";

/** What the upload page shows: nothing yet, a progress bar, or an error. */
export type RunState =
  | { kind: "idle" }
  | { kind: "working"; note: string; pct?: number }
  | { kind: "error"; message: string };

const TITLES: Record<string, string> = {
  "/": "filmprint: see what your films say about you",
  "/start": "Upload your export · filmprint",
  "/stats": "The stats · filmprint",
  "/privacy": "Privacy · filmprint",
};

export function App() {
  const { path, query } = useLocation();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [run, setRun] = useState<RunState>({ kind: "idle" });

  const runFiles = useCallback(async (parsed: ExportFiles) => {
    // New films are fetched from TMDB on first sight, so a large first upload can
    // take a minute or two; the bar shows the real fraction done.
    const result = await analyze(parsed, (done, total) =>
      setRun({ kind: "working", note: `${done.toLocaleString()} of ${total.toLocaleString()} films looked up`, pct: done / total }),
    );
    setAnalysis(result);
    setRun({ kind: "idle" });
    navigate("/you");
  }, []);

  const upload = useCallback(
    async (files: File[]) => {
      try {
        setRun({ kind: "working", note: "Reading your export" });
        const parsed = await readDrop(files);
        if (Object.keys(parsed).length === 0) {
          throw new Error("That didn't contain any Letterboxd CSVs. Drop the zip you downloaded, or the ratings.csv inside it.");
        }
        await runFiles(parsed);
      } catch (err) {
        setRun({ kind: "error", message: (err as Error).message });
      }
    },
    [runFiles],
  );

  /**
   * Dev affordance: `/start?demo` loads CSVs from web/public/demo so the layout
   * can be iterated on without dragging a file every reload. That directory is
   * gitignored: it holds a real person's viewing history.
   */
  useEffect(() => {
    if (!import.meta.env.DEV || !query.has("demo")) return;
    void (async () => {
      try {
        setRun({ kind: "working", note: "Loading demo export" });
        const parsed: Record<string, string> = {};
        for (const n of ["diary", "ratings", "watched", "watchlist", "reviews"]) {
          const res = await fetch(`/demo/${n}.csv`);
          if (res.ok) parsed[n] = await res.text();
        }
        await runFiles(parsed);
      } catch (err) {
        setRun({ kind: "error", message: (err as Error).message });
      }
    })();
  }, [runFiles]);

  useEffect(() => {
    document.title = path.startsWith("/you") ? "Your filmprint" : (TITLES[path] ?? "Not found · filmprint");
  }, [path]);

  // The whole router: one if/else chain from URL path to page component.
  let page;
  if (path === "/") page = <Home hasResults={analysis != null} />;
  else if (path === "/start") page = <Start run={run} onFiles={upload} />;
  else if (path === "/stats") page = <Catalog analysis={analysis} query={query} />;
  else if (path === "/you/wrapped" && analysis) page = <Wrapped analysis={analysis} year={Number(query.get("year")) || null} />;
  else if (path === "/you" || path.startsWith("/you/")) page = <Results analysis={analysis} path={path} onReset={() => setAnalysis(null)} />;
  else if (path === "/privacy") page = <Privacy />;
  else page = <NotFound />;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Marquee />
      <Header path={path} hasResults={analysis != null} />
      <main id="main" key={path.startsWith("/you") ? "/you" : path} className="page">
        {page}
      </main>
      <Footer />
    </>
  );
}

/** The scrolling strip above the header. Decorative: the same lines are on the home and privacy pages. */
function Marquee() {
  const line = "Your ratings never leave the browser ✦ Stats about how you rate, what you reward, and where you part ways with the crowd ✦ Free, no account ✦ Works with any Letterboxd export ✦ ";
  return (
    <div className="marquee" aria-hidden>
      <span>{line.repeat(3)}</span>
    </div>
  );
}

function Logo() {
  return (
    <Link to="/" className="brand" aria-label="filmprint home">
      <svg viewBox="0 0 22 16" width="22" height="16" aria-hidden>
        <rect x="0.75" y="0.75" width="20.5" height="14.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <rect x="6" y="4" width="10" height="8" rx="1" fill="currentColor" />
        <path d="M3 3.5v1.5M3 7.25v1.5M3 11v1.5M19 3.5v1.5M19 7.25v1.5M19 11v1.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      filmprint
    </Link>
  );
}

function Header({ path, hasResults }: { path: string; hasResults: boolean }) {
  const nav = [
    { to: "/stats", label: "The stats" },
    { to: "/privacy", label: "Privacy" },
    ...(hasResults ? [{ to: "/you", label: "Your results" }, { to: "/you/wrapped", label: "Wrapped" }] : []),
  ];
  const current = (to: string) => (to === "/you" ? path.startsWith("/you") && path !== "/you/wrapped" : path === to);
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Logo />
        <div className="header-actions">
          <Tabs label="Main" items={nav.map((n) => ({ to: n.to, label: n.label, current: current(n.to) }))} />
          <ThemeToggle />
          <MobileMenu path={path} nav={nav} current={current} />
          <Link to="/start" className="btn btn-sm">
            {hasResults ? "New upload" : "Upload"}
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Below 720px the nav and theme switch move into this menu. */
function MobileMenu({ nav, path, current }: { nav: { to: string; label: string }[]; path: string; current: (to: string) => boolean }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details className="mobile-menu" ref={ref}>
      <summary>Menu</summary>
      <div className="mobile-panel">
        <Link to="/" aria-current={path === "/" ? "page" : undefined}>
          Home
        </Link>
        {nav.map((n) => (
          <Link key={n.to} to={n.to} aria-current={current(n.to) ? "page" : undefined}>
            {n.label}
          </Link>
        ))}
        <div className="mobile-theme">
          <span className="eyebrow">Theme</span>
          <ThemeToggle />
        </div>
      </div>
    </details>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <Logo />
          <p>A close reading of your Letterboxd export. Free, no account, and your ratings never leave your browser.</p>
          <div className="footer-col">
            <span className="eyebrow">Site</span>
            <Link to="/start">Upload your export</Link>
            <Link to="/stats">The stats</Link>
            <Link to="/privacy">Privacy</Link>
          </div>
          <div className="footer-col">
            <span className="eyebrow">Sources</span>
            <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
              TMDB
            </a>
            <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noreferrer">
              Letterboxd export
            </a>
          </div>
        </div>
        <p className="footer-legal">
          This product uses the TMDB API but is not endorsed or certified by TMDB. Not affiliated with Letterboxd.
        </p>
      </div>
    </footer>
  );
}

function NotFound() {
  return (
    <section className="wrap band">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">404</span>
        </div>
        <div className="split-body">
          <h1 className="h1">This page isn't here.</h1>
          <p className="lede">The link may be old, or mistyped.</p>
          <p style={{ marginTop: 28 }}>
            <Link to="/" className="btn">
              Go home
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
