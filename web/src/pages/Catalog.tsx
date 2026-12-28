/**
 * /stats: every stat the product knows, filterable by category. After an upload it
 * also marks which ones made it into your results and which were held back.
 */
import type { Analysis } from "../lib/analyze.ts";
import { Link } from "../router.tsx";
import { Tabs } from "../components/Tabs.tsx";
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
    <section className="wrap band">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">The stats</span>
          <span className="eyebrow">{STATS.length} in all</span>
        </div>
        <div className="split-body">
          <h1 className="h1">{STATS.length} ways to read a library.</h1>
          <p className="lede">
            Each is a relationship, not a total: rating against runtime, you against the crowd, what you rewatch against
            what you seek out. A stat only appears when your export has enough data for it to be true.
          </p>

          <Tabs
            label="Filter by category"
            className="filters"
            items={[
              { to: "/stats", label: <>All <span className="mono">{STATS.length}</span></>, current: !active },
              ...CATEGORIES.map((c) => ({
                to: `/stats?c=${c.slug}`,
                label: <>{c.label} <span className="mono">{STATS.filter((s) => s.category === c.id).length}</span></>,
                current: active?.id === c.id,
              })),
            ]}
          />

          <ul className="listing gap-top">
            {shown.map((s, i) => {
              const status = statusFor(s.id, analysis);
              const cat = categoryOf(s.category);
              const body = (
                <>
                  <span className="row-title">{s.name}</span>
                  <span className="row-text">{BLURBS[s.id]}</span>
                  <span className="row-sub">
                    {active ? "" : `${cat.label} · `}needs {needs(s)}
                  </span>
                  <span className="row-side">
                    {status ? <span className={`status status-${status.kind}`}>{status.label}</span> : null}
                    {status?.kind === "in" ? <span aria-hidden> →</span> : null}
                  </span>
                </>
              );
              return (
                <li key={s.id} data-soon={s.blocked ? "" : undefined}>
                  {status?.kind === "in" ? (
                    <Link to={`/you/${cat.slug}#${s.id}`} className="row row-wide">
                      {body}
                    </Link>
                  ) : (
                    <div className="row row-wide">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>

          {!analysis ? (
            <div className="cta-line">
              <p>See which of these your library unlocks.</p>
              <Link to="/start" className="btn">
                Upload your export <span className="arrow" aria-hidden>→</span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
