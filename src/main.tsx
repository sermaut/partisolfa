import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

// Register the service worker and periodically check for a newly published build.
// With Vite PWA's autoUpdate mode, an available update is activated and the page
// reloads automatically without waiting for user interaction.
registerSW({
  immediate: true,
  onRegisteredSW(_serviceWorkerUrl, registration) {
    if (!registration) return;

    const checkForUpdates = () => {
      if (navigator.onLine && document.visibilityState === "visible") {
        void registration.update().catch((error) => {
          console.warn("PARTISOLFA update check failed:", error);
        });
      }
    };

    void checkForUpdates();
    window.setInterval(checkForUpdates, 15_000);
    window.addEventListener("online", checkForUpdates);
    document.addEventListener("visibilitychange", checkForUpdates);
  },
  onRegisterError(error) {
    console.error("PARTISOLFA service worker registration failed:", error);
  },
});

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<App />);
}
