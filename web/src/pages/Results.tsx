import { useEffect } from "react";
import type { Analysis } from "../lib/analyze.ts";
import type { ComposedStat } from "../../../src/stats/compose.ts";
import { Link, navigate } from "../router.tsx";
import { CATEGORIES, categoryBySlug, categoryOf } from "../content.ts";
import { StatCard } from "../components/StatCard.tsx";
import { Withheld } from "../components/Withheld.tsx";

export function Results({ analysis, path, onReset }: { analysis: Analysis | null; path: string; onReset: () => void }) {
  // Anchors like /you/taste#taste-radius: scroll once the cards exist.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
    // On narrow screens the tab strip scrolls sideways; keep the current tab visible.
    const strip = document.querySelector<HTMLElement>(".tabs-row");
    const cur = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (strip && cur) strip.scrollLeft = cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
  }, [path]);

  if (!analysis) {
    return (
      <section className="container section narrow empty">
        <p className="eyebrow">Your results</p>
        <h1 className="h1">Nothing here yet.</h1>
        <p className="lede">
          Results live only in the tab that made them, so a reload or a new tab starts fresh. That's the privacy model
          working: nothing about your ratings was saved anywhere.
        </p>
        <div className="actions">
          <Link to="/start" className="btn btn-primary btn-lg">
            Upload your export <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    );
  }

  const { page, summary, profile, matched, requested } = analysis;
  const all = [...page.hero, ...page.secondary];
  const found = all.filter((s) => s.finding !== "none");
  const quiet = all.filter((s) => s.finding === "none");
  const heldCount = page.gated.length + page.blocked.length + page.unimplemented.length;

  const tab = path.split("/")[2] ?? "";
  const cat = categoryBySlug(tab);
  const byCat = (id: string) => found.filter((s) => s.def.category === id);

  const tabs = [
    { to: "/you", label: "Overview", n: null as number | null, current: tab === "" },
    ...CATEGORIES.map((c) => ({ to: `/you/${c.slug}`, label: c.label, n: byCat(c.id).length, current: tab === c.slug })),
    { to: "/you/held", label: "Not shown", n: heldCount, current: tab === "held" },
  ];

  const unmatched = requested - matched;
  const counts: [number, string][] = [
    [profile.nRated, "films rated"],
    [matched, `matched of ${requested.toLocaleString()}`],
    [summary.audit.cleanDatedCount, "reliably dated entries"],
    [found.length, "findings"],
  ];

  return (
    <>
      <section className="results-head">
        <div className="container">
          <div className="results-title">
            <div>
              <p className="eyebrow">Your filmprint</p>
              <h1 className="h1">{profile.nRated.toLocaleString()} films, read closely.</h1>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => {
                onReset();
                navigate("/start");
              }}
            >
              Start over
            </button>
          </div>
          <dl className="kpis">
            {counts.map(([n, label]) => (
              <div key={label} className="kpi">
                <dd>{n.toLocaleString()}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
          {unmatched > 0 ? (
            <p className="muted small">
              {unmatched.toLocaleString()} {unmatched === 1 ? "entry" : "entries"} didn't match a film; on real exports these
              are almost always TV series, which filmprint doesn't cover.
            </p>
          ) : null}
        </div>
      </section>

      <nav className="tabs" aria-label="Result sections">
        <div className="container tabs-row">
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} className="tab" aria-current={t.current ? "page" : undefined}>
              {t.label}
              {t.n != null ? <span className="tab-n mono">{t.n}</span> : null}
            </Link>
          ))}
        </div>
      </nav>

      <div className="container section results-body">
        {tab === "" ? <Overview found={found} quiet={quiet} byCat={byCat} /> : null}
        {cat ? <CategoryTab stats={byCat(cat.id)} quiet={quiet.filter((s) => s.def.category === cat.id)} label={cat.label} blurb={cat.blurb} /> : null}
        {tab === "held" ? (
          <div>
            <div className="section-head">
              <h2 className="h2">Not shown, and why.</h2>
              <p className="lede">
                A stat only appears when your export has enough data for it to be true. Here's what each held-back one
                needed.
              </p>
            </div>
            <Withheld page={page} />
          </div>
        ) : null}
        {tab !== "" && !cat && tab !== "held" ? (
          <p>
            No such section. <Link to="/you">Back to the overview</Link>
          </p>
        ) : null}
      </div>
    </>
  );
}

function Overview({
  found,
  quiet,
  byCat,
}: {
  found: ComposedStat[];
  quiet: ComposedStat[];
  byCat: (id: string) => ComposedStat[];
}) {
  const top = found.slice(0, 3);
  return (
    <>
      <div className="section-head">
        <h2 className="h2">Your strongest findings.</h2>
        <p className="lede">The three things your export says most clearly. Everything else is one tab over.</p>
      </div>
      <div className="feature-list">
        {top.map((s, i) => (
          <StatCard key={s.def.id} stat={s} variant="feature" rank={i + 1} />
        ))}
      </div>

      <div className="section-head section-head-row spaced">
        <h2 className="h2">By category.</h2>
      </div>
      <div className="cat-grid">
        {CATEGORIES.map((c) => {
          const stats = byCat(c.id);
          return (
            <Link key={c.id} to={`/you/${c.slug}`} className="cat-card">
              <div className="cat-card-top">
                <h3>{c.label}</h3>
                <span className="count mono">{stats.length}</span>
              </div>
              {stats.length > 0 ? (
                <ul>
                  {stats.slice(0, 4).map((s) => (
                    <li key={s.def.id}>{s.title}</li>
                  ))}
                </ul>
              ) : (
                <p>Nothing conclusive here for your library.</p>
              )}
              <span className="see-all">
                Open <span aria-hidden>→</span>
              </span>
            </Link>
          );
        })}
      </div>

      {quiet.length > 0 ? (
        <>
          <div className="section-head spaced">
            <h2 className="h2">What your films didn't say.</h2>
            <p className="lede">Stats with enough data that found nothing unusual. That's a finding too.</p>
          </div>
          <div className="quiet-grid">
            {quiet.map((s) => (
              <div key={s.def.id} className="quiet-item">
                <span className="tag">{categoryOf(s.def.category).label}</span>
                <h3>{s.title}</h3>
                <p>{s.copy}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}

function CategoryTab({ stats, quiet, label, blurb }: { stats: ComposedStat[]; quiet: ComposedStat[]; label: string; blurb: string }) {
  return (
    <>
      <div className="section-head">
        <h2 className="h2">{label}.</h2>
        <p className="lede">{blurb}</p>
      </div>
      {stats.length === 0 ? (
        <div className="empty-card">
          <p>
            Nothing conclusive in this category for your library. <Link to="/you/held">See what was held back →</Link>
          </p>
        </div>
      ) : (
        <div className="stat-grid">
          {stats.map((s) => (
            <StatCard key={s.def.id} stat={s} variant="compact" />
          ))}
        </div>
      )}
      {quiet.length > 0 ? (
        <div className="quiet-grid spaced">
          {quiet.map((s) => (
            <div key={s.def.id} className="quiet-item">
              <span className="tag">No finding</span>
              <h3>{s.title}</h3>
              <p>{s.copy}</p>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
