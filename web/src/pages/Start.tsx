/**
 * Accepts the export three ways: the .zip Letterboxd gives you, the unzipped
 * "...-utc" folder (dropped, or picked with the folder picker), or loose CSVs.
 * Whatever comes in is handed to App's upload(); this page only collects files and
 * shows progress or an error.
 */
import { useRef, useState } from "react";
import type { RunState } from "../App.tsx";
import { Link } from "../router.tsx";
import { filesFromDrop } from "../lib/analyze.ts";

export function Start({ run, onFiles }: { run: RunState; onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const working = run.kind === "working";

  return (
    <section className="wrap band">
      <div className="split">
        <div className="split-label">
          <span className="eyebrow">Upload</span>
          <span className="eyebrow">Zip or folder</span>
        </div>
        <div className="split-body upload-grid">
          <div>
            <h1 className="h1">Drop in your export.</h1>
            <p className="lede gap-sm">One export from Letterboxd, zipped or not. Everything else happens in this tab.</p>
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
                  <p>You'll get a .zip, or a folder ending in "utc" if your browser unzips it. Either works.</p>
                </div>
              </li>
              <li>
                <div>
                  <b>Drop the zip or the folder here</b>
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
                    filesFromDrop(e.dataTransfer).then(onFiles, () => onFiles([...e.dataTransfer.files]));
                  }}
                >
                  <span className="eyebrow">{over ? "Let go" : "Drop zone"}</span>
                  <span className="drop-head">
                    Drop the zip or folder
                    <br />
                    anywhere in here.
                  </span>
                  <span className="drop-foot">
                    <span>
                      or <u>choose a file</u>
                    </span>
                    <span>.zip, folder or .csv</span>
                  </span>
                </button>
                <input ref={input} type="file" accept=".zip,.csv" multiple hidden onChange={(e) => onFiles([...(e.target.files ?? [])])} />
                <p className="small muted gap-sm">
                  Got a folder instead?{" "}
                  <button type="button" className="link" onClick={() => folderInput.current?.click()}>
                    Choose the folder
                  </button>
                </p>
                <input
                  ref={(el) => {
                    folderInput.current = el;
                    el?.setAttribute("webkitdirectory", ""); // not in React's typings
                  }}
                  type="file"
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
