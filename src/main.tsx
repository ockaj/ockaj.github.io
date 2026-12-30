import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./bones/registry";
import { configureBoneyard } from "boneyard-js/react";
import { applyDomTranslatePatch } from "./utils/domTranslatePatch";
import { isBoneyardBuild } from "./utils/boneyard";

const PRELOAD_RELOAD_KEY = "vite_preload_reload_at";
const PRELOAD_RELOAD_COOLDOWN_MS = 10_000;

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    try {
      const lastReload = Number(
        window.localStorage.getItem(PRELOAD_RELOAD_KEY) ?? "0",
      );
      if (!lastReload || Date.now() - lastReload > PRELOAD_RELOAD_COOLDOWN_MS) {
        window.localStorage.setItem(PRELOAD_RELOAD_KEY, String(Date.now()));
        event.preventDefault();
        window.location.reload();
      }
    } catch {
      // Fall through to ErrorBoundary when storage is unavailable.
    }
  });
}

if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

if (isBoneyardBuild()) {
  document.documentElement.classList.add("boneyard-capture");
}

applyDomTranslatePatch();

configureBoneyard({
  color: "rgba(255, 255, 255, 0.015)",
  darkColor: "rgba(255, 255, 255, 0.015)",
  animate: "shimmer",
  shimmerColor: "rgba(255, 255, 255, 0.08)",
  darkShimmerColor: "rgba(255, 255, 255, 0.08)",
  speed: "2s",
  shimmerAngle: 110,
  select: "viewport",
});

if (import.meta.env.DEV) {
  import("./utils/performanceLogger")
    .then(({ initPerformanceLogging }) => {
      initPerformanceLogging();
    })
    .catch((err: unknown) => {
      console.warn("Failed to initialize dev performance logging:", err);
    });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
