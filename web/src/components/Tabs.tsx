import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "../router.tsx";

export type PillItem = { to: string; label: ReactNode; current: boolean };

/**
 * A row of links with an accent bar that slides under the current one. Used for
 * the header nav, catalog filters and result tabs. With no current item the bar
 * fades out.
 */
export function Tabs({ items, label, className = "" }: { items: PillItem[]; label: string; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [slide, setSlide] = useState<{ x: number; w: number } | null>(null);
  const key = items.map((i) => `${i.to}:${i.current}`).join("|");

  useLayoutEffect(() => {
    const measure = () => {
      const cur = ref.current?.querySelector<HTMLElement>('a[aria-current="page"]');
      setSlide(cur ? { x: cur.offsetLeft, w: cur.offsetWidth } : null);
    };
    measure();
    // Webfonts change link widths after first paint.
    void document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [key]);

  return (
    <nav ref={ref} aria-label={label} className={`tabset ${className}`}>
      <span
        className="tab-bar"
        aria-hidden
        data-on={slide != null}
        style={slide ? ({ "--x": `${slide.x}px`, "--w": `${slide.w}px` } as React.CSSProperties) : undefined}
      />
      {items.map((i) => (
        <Link key={i.to} to={i.to} aria-current={i.current ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
