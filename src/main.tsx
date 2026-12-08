import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

const BUILD_VERSION = __PARTISOLFA_BUILD_VERSION__;
const VERSION_CHECK_INTERVAL_MS = 60_000;

// Register the service worker and check both its script and the published build.
// The version endpoint is public and independent of authentication or account state.
registerSW({
  immediate: true,
  onRegisteredSW(_serviceWorkerUrl, registration) {
    if (!registration) return;

    let versionCheckInFlight = false;
    let versionUpdateRequested = false;

    const checkForServiceWorkerUpdate = () => {
      if (navigator.onLine && document.visibilityState === "visible") {
        void registration.update().catch((error) => {
          console.warn("PARTISOLFA service worker update check failed:", error);
        });
      }
    };

    const checkPublishedVersion = async () => {
      if (
        !navigator.onLine ||
        document.visibilityState !== "visible" ||
        versionCheckInFlight ||
        versionUpdateRequested
      ) {
        return;
      }

      versionCheckInFlight = true;

      try {
        const versionUrl = new URL(
          `${import.meta.env.BASE_URL}version.json`,
          window.location.origin,
        );
        versionUrl.searchParams.set("_", Date.now().toString());

        const response = await fetch(versionUrl, {
          method: "GET",
          cache: "no-store",
          credentials: "omit",
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error(`Version endpoint returned HTTP ${response.status}`);
        }

        const publishedBuild = (await response.json()) as { version?: unknown };
        if (
          typeof publishedBuild.version !== "string" ||
          publishedBuild.version.length === 0
        ) {
          throw new Error("The published version.json has an invalid format");
        }

        if (publishedBuild.version !== BUILD_VERSION) {
          console.info(
            "A newer PARTISOLFA build is published. Requesting a service worker update.",
          );
          versionUpdateRequested = true;
          await registration.update();
          // vite-plugin-pwa is configured with registerType: "autoUpdate",
          // skipWaiting and clientsClaim. It activates the new worker and reloads
          // controlled tabs when the updated precache manifest is available.
        }
      } catch (error) {
        // A temporary network/hosting failure must never block normal app usage.
        versionUpdateRequested = false;
        console.warn("PARTISOLFA published-version check failed:", error);
      } finally {
        versionCheckInFlight = false;
      }
    };

    const checkAllUpdates = () => {
      checkForServiceWorkerUpdate();
      void checkPublishedVersion();
    };

    checkAllUpdates();
    window.setInterval(checkAllUpdates, VERSION_CHECK_INTERVAL_MS);
    window.addEventListener("online", checkAllUpdates);
    document.addEventListener("visibilitychange", checkAllUpdates);
  },
  onRegisterError(error) {
    console.error("PARTISOLFA service worker registration failed:", error);
  },
});

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<App />);
}
