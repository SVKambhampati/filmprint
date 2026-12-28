/**
 * /privacy: plain-language account of exactly what is sent to the server (film titles) and what never is.
 */
import { Link } from "../router.tsx";

export function Privacy() {
  return (
    <article className="wrap band">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">Privacy &amp; data</span>
        </div>
        <div className="split-body">
          <h1 className="h1">What leaves your browser.</h1>
          <p className="lede">Film titles do. Your opinions don't. Here's exactly what happens to an export you drop in.</p>
        </div>
      </div>

      <div className="prose-rows gap-lg">
        <section>
          <h2>In your browser</h2>
          <div>
            <p>
              The zip is opened in the page. Your ratings, diary dates, rewatches, reviews and watchlist are read there, and
              every stat is computed there. None of it is uploaded, and nothing is saved: close the tab and it's gone. That's
              also why reloading your results asks you to upload again.
            </p>
          </div>
        </section>
        <section>
          <h2>Sent to our server</h2>
          <div>
            <p>
              To know who directed a film, what genre it is, or how many people have rated it, the page asks our server for
              that film's metadata. The request contains each film's Letterboxd id, title and release year, and nothing
              else. The server reads those fields and ignores any other, and an automated test checks that it does.
            </p>
            <pre>
              <code>{`{ "filmKeys": ["boxd:2b0k"], "titles": { "boxd:2b0k": ["Parasite", 2019] } }`}</code>
            </pre>
          </div>
        </section>
        <section>
          <h2>Stored on our server</h2>
          <div>
            <p>
              A shared cache of film metadata: which Letterboxd film is which TMDB film, plus its director, cast, genres and
              so on. That's what makes repeat uploads fast. It isn't linked to you, to an upload, or to anyone's ratings.
              There are no accounts and no analytics.
            </p>
          </div>
        </section>
        <section>
          <h2>Where film data comes from</h2>
          <div>
            <p>
              <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
                The Movie Database (TMDB)
              </a>
              . This product uses the TMDB API but is not endorsed or certified by TMDB. filmprint is not affiliated with
              Letterboxd.
            </p>
          </div>
        </section>
        <section>
          <h2>Known limits</h2>
          <ul>
            <li>TV series aren't covered. They won't match, and your results say how many didn't.</li>
            <li>
              TMDB's voters skew English-language, so crowd comparisons cover fewer non-English films. The stats that rely on
              the crowd say how much of your library they could use.
            </li>
            <li>Watchlist stats see only your current watchlist. Films you added and later removed aren't in the export.</li>
          </ul>
        </section>
      </div>

      <div className="cta-line">
        <p>Satisfied? It takes about a minute.</p>
        <Link to="/start" className="btn">
          Upload your export <span className="arrow" aria-hidden>→</span>
        </Link>
      </div>
    </article>
  );
}
