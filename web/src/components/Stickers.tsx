/**
 * Cut-out film stickers scattered over a page header: a ticket stub, a rating
 * seal, a film frame and a popcorn bucket. Purely decorative (aria-hidden), and
 * hidden on narrow screens by CSS. Colours come from theme tokens via the stk-*
 * classes in styles.css, so they follow light and dark mode.
 */
import type { CSSProperties } from "react";

const Ticket = () => (
  <svg width="170" height="86" viewBox="0 0 170 86">
    <path className="stk-accent stk-line" d="M8 4h154a4 4 0 0 1 4 4v20a14 14 0 0 0 0 30v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V58a14 14 0 0 0 0-30V8a4 4 0 0 1 4-4z" />
    <path d="M120 10v66" stroke="var(--on-accent)" strokeWidth="2" strokeDasharray="4 5" />
    <text className="stk-on-accent" x="62" y="40" textAnchor="middle" fontFamily="Anton, Impact" fontSize="20">ADMIT</text>
    <text className="stk-on-accent" x="62" y="64" textAnchor="middle" fontFamily="Anton, Impact" fontSize="20">ONE</text>
    <text className="stk-on-accent" x="143" y="50" textAnchor="middle" fontFamily="Anton, Impact" fontSize="15" transform="rotate(-90 143 46)">NO 0237</text>
  </svg>
);

const Seal = () => (
  <svg width="118" height="118" viewBox="0 0 118 118">
    <path className="stk-paper stk-line" d="M59 4l9 13 15-5 3 15 16 2-4 15 13 9-10 12 6 15-15 4-1 16-15-3-8 14-12-9-12 9-8-14-15 3-1-16-15-4 6-15-10-12 13-9-4-15 16-2 3-15 15 5z" />
    <text className="stk-ink" x="59" y="58" textAnchor="middle" fontFamily="Anton, Impact" fontSize="30">4.5</text>
    <text className="stk-ink" x="59" y="80" textAnchor="middle" fontFamily="Anton, Impact" fontSize="16">★★★★½</text>
  </svg>
);

const Frame = () => (
  <svg width="112" height="128" viewBox="0 0 112 128">
    <rect className="stk-grey stk-line" x="3" y="3" width="106" height="122" rx="16" />
    {[0, 1, 2, 3, 4].map((i) => (
      <g key={i} className="stk-ink">
        <rect x="11" y={14 + i * 21} width="10" height="12" rx="3" />
        <rect x="91" y={14 + i * 21} width="10" height="12" rx="3" />
      </g>
    ))}
    <rect className="stk-paper stk-line" x="30" y="18" width="52" height="92" rx="6" />
    <path className="stk-accent" d="M42 50l26 14-26 14z" />
  </svg>
);

const Popcorn = () => (
  <svg width="104" height="122" viewBox="0 0 104 122">
    <circle className="stk-paper stk-line" cx="30" cy="30" r="17" />
    <circle className="stk-paper stk-line" cx="54" cy="20" r="18" />
    <circle className="stk-paper stk-line" cx="76" cy="32" r="16" />
    <path className="stk-paper" d="M14 40h76l-10 78H24z" />
    <path className="stk-accent" d="M30 40h14l-2 78h-9zM60 40h14l-6 78h-9z" />
    <path className="stk-line" fill="none" d="M14 40h76l-10 78H24z" />
  </svg>
);

type Placed = { el: () => React.JSX.Element; style: CSSProperties };

const SETS: Record<"home" | "results", Placed[]> = {
  home: [
    { el: Ticket, style: { left: "46%", top: 38, transform: "rotate(-9deg)" } },
    { el: Popcorn, style: { right: "34%", top: 26, transform: "rotate(-6deg)" } },
    { el: Frame, style: { left: "40%", bottom: 30, transform: "rotate(7deg)" } },
    { el: Seal, style: { right: "3%", bottom: 44, transform: "rotate(11deg)" } },
  ],
  results: [
    { el: Seal, style: { right: "3%", top: 18, transform: "rotate(10deg) scale(0.85)" } },
    { el: Ticket, style: { right: "7%", bottom: 22, transform: "rotate(-6deg) scale(0.85)" } },
  ],
};

export function Stickers({ set }: { set: keyof typeof SETS }) {
  return (
    <>
      {SETS[set].map(({ el: El, style }, i) => (
        <div key={i} className="sticker" style={style} aria-hidden>
          <El />
        </div>
      ))}
    </>
  );
}
