import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
// Self-hosted on purpose: a font CDN request would leak visitors to a third party
// on a page that promises nothing leaves the browser but film titles.
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/bodoni-moda/opsz-italic.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<App />);
