/**
 * Light / dark / system. The resolved theme lives on <html data-theme>, set
 * before first paint by the inline script in index.html so there is no flash.
 */
import { useEffect, useState } from "react";

export type ThemePref = "system" | "light" | "dark";
const KEY = "filmprint-theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function apply(pref: ThemePref): void {
  const dark = pref === "dark" || (pref === "system" && media().matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

const EVENT = "filmprint:theme";
const read = (): ThemePref => (localStorage.getItem(KEY) as ThemePref | null) ?? "system";

function setPref(pref: ThemePref): void {
  if (pref === "system") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, pref);
  apply(pref);
  window.dispatchEvent(new Event(EVENT));
}

// Follow the OS while the preference is "system".
media().addEventListener("change", () => read() === "system" && apply("system"));

/** Every toggle on the page reads the same stored preference. */
export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, set] = useState<ThemePref>(read);
  useEffect(() => {
    const on = () => set(read());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [pref, setPref];
}

const ORDER: ThemePref[] = ["system", "light", "dark"];
const ICONS: Record<ThemePref, string> = {
  light: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  system: "M12 3a9 9 0 1 0 0 18V3Z M12 3a9 9 0 0 1 0 18",
  dark: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z",
};
const NAMES: Record<ThemePref, string> = { system: "Theme: match system", light: "Theme: light", dark: "Theme: dark" };

/** One button that cycles system → light → dark; its icon and label say which is on. */
export function ThemeToggle() {
  const [pref, setPref] = useTheme();
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length]!;
  return (
    <button type="button" className="theme-btn" aria-label={`${NAMES[pref]}. Switch to ${next}.`} title={NAMES[pref]} onClick={() => setPref(next)}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d={ICONS[pref]} />
      </svg>
    </button>
  );
}
