import { useState } from "react";
import type { ComposedStat } from "../../../src/stats/compose.ts";
import { StatVisual, HAS_VISUAL } from "../viz/StatVisual.tsx";
import { categoryOf } from "../content.ts";

/**
 * One stat: number, category and signal in the label column; title,
 * chart and sentence in the body; the caveat behind a toggle.
 */
export function StatCard({ stat, variant = "compact", rank }: { stat: ComposedStat; variant?: "feature" | "compact"; rank?: number }) {
  const [showCaveat, setShowCaveat] = useState(false);
  const hasViz = HAS_VISUAL(stat.def.id) && stat.finding !== "none";

  return (
    <article className={`entry entry-${variant} split`} id={stat.def.id}>
      <div className="split-label">
        {rank ? <span className="entry-num">{String(rank).padStart(2, "0")}</span> : null}
        <span className="eyebrow">{categoryOf(stat.def.category).label}</span>
        <span className={`signal signal-${stat.finding}`}>{stat.finding === "strong" ? "Strong signal" : "Faint signal"}</span>
      </div>
      <div className="split-body">
        <h3 className="entry-title">{stat.title}</h3>
        {hasViz ? (
          <div className="entry-viz">
            <StatVisual id={stat.def.id} data={stat.result.data} />
          </div>
        ) : null}
        <div className="entry-text">
          <p className="entry-copy">{stat.copy}</p>
          {stat.def.caveat ? (
            <>
              <button type="button" className="link-btn" aria-expanded={showCaveat} onClick={() => setShowCaveat((v) => !v)}>
                {showCaveat ? "Hide note" : "How to read this"}
              </button>
              {showCaveat ? <p className="caveat">{stat.def.caveat}</p> : null}
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
