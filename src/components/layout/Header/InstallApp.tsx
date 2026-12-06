"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";
import styles from "./InstallApp.module.css";

/**
 * Figma "Header / Mobile › Install app" and SF-APP-01-M (docs/approvals/install-app-approval.md).
 * Phones only. Android/Chromium: opens the phone's own install prompt. iPhone/iPad: Safari has no
 * install prompt for websites, so a sheet explains "Add to Home Screen". Hidden once installed
 * and on browsers that can't install.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// The browser can offer installing before React has rendered, so listen as soon as this loads.
let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Installing just won't be offered; the site works the same.
      });
    });
  }
}

type Mode = "none" | "prompt" | "ios";

function currentMode(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "none";
  if (deferred) return "prompt";
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "none";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function InstallApp() {
  const mode = useSyncExternalStore(subscribe, currentMode, () => "none" as Mode);
  const [helpOpen, setHelpOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (helpOpen && !el.open) el.showModal();
    if (!helpOpen && el.open) el.close();
  }, [helpOpen]);

  if (mode === "none") return null;

  const install = async () => {
    if (mode === "ios") return setHelpOpen(true);
    const event = deferred;
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // The prompt can only be used once; the browser offers a fresh one later if declined.
    deferred = null;
    if (outcome === "accepted") installed = true;
    notify();
  };

  return (
    <>
      <button type="button" className={`t-label-s ${styles.button}`} onClick={() => void install()}>
        <Download size={16} aria-hidden="true" />
        Install
        <span className="visually-hidden"> Order My Print as an app</span>
      </button>

      {mode === "ios" ? (
        <dialog
          ref={dialog}
          className={styles.sheet}
          aria-labelledby="install-title"
          onClose={() => setHelpOpen(false)}
          onClick={(event) => event.target === event.currentTarget && setHelpOpen(false)}
        >
          <div className={styles.inner}>
            <span className={styles.grabber} aria-hidden="true" />
            <div className={styles.head}>
              <h2 id="install-title" className="t-h4">
                Install Order My Print
              </h2>
              <button type="button" className={styles.close} onClick={() => setHelpOpen(false)} aria-label="Close">
                <X size={24} aria-hidden="true" />
              </button>
            </div>
            <div className={`t-body-s ${styles.body}`}>
              <p>Add this site to your Home Screen to open it like an app.</p>
              <ol>
                <li>
                  Tap the Share button <Share size={16} aria-label="(Share icon)" className={styles.inline} /> in
                  Safari&apos;s toolbar.
                </li>
                <li>Scroll down and choose &ldquo;Add to Home Screen&rdquo;.</li>
                <li>Tap &ldquo;Add&rdquo;. The Order My Print icon appears on your Home Screen.</li>
              </ol>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
