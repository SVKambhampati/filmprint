import type { Page } from "../../../src/stats/compose.ts";
import { metricLabel } from "../content.ts";

/**
 * Everything the page decided not to show, and why.
 *
 * Its own tab rather than hidden. A user who wonders why they did not get a stat
 * their friend got deserves an answer, and "you have 21 watchlist films, this
 * needs 25" is a better answer than silence.
 */
export function Withheld({ page }: { page: Page }) {
  const total = page.gated.length + page.blocked.length + page.unimplemented.length;
  if (total === 0) return null;

  return (
    <div className="table-scroll">
      <table className="held-table">
        <thead>
          <tr>
            <th scope="col">Stat</th>
            <th scope="col">Why it's not shown</th>
          </tr>
        </thead>
        <tbody>
          {page.gated.map((g) => (
            <tr key={g.def.id}>
              <td>{g.def.name}</td>
              <td>
                needs{" "}
                {g.missing
                  .map((m) => `${m.min} ${metricLabel(m.metric)} (you have ${m.have})`)
                  .join(", ")}
              </td>
            </tr>
          ))}
          {page.blocked.map((b) => (
            <tr key={b.def.id}>
              <td>{b.def.name}</td>
              <td>not shipped yet — {b.reason.split(".")[0]}.</td>
            </tr>
          ))}
          {page.unimplemented.map((d) => (
            <tr key={d.id}>
              <td>{d.name}</td>
              <td>not built yet</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
