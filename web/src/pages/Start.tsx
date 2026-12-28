import { useRef, useState } from "react";
import type { RunState } from "../App.tsx";
import { Link } from "../router.tsx";

export function Start({ run, onFiles }: { run: RunState; onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const working = run.kind === "working";

  return (
    <section className="wrap band">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">Upload</span>
          <span className="eyebrow">One zip</span>
        </div>
        <div className="split-body upload-grid">
          <div>
            <h1 className="h1">Drop in your export.</h1>
            <p className="lede gap-sm">One file from Letterboxd. Everything else happens in this tab.</p>
            <ol className="howto">
              <li>
                <div>
                  <b>Open your data settings</b>
                  <p>
                    <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noreferrer">
                      letterboxd.com/settings/data
                    </a>
                    . Free accounts work.
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <b>Click "Export your data"</b>
                  <p>You'll get a .zip file. Leave it zipped.</p>
                </div>
              </li>
              <li>
                <div>
                  <b>Drop it here</b>
                  <p>Loose CSVs work too. ratings.csv alone is enough to start.</p>
                </div>
              </li>
            </ol>
          </div>

          <div>
            {working ? (
              <div className="reading" aria-live="polite">
                <span className="eyebrow pulse">Reading your films</span>
                <div>
                  <p className="reading-count">{run.pct == null ? "…" : `${Math.round(run.pct * 100)}%`}</p>
                  <p className="mono muted gap-sm">{run.note}</p>
                </div>
                <div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label="Looking up films"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={run.pct == null ? undefined : Math.round(run.pct * 100)}
                  >
                    <i style={{ width: `${(run.pct ?? 0.03) * 100}%` }} />
                  </div>
                  <p className="muted small gap-sm">A big first upload takes a minute or two. Keep this tab open.</p>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="drop"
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
                  <span className="eyebrow">{over ? "Let go" : "Drop zone"}</span>
                  <span className="drop-head">
                    Drop the zip
                    <br />
                    anywhere in here.
                  </span>
                  <span className="drop-foot">
                    <span>
                      or <u>choose a file</u>
                    </span>
                    <span>.zip or .csv</span>
                  </span>
                </button>
                <input ref={input} type="file" accept=".zip,.csv" multiple hidden onChange={(e) => onFiles([...(e.target.files ?? [])])} />
                {run.kind === "error" ? (
                  <p className="alert" role="alert">
                    <b>Couldn't read that.</b> {run.message}
                  </p>
                ) : null}
              </>
            )}
            <p className="privacy-note">
              Ratings, dates and reviews stay in this browser.{" "}
              <Link to="/privacy" className="link">
                What we send
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
