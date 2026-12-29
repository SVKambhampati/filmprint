/**
 * "Wrapped": your year in film as a full-screen story. Slides advance on their
 * own (with a pause button), or by tap, arrow keys and swipe. Every graphic is
 * drawn from src/stats/wrapped.ts; slides whose fact didn't clear its sample
 * gate are simply left out.
 *
 * Motion is CSS keyframes that replay because each slide remounts (key={i}).
 * Under prefers-reduced-motion the CSS drops them and nothing auto-advances.
 *
 * "Save image" draws a summary card on a <canvas> and downloads it. Nothing is
 * uploaded: the PNG never leaves this tab until you share it yourself.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Analysis } from "../lib/analyze.ts";
import { navigate } from "../router.tsx";
import { StatVisual, HAS_VISUAL } from "../viz/StatVisual.tsx";
import { MONTH_NAMES, WRAPPED_MIN_ENTRIES, wrapped, wrappedYears, type Wrapped as W } from "../../../src/stats/wrapped.ts";

const SLIDE_MS = 6500;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const hours = (min: number) => Math.round(min / 60);

type Slide = { tone: "ink" | "cobalt" | "paper"; label: string; body: ReactNode };

/** Counts up from 0 once mounted; shows the final value straight away under reduced motion. */
function Count({ to }: { to: number }) {
  const [n, setN] = useState(() => (reduced() ? to : 0));
  useEffect(() => {
    if (reduced()) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400);
      setN(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n.toLocaleString()}</>;
}

const FilmStrip = () => (
  <div className="w-strip" aria-hidden>
    {Array.from({ length: 2 }, (_, k) => (
      <svg key={k} viewBox="0 0 800 120" preserveAspectRatio="none">
        <rect width="800" height="120" fill="currentColor" />
        {Array.from({ length: 20 }, (_, i) => (
          <g key={i} fill="var(--wbg)">
            <rect x={i * 40 + 12} y="8" width="16" height="12" rx="3" />
            <rect x={i * 40 + 12} y="100" width="16" height="12" rx="3" />
          </g>
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x={i * 160 + 10} y="30" width="140" height="60" rx="6" fill="var(--wbg)" opacity="0.18" />
        ))}
      </svg>
    ))}
  </div>
);

function slidesFor(w: W, a: Analysis): Slide[] {
  const s: Slide[] = [];
  s.push({
    tone: "ink",
    label: `Your ${w.year} in film`,
    body: (
      <>
        <FilmStrip />
        <h2 className="w-big w-rise">
          <span>Your</span>
          <span>{w.year}</span>
          <span><em>in film</em></span>
        </h2>
        <p className="w-note w-rise" style={{ animationDelay: "600ms" }}>Tap, swipe or use the arrow keys.</p>
      </>
    ),
  });

  const tiles = Math.min(w.entries, 400);
  s.push({
    tone: "cobalt",
    label: "Films logged",
    body: (
      <>
        <p className="w-kicker">You logged</p>
        <p className="w-big"><Count to={w.entries} /><span className="w-unit">films</span></p>
        <div className="w-tiles" aria-hidden>
          {Array.from({ length: tiles }, (_, i) => (
            <i key={i} style={{ animationDelay: `${300 + (i / tiles) * 1400}ms` }} />
          ))}
        </div>
        <p className="w-note">
          {hours(w.minutes).toLocaleString()} hours, about {Math.round(w.minutes / 1440)} days of your year in the dark.
          {w.rewatches > 0 ? ` ${w.rewatches} were rewatches.` : ""}
        </p>
      </>
    ),
  });

  const peak = Math.max(...w.perMonth);
  const empty = w.perMonth.filter((n) => n === 0).length;
  s.push({
    tone: "paper",
    label: "Busiest month",
    body: (
      <>
        <p className="w-kicker">Your busiest month</p>
        <p className="w-mid">{MONTH_NAMES[w.busiestMonth]}</p>
        <div className="w-months" aria-hidden>
          {w.perMonth.map((n, i) => (
            <div key={i}>
              <i className={i === w.busiestMonth ? "hot" : undefined} style={{ height: `${(n / peak) * 100}%`, animationDelay: `${200 + i * 70}ms` }} />
              <span>{MONTH_NAMES[i]![0]}</span>
            </div>
          ))}
        </div>
        <p className="w-note">
          {peak} films in {MONTH_NAMES[w.busiestMonth]}.{" "}
          {empty > 0 ? `${empty} ${empty === 1 ? "month" : "months"} with nothing logged.` : `The quietest month had ${Math.min(...w.perMonth)}.`}
        </p>
      </>
    ),
  });

  if (w.genres.length > 0) {
    const g0 = w.genres[0]!.n;
    s.push({
      tone: "cobalt",
      label: "Top genre",
      body: (
        <>
          <p className="w-kicker">Your genre was</p>
          <p className="w-mid w-rise">{w.genres[0]!.name}</p>
          <ol className="w-hbars">
            {w.genres.map((g, i) => (
              <li key={g.name}>
                <span>{g.name}</span>
                <i style={{ width: `${(g.n / g0) * 100}%`, animationDelay: `${300 + i * 120}ms` }} />
                <b>{g.n}</b>
              </li>
            ))}
          </ol>
        </>
      ),
    });
  }

  for (const [who, kicker] of [[w.director, "Most-watched director"], [w.actor, "Most-watched actor"]] as const) {
    if (!who) continue;
    s.push({
      tone: kicker.includes("director") ? "ink" : "cobalt",
      label: kicker,
      body: (
        <>
          <p className="w-kicker">{kicker}</p>
          <p className="w-mid w-rise">{who.name}</p>
          <ul className="w-frames">
            {who.films.slice(0, 6).map((title, i) => (
              <li key={title} style={{ animationDelay: `${300 + i * 140}ms`, rotate: `${((i * 37) % 13) - 6}deg` }}>
                {title}
              </li>
            ))}
          </ul>
          <p className="w-note">{who.n} of your films this year{who.films.length > 6 ? `, ${who.films.length - 6} more not shown` : ""}.</p>
        </>
      ),
    });
  }

  if (w.top) {
    const full = Math.floor(w.top.rating);
    s.push({
      tone: "paper",
      label: "Top of the year",
      body: (
        <>
          <p className="w-kicker">{w.fiveStars > 1 ? "Your first five stars of the year" : "Top of the year"}</p>
          <p className="w-mid w-rise">{w.top.name}</p>
          <div className="w-stars" aria-label={`${w.top.rating} stars`}>
            {Array.from({ length: full }, (_, i) => (
              <span key={i} style={{ animationDelay: `${400 + i * 180}ms` }}>★</span>
            ))}
            {w.top.rating % 1 ? <span style={{ animationDelay: `${400 + full * 180}ms` }}>½</span> : null}
          </div>
          <p className="w-note">
            {w.fiveStars > 1 ? `One of ${w.fiveStars} films you gave five stars.` : w.fiveStars === 1 ? "Your only five-star film of the year." : "Your highest rating of the year."}
          </p>
        </>
      ),
    });
  }

  if (w.personality) {
    const max = Math.max(...w.histogram);
    s.push({
      tone: "ink",
      label: "Rating personality",
      body: (
        <>
          <p className="w-kicker">Your rating personality</p>
          <p className="w-mid w-rise">{w.personality.label}</p>
          <div className="w-hist" aria-hidden>
            {w.histogram.map((n, i) => (
              <div key={i}>
                <i style={{ height: `${(n / max) * 100}%`, animationDelay: `${300 + i * 80}ms` }} />
                <span>{i % 2 ? `${(i + 1) / 2}★` : ""}</span>
              </div>
            ))}
          </div>
          <p className="w-note">{w.personality.line}</p>
        </>
      ),
    });
  }

  // Prefer a finding that has a chart, so this slide is a picture too.
  const found = a.page.hero.filter((h) => h.finding !== "none");
  const finding = found.find((h) => HAS_VISUAL(h.def.id)) ?? found[0];
  if (finding) {
    s.push({
      tone: "cobalt",
      label: "One more thing",
      body: (
        <>
          <p className="w-kicker">One more thing, from your whole library</p>
          <p className="w-mid w-rise w-finding">{finding.title}</p>
          <p className="w-note">{finding.copy}</p>
          {HAS_VISUAL(finding.def.id) ? (
            <div className="w-card">
              <StatVisual id={finding.def.id} data={finding.result.data} />
            </div>
          ) : null}
        </>
      ),
    });
  }
  return s;
}

/** Draw the summary card as a PNG data URL. Runs entirely in this tab. */
async function drawCard(w: W): Promise<string> {
  await document.fonts.load("400 100px Anton");
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d")!;
  g.fillStyle = v("--accent");
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = v("--on-accent");
  g.font = '36px "IBM Plex Mono", monospace';
  g.fillText(`FILMPRINT · ${w.year}`, 90, 150);
  const lines = [
    `${w.entries} films`,
    `${hours(w.minutes)} hours`,
    w.genres[0]?.name,
    w.director?.name,
    w.top ? `Top: ${w.top.name}` : undefined,
  ].filter((x): x is string => !!x);
  let y = 420;
  for (const line of lines) {
    let size = 150;
    g.font = `${size}px Anton, Impact, sans-serif`;
    while (g.measureText(line.toUpperCase()).width > 900 && size > 60) g.font = `${(size -= 6)}px Anton, Impact, sans-serif`;
    g.fillText(line.toUpperCase(), 90, y);
    y += size + 30;
  }
  const peak = Math.max(...w.perMonth);
  w.perMonth.forEach((n, i) => {
    const h = (n / peak) * 260;
    g.fillRect(90 + i * 76, 1730 - h, 56, h);
  });
  g.font = '28px "IBM Plex Mono", monospace';
  w.perMonth.forEach((_, i) => g.fillText(MONTH_NAMES[i]![0]!, 108 + i * 76, 1790));
  return c.toDataURL("image/png");
}

/** The closing slide: the summary, a preview of the image card, and the actions. */
function EndSlide({ w, years, onReplay }: { w: W; years: { year: number }[]; onReplay: () => void }) {
  const [card, setCard] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void drawCard(w).then((url) => live && setCard(url));
    return () => void (live = false);
  }, [w]);
  return (
    <div className="w-slide w-end">
      <div className="w-end-text">
        <p className="w-kicker">Your {w.year}, wrapped</p>
        <div className="w-summary w-rise">
          <span>{w.entries} films</span>
          <span>{hours(w.minutes)} hours</span>
          {w.genres[0] ? <span>{w.genres[0].name}</span> : null}
          {w.director ? <span>{w.director.name}</span> : null}
        </div>
        <div className="w-actions">
          {card ? (
            <a className="btn" href={card} download={`filmprint-${w.year}.png`}>
              Save image
            </a>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onReplay}>
            Replay
          </button>
          {years.length > 1 ? (
            <label className="w-year">
              <span className="eyebrow">Year</span>
              <select value={w.year} onChange={(e) => navigate(`/you/wrapped?year=${e.target.value}`, { replace: true })}>
                {years.map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.year}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
        <p className="w-note">The image is drawn in your browser and saved straight to your device.</p>
      </div>
      {card ? <img className="w-preview" src={card} alt="" /> : null}
    </div>
  );
}

export function Wrapped({ analysis, year: asked }: { analysis: Analysis; year: number | null }) {
  const years = wrappedYears(analysis.ctx);
  const year = years.find((y) => y.year === asked)?.year ?? years[0]?.year ?? null;
  const w = year != null ? wrapped(analysis.ctx, year) : null;
  const slides = w ? slidesFor(w, analysis) : [];
  const total = slides.length + 1; // + the closing card
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(reduced);
  const root = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const close = () => navigate("/you");
  const go = (d: number) => setI((x) => Math.max(0, Math.min(total - 1, x + d)));

  useEffect(() => setI(0), [year]);
  useEffect(() => {
    root.current?.focus();
    document.body.style.overflow = "hidden";
    return () => void (document.body.style.overflow = "");
  }, []);
  useEffect(() => {
    if (paused || i >= total - 1) return;
    const t = setTimeout(() => go(1), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, paused, total]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === " " && e.target === root.current) {
      e.preventDefault();
      setPaused((p) => !p);
    }
  };

  const last = i === total - 1;
  const tone = !w ? "ink" : last ? "cobalt" : slides[i]!.tone;

  // Portalled to <body>: the page's entry animation would otherwise trap position: fixed.
  return createPortal(
    <div
      ref={root}
      className={`wrapped w-${tone}${paused ? " is-paused" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={w ? `Your ${w.year} in film` : "Wrapped"}
      tabIndex={-1}
      onKeyDown={onKey}
      onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const start = swipe.current;
        swipe.current = null;
        if (start == null || (e.target as HTMLElement).closest("button, a, select")) return;
        const dx = e.clientX - start.x;
        if (Math.abs(e.clientY - start.y) > 30) return; // a scroll, not a tap
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        else go(e.clientX < window.innerWidth / 3 ? -1 : 1);
      }}
    >
      <div className="w-top">
        {w ? (
          <div className="w-progress" aria-hidden>
            {Array.from({ length: total }, (_, k) => (
              <i key={k} className={k < i ? "done" : k === i ? "now" : undefined} style={{ animationDuration: `${SLIDE_MS}ms` }} />
            ))}
          </div>
        ) : null}
        <div className="w-controls">
          <span className="w-brand">filmprint · wrapped</span>
          {w ? (
            <button type="button" className="w-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
              {paused ? "Play" : "Pause"}
            </button>
          ) : null}
          <button type="button" className="w-btn" onClick={close}>
            Close
          </button>
        </div>
      </div>

      <div className="w-stage" aria-live="polite">
        {!w ? (
          <div className="w-slide" key="none">
            <p className="w-kicker">Not shown</p>
            <p className="w-mid">Not enough dates yet.</p>
            <p className="w-note">
              Wrapped needs {WRAPPED_MIN_ENTRIES} reliably dated diary entries in one calendar year. Ratings without a diary
              entry have no date, and backfilled entries are left out because their dates are guesses.
            </p>
          </div>
        ) : last ? (
          <EndSlide key="end" w={w} years={years} onReplay={() => setI(0)} />
        ) : (
          <div className="w-slide" key={`${year}-${i}`} aria-label={slides[i]!.label}>
            {slides[i]!.body}
          </div>
        )}
      </div>

      {w ? (
        <div className="w-nav">
          <button type="button" className="w-btn" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous slide">
            ←
          </button>
          <span className="w-count">
            {i + 1} / {total}
          </span>
          <button type="button" className="w-btn" onClick={() => go(1)} disabled={last} aria-label="Next slide">
            →
          </button>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
