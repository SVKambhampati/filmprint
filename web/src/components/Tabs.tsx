import type { ReactNode } from "react";
import { Link } from "../router.tsx";

export type PillItem = { to: string; label: ReactNode; current: boolean };

/**
 * A row of outlined pill links; the current one is filled. Used for the header
 * nav, catalog filters and result tabs.
 */
export function Tabs({ items, label, className = "" }: { items: PillItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={`tabset ${className}`}>
      {items.map((i) => (
        <Link key={i.to} to={i.to} aria-current={i.current ? "page" : undefined}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
