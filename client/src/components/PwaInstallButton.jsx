"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, Share, PlusSquare, X } from "lucide-react";

export default function PwaInstallButton({
  variant = "default",
  label = "Install App",
  className = "",
}) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register service worker for PWA installability everywhere
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent || "";
    setIsIos(/iPad|iPhone|iPod/.test(ua) && !window.MSStream);

    if (window.__pwaInstallPrompt) {
      setDeferredPrompt(window.__pwaInstallPrompt);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      window.__pwaInstallPrompt = e;
      setDeferredPrompt(e);
    };

    const handlePromptReady = () => {
      if (window.__pwaInstallPrompt) {
        setDeferredPrompt(window.__pwaInstallPrompt);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      window.__pwaInstallPrompt = null;
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("pwa:prompt-ready", handlePromptReady);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("pwa:prompt-ready", handlePromptReady);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleClick = async () => {
    const promptEvent = deferredPrompt || window.__pwaInstallPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") {
        window.__pwaInstallPrompt = null;
        setDeferredPrompt(null);
      }
      return;
    }
    setGuideOpen(true);
  };

  const buttonClasses =
    variant === "hero"
      ? "inline-flex items-center gap-2 rounded-2xl border border-cyan-400/30 bg-cyan-500/15 px-5 py-3.5 text-sm font-bold text-cyan-200 backdrop-blur-sm hover:bg-cyan-500/25 hover:-translate-y-0.5 transition-all cursor-pointer"
      : variant === "nav"
      ? "inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
      : "inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${buttonClasses} ${className}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGuideOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Install ZOKEP CRM App
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add to your home screen for instant access &amp; push alerts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIos ? (
              <div className="space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <Share className="h-5 w-5 shrink-0 text-indigo-600" />
                  <span>
                    1. Tap the <strong>Share</strong> button at the bottom of
                    Safari.
                  </span>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <PlusSquare className="h-5 w-5 shrink-0 text-indigo-600" />
                  <span>
                    2. Scroll down and tap{" "}
                    <strong>&ldquo;Add to Home Screen&rdquo;</strong>, then tap{" "}
                    <strong>Add</strong>.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-600">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 leading-relaxed">
                  Open your browser menu (<strong>⋮</strong> in Chrome/Android or
                  the install icon in the address bar) and tap{" "}
                  <strong>&ldquo;Install App&rdquo;</strong> or{" "}
                  <strong>&ldquo;Add to Home screen&rdquo;</strong>.
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
