/**
 * Renders the Page that compose.ts produced: an overview of the strongest findings,
 * one tab per category, and a "Not shown" tab explaining every stat that was
 * held back and why. Each finding is a <StatCard> (components/StatCard.tsx), which
 * draws its chart through viz/StatVisual.tsx.
 *
 * With no analysis in memory (a reload, a new tab) it says so instead of erroring.
 */
import { useEffect } from "react";
import type { Analysis } from "../lib/analyze.ts";
import type { ComposedStat } from "../../../src/stats/compose.ts";
import { Link, navigate } from "../router.tsx";
import { CATEGORIES, categoryBySlug, categoryOf } from "../content.ts";
import { StatCard } from "../components/StatCard.tsx";
import { Withheld } from "../components/Withheld.tsx";
import { Tabs } from "../components/Tabs.tsx";
import { Stickers } from "../components/Stickers.tsx";
import { Months } from "../components/Months.tsx";
import { GATES } from "../../../src/hygiene/thresholds.ts";

export function Results({ analysis, path, onReset }: { analysis: Analysis | null; path: string; onReset: () => void }) {
  // Anchors like /you/taste#taste-radius: scroll once the entries exist.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
    // On narrow screens the tab strip scrolls sideways; keep the current tab visible.
    const strip = document.querySelector<HTMLElement>(".tabs-row");
    const cur = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (strip && cur) strip.scrollLeft = cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
  }, [path]);

  if (!analysis) {
    return (
      <section className="wrap band">
        <div className="split">
          <div className="split-label">
            <span className="eyebrow">Your results</span>
          </div>
          <div className="split-body">
            <h1 className="h1">Nothing here yet.</h1>
            <p className="lede">
              Results live only in the tab that made them, so a reload or a new tab starts fresh. That's the privacy model
              working: nothing about your ratings was saved anywhere.
            </p>
            <p className="gap-top">
              <Link to="/start" className="btn">
                Upload your export <span className="arrow" aria-hidden>→</span>
              </Link>
            </p>
          </div>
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
    { to: "/you/months", label: "Month by month", n: null, current: tab === "months" },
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
        <Stickers set="results" />
        <div className="wrap">
          <p className="eyebrow">Your filmprint</p>
          <div className="results-title">
            <h1 className="h1">{profile.nRated.toLocaleString()} films, read closely.</h1>
            <div className="results-actions">
              <Link to="/you/wrapped" className="btn btn-sm">
                Play your Wrapped <span className="arrow" aria-hidden>→</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  onReset();
                  navigate("/start");
                }}
              >
                Start over
              </button>
            </div>
          </div>
          <dl className="tally">
            {counts.map(([n, label]) => (
              <div key={label}>
                <dd>{n.toLocaleString()}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
          {unmatched > 0 ? (
            <p className="unmatched">
              {unmatched.toLocaleString()} {unmatched === 1 ? "entry" : "entries"} didn't match a film; on real exports these
              are almost always TV series, which filmprint doesn't cover.
            </p>
          ) : null}
        </div>
      </section>

      <div className="tabs">
        <div className="wrap tabs-row">
          <Tabs
            label="Result sections"
            items={tabs.map((t) => ({ to: t.to, current: t.current, label: <>{t.label}{t.n != null ? <span className="tab-n">{t.n}</span> : null}</> }))}
          />
        </div>
      </div>

      <div className="wrap band">
        {tab === "" ? <Overview found={found} quiet={quiet} byCat={byCat} /> : null}
        {cat ? (
          <CategoryTab stats={byCat(cat.id)} quiet={quiet.filter((s) => s.def.category === cat.id)} label={cat.label} blurb={cat.blurb} />
        ) : null}
        {tab === "held" ? (
          <div className="split">
            <div className="split-label">
              <span className="eyebrow">Not shown</span>
              <span className="eyebrow">{heldCount} stats</span>
            </div>
            <div className="split-body">
              <h2 className="h2">Held back, and why.</h2>
              <p className="lede">A stat only appears when your export has enough data for it to be true. Here's what each one needed.</p>
              <div className="gap-top">
                <Withheld page={page} />
              </div>
            </div>
          </div>
        ) : null}
        {tab === "months" ? (
          <div className="split">
            <div className="split-label">
              <span className="eyebrow">Month by month</span>
              <span className="eyebrow">{summary.audit.cleanDatedCount} dated entries</span>
            </div>
            <div className="split-body">
              <h2 className="h2">
                Your films, <em>month by month.</em>
              </h2>
              <p className="lede">
                Films, hours and the average rating for every month you logged. A month shows an average from {GATES.subgroupMean} ratings,
                and a standout from {GATES.subgroupName} films.
              </p>
              <div className="gap-top">
                <Months ctx={analysis.ctx} />
              </div>
            </div>
          </div>
        ) : null}
        {tab !== "" && !cat && tab !== "held" && tab !== "months" ? (
          <p>
            No such section. <Link to="/you">Back to the overview</Link>
          </p>
        ) : null}
      </div>
    </>
  );
}

function QuietList({ stats, showCategory }: { stats: ComposedStat[]; showCategory: boolean }) {
  return (
    <ul className="listing">
      {stats.map((s) => (
        <li key={s.def.id}>
          <div className="row">
            <span className="row-title">{s.title}</span>
            <span className="row-side">{showCategory ? categoryOf(s.def.category).label : "No finding"}</span>
            <span className="row-text">{s.copy}</span>
          </div>
        </li>
      ))}
    </ul>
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
    <div className="entries">
      {top.map((s, i) => (
        <StatCard key={s.def.id} stat={s} variant="feature" rank={i + 1} />
      ))}

      <div className="split">
        <div className="split-label">
          <span className="eyebrow">By section</span>
        </div>
        <div className="split-body">
          <h2 className="h2">Everything else, one tab over.</h2>
          <ul className="listing gap-top">
            {CATEGORIES.map((c, i) => {
              const stats = byCat(c.id);
              return (
                <li key={c.id}>
                  <Link to={`/you/${c.slug}`} className="row row-wide">
                    <span className="row-title">{c.label}</span>
                    <span className="row-text">
                      {stats.length > 0 ? stats.slice(0, 3).map((s) => s.title).join(" · ") : "Nothing conclusive for your library."}
                    </span>
                    <span className="row-go" aria-hidden>
                      {stats.length} →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {quiet.length > 0 ? (
        <div className="split">
          <div className="split-label">
            <span className="eyebrow">No finding</span>
            <span className="eyebrow">{quiet.length} stats</span>
          </div>
          <div className="split-body">
            <h2 className="h2">What your films didn't say.</h2>
            <p className="lede">Enough data, nothing unusual. That's a finding too.</p>
            <div className="gap-top">
              <QuietList stats={quiet} showCategory />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CategoryTab({ stats, quiet, label, blurb }: { stats: ComposedStat[]; quiet: ComposedStat[]; label: string; blurb: string }) {
  return (
    <div className="entries">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">Section</span>
          <span className="eyebrow">{stats.length} {stats.length === 1 ? "finding" : "findings"}</span>
        </div>
        <div className="split-body">
          <h2 className="h2">{label}.</h2>
          <p className="lede">{blurb}</p>
          {stats.length === 0 ? (
            <p className="empty-line gap-top">
              Nothing conclusive in this section for your library.{" "}
              <Link to="/you/held" className="link">
                See what was held back
              </Link>
            </p>
          ) : null}
        </div>
      </div>
      {stats.map((s) => (
        <StatCard key={s.def.id} stat={s} variant="compact" />
      ))}
      {quiet.length > 0 ? (
        <div className="split">
          <div className="split-label">
            <span className="eyebrow">No finding</span>
          </div>
          <div className="split-body">
            <QuietList stats={quiet} showCategory={false} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
