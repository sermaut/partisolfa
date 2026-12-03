import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

declare const __PARTISOLFA_BUILD_VERSION__: string;

type UpdateServiceWorker = (reloadPage?: boolean) => Promise<void>;

let updateServiceWorker: UpdateServiceWorker | undefined;
let serviceWorkerRegistration: ServiceWorkerRegistration | undefined;
let updatePending = false;
let updateInProgress = false;
let updateNotice: HTMLDivElement | undefined;
let versionCheckInProgress = false;

function hasPendingUserWork(): boolean {
  if (
    document.querySelector(
      '[data-partisolfa-update-lock="true"], form[aria-busy="true"]',
    )
  ) {
    return true;
  }

  const activeElement = document.activeElement;
  if (
    activeElement instanceof HTMLElement &&
    (activeElement.isContentEditable ||
      activeElement.matches(
        "form input:not([type='hidden']):not([type='button']):not([type='submit']):not([type='reset']), form textarea, form select",
      ))
  ) {
    return true;
  }

  const controls = document.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >("form input, form textarea, form select");

  return Array.from(controls).some((control) => {
    if (control.disabled) return false;

    if (control instanceof HTMLInputElement) {
      if (["hidden", "button", "submit", "reset"].includes(control.type)) {
        return false;
      }
      if (control.type === "checkbox" || control.type === "radio") {
        return control.checked !== control.defaultChecked;
      }
      if (control.type === "file") {
        return Boolean(control.files?.length);
      }
      return control.value !== control.defaultValue;
    }

    if (control instanceof HTMLTextAreaElement) {
      return control.value !== control.defaultValue;
    }

    return Array.from(control.options).some(
      (option) => option.selected !== option.defaultSelected,
    );
  });
}

function showUpdateNotice(): void {
  if (updateNotice || !document.body) return;

  const isFrench = document.documentElement.lang.toLowerCase().startsWith("fr");
  const notice = document.createElement("div");
  notice.id = "partisolfa-update-notice";
  notice.setAttribute("role", "status");
  notice.setAttribute("aria-live", "polite");
  notice.textContent = isFrench
    ? "Une nouvelle version est disponible. Terminez votre opération ; PARTISOLFA se mettra à jour automatiquement."
    : "Existe uma nova versão disponível. Termine o que está a fazer; o PARTISOLFA será atualizado automaticamente.";

  notice.style.cssText = [
    "position:fixed",
    "z-index:10000",
    "left:16px",
    "right:16px",
    "bottom:calc(16px + env(safe-area-inset-bottom))",
    "max-width:640px",
    "margin:0 auto",
    "padding:14px 16px",
    "border:1px solid rgba(245,184,46,.65)",
    "border-radius:12px",
    "background:#142342",
    "color:#fff",
    "box-shadow:0 8px 30px rgba(0,0,0,.28)",
    "font:500 14px/1.5 system-ui,sans-serif",
  ].join(";");

  document.body.appendChild(notice);
  updateNotice = notice;
}

function hideUpdateNotice(): void {
  updateNotice?.remove();
  updateNotice = undefined;
}

function tryApplyPendingUpdate(): void {
  if (!updatePending || updateInProgress || !updateServiceWorker) return;

  if (hasPendingUserWork()) {
    showUpdateNotice();
    return;
  }

  // In prompt mode, the new worker must be waiting before it can be activated.
  if (!serviceWorkerRegistration?.waiting) return;

  updateInProgress = true;
  hideUpdateNotice();

  void updateServiceWorker(true).catch(() => {
    updateInProgress = false;
    showUpdateNotice();
  });
}

async function checkPublishedVersion(): Promise<void> {
  if (!navigator.onLine || versionCheckInProgress) return;
  versionCheckInProgress = true;

  try {
    const versionUrl = new URL(
      `${import.meta.env.BASE_URL}version.json`,
      window.location.origin,
    );
    versionUrl.searchParams.set("check", String(Date.now()));

    const response = await fetch(versionUrl, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });

    if (!response.ok) return;

    const data: { version?: string } = await response.json();
    if (
      data.version &&
      data.version !== __PARTISOLFA_BUILD_VERSION__
    ) {
      updatePending = true;
      showUpdateNotice();
      await serviceWorkerRegistration?.update().catch(() => undefined);
      tryApplyPendingUpdate();
    }
  } catch {
    // Offline or temporary network errors must not block the application.
  } finally {
    versionCheckInProgress = false;
  }
}

async function checkForUpdates(): Promise<void> {
  if (!navigator.onLine || document.visibilityState !== "visible") return;

  await serviceWorkerRegistration?.update().catch(() => undefined);
  await checkPublishedVersion();
  tryApplyPendingUpdate();
}

// Register immediately. A waiting version is activated automatically when the
// page has no focused or modified form controls and no declared update lock.
updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    updatePending = true;
    tryApplyPendingUpdate();
  },
  onRegisteredSW(_serviceWorkerUrl, registration) {
    if (!registration) return;

    serviceWorkerRegistration = registration;
    void checkForUpdates();
    window.setInterval(() => {
      void checkForUpdates();
    }, 15_000);

    window.addEventListener("online", () => {
      void checkForUpdates();
    });
    document.addEventListener("visibilitychange", () => {
      void checkForUpdates();
    });
  },
  onRegisterError(error) {
    console.error("PARTISOLFA service worker registration failed:", error);
  },
});

// Retry as soon as a user finishes editing, submits a form, or the UI changes.
const retryUpdateWhenSafe = () => {
  window.setTimeout(tryApplyPendingUpdate, 250);
};
document.addEventListener("input", retryUpdateWhenSafe, true);
document.addEventListener("change", retryUpdateWhenSafe, true);
document.addEventListener("focusout", retryUpdateWhenSafe, true);
document.addEventListener("submit", retryUpdateWhenSafe, true);

const root = document.getElementById("root");
if (root) {
  const updateObserver = new MutationObserver(() => {
    if (updatePending) retryUpdateWhenSafe();
  });
  updateObserver.observe(root, { childList: true, subtree: true });
}

createRoot(root!).render(<App />);
