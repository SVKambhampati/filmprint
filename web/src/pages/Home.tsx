/**
 * The landing page: the pitch, a sample finding drawn with made-up numbers, and links into the stats catalog.
 */
import { Link } from "../router.tsx";
import { CATEGORIES, STATS } from "../content.ts";
import { Columns } from "../viz/Primitives.tsx";
import { PositionScales } from "../viz/Scatter.tsx";
import { Stickers } from "../components/Stickers.tsx";

const live = STATS.filter((s) => !s.blocked);

/**
 * Two findings drawn the way the results page draws them. Every number is made
 * up and the label says so: it is a picture of the product, not anyone's data.
 */
const HIST = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((r, i) => ({
  label: String(r),
  value: [2, 3, 4, 9, 14, 31, 58, 74, 41, 22][i]!,
  emphasis: r === 4,
  sub: `${r}★`,
}));

/** The hero's right-hand side: one finding, the way the results page draws it. */
function HeroSample() {
  return (
    <figure className="hero-sample" aria-label="An example finding, with made-up numbers">
      <figcaption className="eyebrow">Example finding · invented numbers</figcaption>
      <p className="h3">Your scale has collapsed.</p>
      <div className="hero-figure">
        <b>
          2.1<i>/ 3.3 bits</i>
        </b>
        <span>of the five-star scale in use</span>
      </div>
      <Columns data={HIST} highlightLabel="4" height={120} />
      <p className="specimen-note">Almost everything lands between 3½ and 4½. A four from you means less than you think.</p>
    </figure>
  );
}

function Specimen() {
  return (
    <div className="specimen">
      <div>
        <h3 className="h3">Harsh, not contrarian.</h3>
        <p className="specimen-note">You score films lower than most people, but you rank them in nearly the same order.</p>
      </div>
      <div>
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
            {
              measure: "How you order films vs. the crowd",
              value: 0.71,
              domain: [0, 1],
              poles: ["different order", "same order"],
              reference: 0.6,
              referenceLabel: "typical",
              format: (n) => n.toFixed(2),
              verdict: "agrees",
            },
          ]}
        />
      </div>
    </div>
  );
}

const NOTES: { q: string; a: string }[] = [
  { q: "Do I need Letterboxd Pro?", a: "No. Every account can export: Settings → Data → Export your data. Drop the zip as it is." },
  {
    q: "Why didn't I get a stat my friend got?",
    a: "Each stat has a minimum sample. Your results list every one that was held back and exactly what it needed.",
  },
  { q: "Does it cover TV?", a: "No, films only. Series won't match, and your results say how many that was." },
  {
    q: "Why does the first upload take a minute?",
    a: "Films nobody has uploaded before are looked up on TMDB once, then cached. Repeat uploads are near-instant.",
  },
  { q: "Is it free?", a: "Yes, and it has to stay that way: TMDB's data is free for non-commercial use." },
  { q: "Is anything saved?", a: "Not about you. Close the tab and your results are gone. That's the design, not a bug." },
];

export function Home({ hasResults }: { hasResults: boolean }) {
  return (
    <>
      <section className="hero">
        <Stickers set="home" />
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">For your Letterboxd export</p>
            <h1 className="display">
              Your films,<br /> <em>read closely.</em>
            </h1>
            <p className="lede">
              Letterboxd counts what you watched. filmprint reads it: how you rate, what you reward, and where you part ways
              with everyone else.
            </p>
            <div className="hero-actions">
              <Link to="/start" className="btn">
                Upload your export <span aria-hidden>→</span>
              </Link>
              {hasResults ? (
                <Link to="/you" className="link">
                  Back to your results
                </Link>
              ) : (
                <Link to="/stats" className="link">
                  Browse the {live.length} stats
                </Link>
              )}
            </div>
          </div>
          <HeroSample />
        </div>
        <div className="wrap">
          <p className="hero-meta">
            <span>About a minute, zip to results</span>
            <span>No account, no cookies, no trackers</span>
            <span>Your ratings never leave the browser</span>
          </p>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="split-label">
            <span className="eyebrow">Another example</span>
            <span className="eyebrow">Invented numbers</span>
          </div>
          <div className="split-body">
            <Specimen />
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="split-label">
            <span className="eyebrow">What it reads</span>
            <span className="eyebrow">{CATEGORIES.length} sections</span>
          </div>
          <div className="split-body">
            <h2 className="h2">Every stat compares two things. None of them are totals.</h2>
            <ul className="listing gap-top">
              {CATEGORIES.map((c, i) => {
                const inCat = STATS.filter((s) => s.category === c.id);
                return (
                  <li key={c.id}>
                    <Link to={`/stats?c=${c.slug}`} className="row row-wide">
                      <span className="row-title">{c.label}</span>
                      <span className="row-text">{c.blurb}</span>
                      <span className="row-sub">
                        {inCat
                          .filter((s) => !s.blocked)
                          .slice(0, 3)
                          .map((s) => s.name)
                          .join(" · ")}
                      </span>
                      <span className="row-go" aria-hidden>
                        {inCat.length} →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="split-label">
            <span className="eyebrow">Privacy</span>
          </div>
          <div className="split-body">
            <h2 className="h2">The analysis runs in your tab. Only the films leave it.</h2>
            <div className="ledger gap-top">
              <div>
                <h3>Stays in your browser</h3>
                <ul>
                  <li>Ratings and half-stars</li>
                  <li>Diary dates and rewatches</li>
                  <li>Reviews, tags and watchlist</li>
                  <li>Your username</li>
                </ul>
              </div>
              <div className="sent">
                <h3>Sent, to look up who made each film</h3>
                <ul>
                  <li>Letterboxd film id</li>
                  <li>Title and release year</li>
                </ul>
                <div className="request">
                  <span className="eyebrow">The whole request</span>
                  <pre>
                    <code>{`POST /api/films
{ "filmKeys": ["boxd:2b0k"],
  "titles": { "boxd:2b0k": ["Parasite", 2019] } }`}</code>
                  </pre>
                </div>
              </div>
            </div>
            <p className="gap-top">
              <Link to="/privacy" className="link">
                How your data is handled
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div className="split-label">
            <span className="eyebrow">Notes</span>
          </div>
          <div className="split-body notes">
            {NOTES.map((n) => (
              <div key={n.q}>
                <h3>{n.q}</h3>
                <p>{n.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
