import { Link } from "../router.tsx";
import { CATEGORIES, STATS } from "../content.ts";
import { Columns } from "../viz/Primitives.tsx";
import { PositionScales } from "../viz/Scatter.tsx";

const live = STATS.filter((s) => !s.blocked);

/**
 * An illustration of what a result looks like. Every number here is made up and
 * the card says so: it is a picture of the product, not anyone's data.
 */
function ExampleCard() {
  const hist = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((r, i) => ({
    label: String(r),
    value: [2, 3, 4, 9, 14, 31, 58, 74, 41, 22][i]!,
    emphasis: r === 4,
    sub: `${r}★`,
  }));
  return (
    <div className="hero-visual" aria-label="An example result, with made-up numbers">
      <div className="example-card">
        <div className="example-top">
          <span className="tag">Rating habits</span>
          <span className="mono muted">Example · not real data</span>
        </div>
        <h3 className="card-title">Your scale has collapsed</h3>
        <div className="hero-figure">
          <b>
            2.1<i>/ 3.3 bits</i>
          </b>
          <span>of your scale in use</span>
        </div>
        <Columns data={hist} highlightLabel="4" height={130} />
      </div>
      <div className="example-card example-card-2">
        <div className="example-top">
          <span className="tag">You vs. the crowd</span>
          <span className="mono muted">Example</span>
        </div>
        <h3 className="card-title">Harsh or contrarian?</h3>
        <PositionScales
          scales={[
            {
              measure: "How you rate vs. the crowd",
              value: -0.42,
              domain: [-1.2, 1.2],
              poles: ["harsher", "kinder"],
              reference: 0,
              referenceLabel: "expected",
              format: (n) => `${n.toFixed(2)}★`,
              verdict: "harsh",
            },
          ]}
        />
      </div>
    </div>
  );
}

const FAQ: { q: string; a: string }[] = [
  {
    q: "Do I need Letterboxd Pro?",
    a: "No. Every account can export its data: Settings → Data → Export your data. You get a zip; drop that here as it is.",
  },
  {
    q: "What actually gets sent to your server?",
    a: "Film identifiers and their titles and years, so we can look up who made them. Never your ratings, diary dates, reviews or username. All the analysis runs in your browser tab.",
  },
  {
    q: "Why didn't I get a stat my friend got?",
    a: "Every stat has a minimum sample. A rhythm stat needs a hundred reliably dated diary entries; a taste stat might need forty ratings. Your results page lists each one that was held back and exactly what it needed.",
  },
  {
    q: "Does it cover TV?",
    a: "No. Films only. Series in your export won't match, and the results page tells you how many that was.",
  },
  {
    q: "Why does the first upload take a minute?",
    a: "Films we've never seen are looked up on TMDB the first time anyone uploads them. After that they're cached, so repeat uploads, and everyone else with the same films, are near-instant.",
  },
  {
    q: "Is it free?",
    a: "Yes, and it has to stay that way: TMDB's data is free for non-commercial use.",
  },
];

export function Home({ hasResults }: { hasResults: boolean }) {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="badge">
              <span className="badge-dot" /> Free · No account · Runs in your browser
            </p>
            <h1 className="display">See what your films say about you.</h1>
            <p className="lede">
              Letterboxd counts what you watched. filmprint reads it: {live.length} stats on how you rate, what you
              reward, and where you split from the crowd.
            </p>
            <div className="actions">
              <Link to="/start" className="btn btn-primary btn-lg">
                Upload your export <span aria-hidden>→</span>
              </Link>
              {hasResults ? (
                <Link to="/you" className="btn btn-lg">
                  Back to your results
                </Link>
              ) : (
                <Link to="/stats" className="btn btn-lg">
                  Browse the stats
                </Link>
              )}
            </div>
            <p className="fineprint mono">Takes about a minute. Works with any Letterboxd account.</p>
          </div>
          <ExampleCard />
        </div>
      </section>

      <section className="section" id="how">
        <div className="container">
          <div className="section-head">
            <h2 className="h2">Three steps. No sign-up.</h2>
            <p className="lede">Your export already has everything. You just haven't seen it laid out.</p>
          </div>
          <ol className="steps-grid">
            <li className="step">
              <span className="step-n mono">01</span>
              <h3>Export from Letterboxd</h3>
              <p>
                Settings → Data → Export your data. You get a zip file; don't unzip it.
              </p>
            </li>
            <li className="step">
              <span className="step-n mono">02</span>
              <h3>Drop the zip here</h3>
              <p>We read the CSVs inside it in your browser. Only film titles go out, to look up directors and casts.</p>
            </li>
            <li className="step">
              <span className="step-n mono">03</span>
              <h3>Read your filmprint</h3>
              <p>Your strongest findings first, then every stat by category, each with the chart it's built on.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head section-head-row">
            <div>
              <h2 className="h2">Five ways in.</h2>
              <p className="lede">Every stat compares two things. None of them are totals.</p>
            </div>
            <Link to="/stats" className="see-all">
              All {STATS.length} stats <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="cat-grid">
            {CATEGORIES.map((c) => {
              const inCat = STATS.filter((s) => s.category === c.id);
              return (
                <Link key={c.id} to={`/stats?c=${c.slug}`} className="cat-card">
                  <div className="cat-card-top">
                    <h3>{c.label}</h3>
                    <span className="count mono">{inCat.length}</span>
                  </div>
                  <p>{c.blurb}</p>
                  <ul>
                    {inCat.filter((s) => !s.blocked).slice(0, 3).map((s) => (
                      <li key={s.id}>{s.name}</li>
                    ))}
                  </ul>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <p className="eyebrow">Privacy</p>
            <h2 className="h2">Private by construction.</h2>
            <p className="lede">
              The stats run in your tab. To look up who made each film, the page sends one thing: the films themselves.
              This is the whole request.
            </p>
            <Link to="/privacy" className="see-all">
              How your data is handled <span aria-hidden>→</span>
            </Link>
          </div>
          <figure className="code-card">
            <figcaption className="mono">POST /api/films</figcaption>
            <pre>
              <code>{`{
  "filmKeys": ["boxd:2b0k", "boxd:1Tzm", …],
  "titles": {
    "boxd:2b0k": ["Parasite", 2019],
    "boxd:1Tzm": ["Whiplash", 2014]
  }
}`}</code>
            </pre>
            <p className="code-note">
              No ratings. No dates. No reviews. The server ignores any other field, and a test proves it.
            </p>
          </figure>
        </div>
      </section>

      <section className="section section-alt" id="faq">
        <div className="container split split-faq">
          <div>
            <h2 className="h2">Before you upload.</h2>
            <p className="lede">What people ask first.</p>
          </div>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="closer">
            <h2 className="h2">Your films have been talking.</h2>
            <p className="lede">It takes a minute to hear what they've been saying.</p>
            <Link to="/start" className="btn btn-primary btn-lg">
              Upload your export <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
