import { useState } from "react";
import type { ComposedStat } from "../../../src/stats/compose.ts";
import { StatVisual, HAS_VISUAL } from "../viz/StatVisual.tsx";
import { categoryOf } from "../content.ts";

/**
 * One stat: chart first, the sentence supports it, the caveat behind a toggle.
 * `feature` puts chart and copy side by side; `compact` stacks them in a grid cell.
 */
export function StatCard({ stat, variant = "compact", rank }: { stat: ComposedStat; variant?: "feature" | "compact"; rank?: number }) {
  const [showCaveat, setShowCaveat] = useState(false);
  const hasViz = HAS_VISUAL(stat.def.id) && stat.finding !== "none";

  return (
    <article className={`stat-card stat-${variant}`} id={stat.def.id}>
      <header className="stat-head">
        <div className="stat-meta">
          {rank ? <span className="rank mono">#{rank}</span> : null}
          <span className="tag">{categoryOf(stat.def.category).label}</span>
          <span className={`signal signal-${stat.finding}`}>{stat.finding === "strong" ? "Strong signal" : "Faint signal"}</span>
        </div>
        <h3 className="card-title">{stat.title}</h3>
      </header>

      {hasViz ? (
        <div className="stat-viz">
          <StatVisual id={stat.def.id} data={stat.result.data} />
        </div>
      ) : null}

      <div className="stat-text">
        <p className="stat-copy">{stat.copy}</p>
        {stat.def.caveat ? (
          <>
            <button type="button" className="link-btn" aria-expanded={showCaveat} onClick={() => setShowCaveat((v) => !v)}>
              {showCaveat ? "Hide note" : "How to read this"}
            </button>
            {showCaveat ? <p className="caveat">{stat.def.caveat}</p> : null}
          </>
        ) : null}
      </div>
    </article>
  );
}
