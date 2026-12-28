import type { Analysis } from "../lib/analyze.ts";
import { Link } from "../router.tsx";
import { BLURBS, CATEGORIES, STATS, categoryBySlug, categoryOf, needs } from "../content.ts";

/** Where a stat stands for this visitor, if they've uploaded. */
function statusFor(id: string, analysis: Analysis | null): { label: string; kind: "in" | "held" | "soon" } | null {
  const def = STATS.find((s) => s.id === id)!;
  if (def.blocked) return { label: "Coming soon", kind: "soon" };
  if (!analysis) return null;
  const { page } = analysis;
  if ([...page.hero, ...page.secondary].some((s) => s.def.id === id)) return { label: "In your results", kind: "in" };
  if (page.gated.some((g) => g.def.id === id)) return { label: "Not enough data", kind: "held" };
  return { label: "Coming soon", kind: "soon" };
}

export function Catalog({ analysis, query }: { analysis: Analysis | null; query: URLSearchParams }) {
  const active = categoryBySlug(query.get("c") ?? "");
  const shown = active ? STATS.filter((s) => s.category === active.id) : STATS;

  return (
    <section className="container section">
      <div className="page-head">
        <p className="eyebrow">The stats</p>
        <h1 className="h1">{STATS.length} ways to read a library.</h1>
        <p className="lede">
          Each one is a relationship, not a total: rating against runtime, you against the crowd, what you rewatch
          against what you seek out. A stat only appears when your export has enough data for it to be true.
        </p>
      </div>

      <nav className="chips" aria-label="Filter by category">
        <Link to="/stats" className="chip" aria-current={!active ? "page" : undefined}>
          All <span className="mono">{STATS.length}</span>
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} to={`/stats?c=${c.slug}`} className="chip" aria-current={active?.id === c.id ? "page" : undefined}>
            {c.label} <span className="mono">{STATS.filter((s) => s.category === c.id).length}</span>
          </Link>
        ))}
      </nav>

      {active ? <p className="cat-blurb">{active.blurb}</p> : null}

      <div className="catalog-grid">
        {shown.map((s) => {
          const status = statusFor(s.id, analysis);
          const cat = categoryOf(s.category);
          const body = (
            <>
              <div className="catalog-top">
                <span className="tag">{cat.label}</span>
                {status ? <span className={`status status-${status.kind}`}>{status.label}</span> : null}
              </div>
              <h2 className="card-title">{s.name}</h2>
              <p>{BLURBS[s.id]}</p>
              <p className="needs mono">Needs {needs(s)}</p>
            </>
          );
          return status?.kind === "in" ? (
            <Link key={s.id} to={`/you/${cat.slug}#${s.id}`} className="catalog-card is-link">
              {body}
            </Link>
          ) : (
            <article key={s.id} className="catalog-card" data-soon={s.blocked ? "" : undefined}>
              {body}
            </article>
          );
        })}
      </div>

      {!analysis ? (
        <div className="inline-cta">
          <p>
            <b>See which of these your library unlocks.</b> It takes about a minute.
          </p>
          <Link to="/start" className="btn btn-primary">
            Upload your export <span aria-hidden>→</span>
          </Link>
        </div>
      ) : null}
    </section>
  );
}
