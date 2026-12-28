import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
// Self-hosted on purpose: a font CDN request would leak visitors to a third party
// on a page that promises nothing leaves the browser but film titles.
import "@fontsource-variable/mona-sans/wdth.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<App />);
