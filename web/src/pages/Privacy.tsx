import { Link } from "../router.tsx";

export function Privacy() {
  return (
    <article className="container section prose-page">
      <p className="eyebrow">Privacy &amp; data</p>
      <h1 className="h1">What leaves your browser.</h1>
      <p className="lede">
        Short version: film titles do, your opinions don't. Here's exactly what happens to a Letterboxd export you drop
        in.
      </p>

      <div className="prose">
        <h2>In your browser</h2>
        <p>
          The zip is opened in the page. Your ratings, diary dates, rewatches, reviews and watchlist are read there, and
          every stat is computed there. None of it is uploaded, and nothing is saved: close the tab and it's gone. That's
          also why reloading your results page asks you to upload again.
        </p>

        <h2>Sent to our server</h2>
        <p>
          To know who directed a film, what genre it is, or how many people have rated it, the page asks our server for
          that film's metadata. The request contains each film's Letterboxd id, title and release year, and nothing else.
          The server reads those fields and ignores any other, and an automated test checks that it does.
        </p>
        <pre className="code-card">
          <code>{`{ "filmKeys": ["boxd:2b0k"], "titles": { "boxd:2b0k": ["Parasite", 2019] } }`}</code>
        </pre>

        <h2>Stored on our server</h2>
        <p>
          The server keeps a shared cache of film metadata: which Letterboxd film is which TMDB film, plus its director,
          cast, genres and so on. That's what makes repeat uploads fast. It isn't linked to you, to an upload, or to
          anyone's ratings. There are no accounts and no analytics.
        </p>

        <h2>Where the film data comes from</h2>
        <p>
          Film metadata comes from{" "}
          <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
            The Movie Database (TMDB)
          </a>
          . This product uses the TMDB API but is not endorsed or certified by TMDB. filmprint is not affiliated with
          Letterboxd.
        </p>

        <h2>Known limits</h2>
        <ul>
          <li>TV series aren't covered. They won't match, and your results say how many didn't.</li>
          <li>
            TMDB's voters skew English-language, so crowd comparisons cover fewer non-English films. The stats that rely
            on the crowd say how much of your library they could use.
          </li>
          <li>
            Watchlist stats can only see your current watchlist. Films you added and later removed aren't in the export.
          </li>
        </ul>
      </div>

      <div className="actions">
        <Link to="/start" className="btn btn-primary">
          Upload your export <span aria-hidden>→</span>
        </Link>
      </div>
    </article>
  );
}
