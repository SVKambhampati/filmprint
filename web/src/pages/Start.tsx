import { useRef, useState } from "react";
import type { RunState } from "../App.tsx";
import { Link } from "../router.tsx";

export function Start({ run, onFiles }: { run: RunState; onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const working = run.kind === "working";

  return (
    <section className="container section start">
      <div className="start-copy">
        <p className="eyebrow">Upload</p>
        <h1 className="h1">Drop in your export.</h1>
        <p className="lede">One zip from Letterboxd. Everything else happens in this tab.</p>

        <ol className="checklist">
          <li>
            <span className="step-n mono">01</span>
            <div>
              <b>Open your Letterboxd data settings</b>
              <p>
                <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noreferrer">
                  letterboxd.com/settings/data
                </a>{" "}
                (Settings → Data). Works on free accounts.
              </p>
            </div>
          </li>
          <li>
            <span className="step-n mono">02</span>
            <div>
              <b>Click "Export your data"</b>
              <p>You'll get a .zip file. Leave it zipped.</p>
            </div>
          </li>
          <li>
            <span className="step-n mono">03</span>
            <div>
              <b>Drop it on the right</b>
              <p>Or loose CSVs, if you already unzipped it. ratings.csv alone is enough to start.</p>
            </div>
          </li>
        </ol>
      </div>

      <div className="start-panel">
        {working ? (
          <div className="upload-card working" aria-live="polite">
            <div className="spinner" aria-hidden />
            <h2 className="h3">Reading your films</h2>
            <p className="mono muted">{run.note}</p>
            <div
              className="progress"
              role="progressbar"
              aria-label="Looking up films"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={run.pct == null ? undefined : Math.round(run.pct * 100)}
            >
              <i style={{ width: `${(run.pct ?? 0.04) * 100}%` }} />
            </div>
            <p className="muted small">The first upload of a big library takes a minute or two. Keep this tab open.</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="upload-card dropzone"
              data-over={over}
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                onFiles([...e.dataTransfer.files]);
              }}
            >
              <span className="drop-icon" aria-hidden>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                </svg>
              </span>
              <span className="drop-head">Drop your export here</span>
              <span className="drop-sub">
                or <u>choose a file</u> · .zip or .csv
              </span>
            </button>
            <input
              ref={input}
              type="file"
              accept=".zip,.csv"
              multiple
              hidden
              onChange={(e) => onFiles([...(e.target.files ?? [])])}
            />
            {run.kind === "error" ? (
              <p className="alert" role="alert">
                <b>Couldn't read that.</b> {run.message}
              </p>
            ) : null}
          </>
        )}
        <p className="privacy-note">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>
            Ratings, dates and reviews stay in this browser. <Link to="/privacy">What we send →</Link>
          </span>
        </p>
      </div>
    </section>
  );
}
