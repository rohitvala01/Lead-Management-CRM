"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
  Loader2,
} from "lucide-react";

const ToastContext = createContext(null);

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [activeTasks, setActiveTasks] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      const opts =
        typeof options === "string" ? { type: options } : options || {};
      const id = ++toastIdCounter;
      const type = opts.type || "success"; // success | error | info | warning
      const title =
        opts.title ||
        (type === "error"
          ? "Action failed"
          : type === "warning"
          ? "Attention"
          : type === "info"
          ? "Update"
          : "Success");
      const duration = opts.duration ?? (type === "error" ? 4500 : 3500);

      setToasts((prev) => {
        const next = [...prev, { id, message, title, type }];
        return next.slice(-4);
      });

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast]
  );

  const toast = useCallback(
    (message, options) => showToast(message, options),
    [showToast]
  );

  // Convenience helpers
  const toastSuccess = useCallback(
    (message, title) => showToast(message, { type: "success", title }),
    [showToast]
  );
  const toastError = useCallback(
    (message, title) => showToast(message, { type: "error", title }),
    [showToast]
  );
  const toastInfo = useCallback(
    (message, title) => showToast(message, { type: "info", title }),
    [showToast]
  );
  const toastWarning = useCallback(
    (message, title) => showToast(message, { type: "warning", title }),
    [showToast]
  );

  const startLoading = useCallback((label = "Processing...") => {
    const taskId = ++toastIdCounter;
    setActiveTasks((prev) => [...prev, { id: taskId, label }]);
    return taskId;
  }, []);

  const stopLoading = useCallback((taskId) => {
    if (!taskId) {
      setActiveTasks([]);
      return;
    }
    setActiveTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  const withLoader = useCallback(
    async (fn, options = {}) => {
      const label =
        typeof options === "string"
          ? options
          : options.loadingMessage || "Processing...";
      const taskId = startLoading(label);
      try {
        const result = await fn();
        if (options.successMessage) {
          showToast(options.successMessage, { type: "success" });
        }
        return result;
      } catch (err) {
        const msg =
          options.errorMessage ||
          err?.message ||
          "Something went wrong. Please try again.";
        showToast(msg, { type: "error" });
        throw err;
      } finally {
        stopLoading(taskId);
      }
    },
    [startLoading, stopLoading, showToast]
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const isGlobalLoading = activeTasks.length > 0;
  const currentLabel =
    activeTasks[activeTasks.length - 1]?.label || "Processing...";

  return (
    <ToastContext.Provider
      value={{
        showToast,
        toast,
        toastSuccess,
        toastError,
        toastInfo,
        toastWarning,
        dismissToast,
        startLoading,
        stopLoading,
        withLoader,
        isGlobalLoading,
      }}
    >
      {children}

      {/* Global Top Progress Bar + Floating Lazy Loader Pill */}
      {isGlobalLoading && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-x-0 top-0 z-[10050] h-1 overflow-hidden bg-indigo-500/20"
          >
            <div className="h-full w-1/2 animate-[loadingBar_1.1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500" />
          </div>

          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-[10050] -translate-x-1/2 flex items-center gap-2.5 rounded-full border border-indigo-200/80 bg-white/95 px-4 py-2 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
          >
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>{currentLabel}</span>
          </div>
        </>
      )}

      {/* Global Toast Notification Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed right-4 top-4 z-[10060] flex w-full max-w-sm flex-col gap-2.5 pointer-events-none sm:right-5 sm:top-5"
        >
          {toasts.map((item) => {
            const styles =
              item.type === "error"
                ? {
                    ring: "border-rose-200 bg-white/95 dark:border-rose-800/70 dark:bg-slate-900/95",
                    iconWrap:
                      "bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400",
                    Icon: AlertCircle,
                    bar: "bg-rose-500",
                  }
                : item.type === "warning"
                ? {
                    ring: "border-amber-200 bg-white/95 dark:border-amber-800/70 dark:bg-slate-900/95",
                    iconWrap:
                      "bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400",
                    Icon: AlertTriangle,
                    bar: "bg-amber-500",
                  }
                : item.type === "info"
                ? {
                    ring: "border-indigo-200 bg-white/95 dark:border-indigo-800/70 dark:bg-slate-900/95",
                    iconWrap:
                      "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400",
                    Icon: Info,
                    bar: "bg-indigo-500",
                  }
                : {
                    ring: "border-emerald-200 bg-white/95 dark:border-emerald-800/70 dark:bg-slate-900/95",
                    iconWrap:
                      "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
                    Icon: CheckCircle2,
                    bar: "bg-emerald-500",
                  };

            const IconComp = styles.Icon;

            return (
              <div
                key={item.id}
                className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 shadow-xl backdrop-blur-md transition-all animate-[toastSlideIn_0.22s_ease-out] ${styles.ring}`}
              >
                <div
                  className={`absolute inset-y-0 left-0 w-1 ${styles.bar}`}
                />
                <div className="flex items-start gap-3 pl-1.5">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${styles.iconWrap}`}
                  >
                    <IconComp className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-100 break-words">
                      {item.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissToast(item.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
