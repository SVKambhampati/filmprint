import { useCallback, useEffect, useRef, useState } from "react";
import { analyze, readDrop, type Analysis, type ExportFiles } from "./lib/analyze.ts";
import { Link, navigate, useLocation } from "./router.tsx";
import { ThemeToggle } from "./theme.tsx";
import { Home } from "./pages/Home.tsx";
import { Start } from "./pages/Start.tsx";
import { Catalog } from "./pages/Catalog.tsx";
import { Results } from "./pages/Results.tsx";
import { Privacy } from "./pages/Privacy.tsx";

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

  let page;
  if (path === "/") page = <Home hasResults={analysis != null} />;
  else if (path === "/start") page = <Start run={run} onFiles={upload} />;
  else if (path === "/stats") page = <Catalog analysis={analysis} query={query} />;
  else if (path === "/you" || path.startsWith("/you/")) page = <Results analysis={analysis} path={path} onReset={() => setAnalysis(null)} />;
  else if (path === "/privacy") page = <Privacy />;
  else page = <NotFound />;

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header path={path} hasResults={analysis != null} />
      <main id="main" key={path.startsWith("/you") ? "/you" : path} className="page">
        {page}
      </main>
      <Footer />
    </>
  );
}

function Logo() {
  return (
    <Link to="/" className="brand" aria-label="filmprint home">
      <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden className="brand-mark">
        <rect x="1" y="1" width="26" height="26" rx="7" fill="currentColor" />
        <rect x="7" y="14" width="3" height="7" rx="1" fill="var(--bg)" />
        <rect x="12.5" y="8" width="3" height="13" rx="1" fill="var(--bg)" />
        <rect x="18" y="11" width="3" height="10" rx="1" fill="var(--accent)" />
      </svg>
      <span>filmprint</span>
    </Link>
  );
}

function Header({ path, hasResults }: { path: string; hasResults: boolean }) {
  const nav = [
    { to: "/stats", label: "Stats" },
    { to: "/privacy", label: "Privacy" },
  ];
  return (
    <header className="site-header">
      <div className="container header-row">
        <Logo />
        <nav aria-label="Main" className="main-nav">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="nav-link" aria-current={path === n.to ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
          {hasResults ? (
            <Link to="/you" className="nav-link" aria-current={path.startsWith("/you") ? "page" : undefined}>
              Your results
            </Link>
          ) : null}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <MobileMenu path={path} nav={hasResults ? [...nav, { to: "/you", label: "Your results" }] : nav} />
          <Link to="/start" className="btn btn-primary btn-sm">
            {hasResults ? "New upload" : "Upload export"}
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Below 640px the nav and theme switch move into this menu. */
function MobileMenu({ nav, path }: { nav: { to: string; label: string }[]; path: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  return (
    <details className="mobile-menu" ref={ref}>
      <summary aria-label="Menu">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>
      <div className="mobile-panel">
        <Link to="/">Home</Link>
        {nav.map((n) => (
          <Link key={n.to} to={n.to} aria-current={path === n.to ? "page" : undefined}>
            {n.label}
          </Link>
        ))}
        <div className="mobile-theme">
          <span className="mono muted">Theme</span>
          <ThemeToggle />
        </div>
      </div>
    </details>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>Stats about what your Letterboxd history says about you. Free, no account, and your ratings never leave your browser.</p>
          </div>
          <div>
            <h2>Product</h2>
            <Link to="/start">Upload your export</Link>
            <Link to="/stats">All stats</Link>
            <Link to="/you">Your results</Link>
          </div>
          <div>
            <h2>About</h2>
            <Link to="/privacy">Privacy &amp; data</Link>
            <Link to="/#how">How it works</Link>
            <Link to="/#faq">FAQ</Link>
          </div>
          <div>
            <h2>Data</h2>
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
    <section className="container section narrow">
      <p className="eyebrow">404</p>
      <h1 className="h1">This page isn't here.</h1>
      <p className="lede">The link may be old, or mistyped.</p>
      <div className="actions">
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
      </div>
    </section>
  );
}
