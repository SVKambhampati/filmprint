/**
 * The "Month by month" results tab: one bar per calendar month you logged, then
 * a card per month (newest first) with films, hours, the average rating and the
 * month's standout. The numbers come from src/stats/wrapped.ts, which also
 * decides what is too thin to show.
 */
import type { StatContext } from "../../../src/stats/context.ts";
import { GATES } from "../../../src/hygiene/thresholds.ts";
import { MONTH_NAMES, monthlyBreakdown } from "../../../src/stats/wrapped.ts";

const stars = (r: number) => "★".repeat(Math.floor(r)) + (r % 1 ? "½" : "");
const hours = (min: number) => `${Math.round(min / 60)}h`;

export function Months({ ctx }: { ctx: StatContext }) {
  const m = monthlyBreakdown(ctx);
  if (!m.ok) {
    return (
      <p className="empty-line">
        Not shown: this needs {m.need} reliably dated diary entries and your export has {m.have}. Ratings without a
        diary entry have no date, and backfilled entries are left out because their dates are guesses.
      </p>
    );
  }

  // Every month between the first and last, so a gap shows as an empty slot.
  const first = m.months[0]!;
  const last = m.months.at(-1)!;
  const span = (last.year - first.year) * 12 + last.month - first.month + 1;
  const byKey = new Map(m.months.map((r) => [r.key, r] as const));
  const slots = Array.from({ length: span }, (_, i) => {
    const y = first.year + Math.floor((first.month + i) / 12);
    const mo = (first.month + i) % 12;
    return { y, mo, row: byKey.get(`${y}-${String(mo + 1).padStart(2, "0")}`) };
  });
  const peak = Math.max(...m.months.map((r) => r.entries));

  return (
    <>
      <figure className="mbars-fig">
        <div className="mbars" role="img" aria-label={`Films logged per month, ${slots.length} months; busiest month had ${peak}.`}>
          {slots.map(({ y, mo, row }) => (
            <div key={`${y}-${mo}`} className="mbar" title={`${MONTH_NAMES[mo]} ${y}: ${row?.entries ?? 0} films`}>
              <i className={row?.entries === peak ? "peak" : undefined} style={{ height: `${((row?.entries ?? 0) / peak) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mticks" aria-hidden>
          {slots.map(({ y, mo }) => (
            <span key={`${y}-${mo}`}>
              {MONTH_NAMES[mo]![0]}
              {mo === 0 || (y === first.year && mo === first.month) ? <b>{y}</b> : null}
            </span>
          ))}
        </div>
      </figure>

      <ul className="mgrid">
        {[...m.months].reverse().map((r) => (
          <li key={r.key} className={r.entries < GATES.subgroupName ? "mcard thin" : "mcard"}>
            <h3>
              {MONTH_NAMES[r.month]}
              <small>{r.year}</small>
            </h3>
            <div className="mstats">
              <span><b>{r.entries}</b>{r.entries === 1 ? "film" : "films"}</span>
              <span><b>{hours(r.minutes)}</b>watched</span>
              {r.mean != null ? <span><b>{r.mean.toFixed(1)}★</b>avg</span> : null}
            </div>
            {r.topGenre ? <div><span className="mpill">{r.topGenre}</span></div> : null}
            {r.standout ? (
              <p className="mstand">
                Standout: <strong>{r.standout.name}</strong> <span aria-label={`${r.standout.rating} stars`}>{stars(r.standout.rating)}</span>
              </p>
            ) : (
              <p className="mstand">Too few entries to pick a standout.</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
