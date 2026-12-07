"use client";

import { createContext, useContext, useState, useCallback, useRef } from "react";
import { AlertTriangle, LogOut, Trash2, X } from "lucide-react";

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    title: "Are you sure?",
    message: "",
    confirmLabel: "Confirm",
    cancelLabel: "Cancel",
    tone: "danger",
    icon: "alert",
  });

  const resolverRef = useRef(null);

  const confirmAction = useCallback((options = {}) => {
    setState({
      open: true,
      title: options.title || "Are you sure?",
      message: options.message || "Please confirm this action.",
      confirmLabel: options.confirmLabel || "Confirm",
      cancelLabel: options.cancelLabel || "Cancel",
      tone: options.tone || "danger",
      icon: options.icon || "alert",
    });

    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const handleClose = (result) => {
    setState((prev) => ({ ...prev, open: false }));
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  };

  const IconComponent =
    state.icon === "logout"
      ? LogOut
      : state.icon === "trash"
      ? Trash2
      : AlertTriangle;

  const toneStyles =
    state.tone === "warning"
      ? {
          iconBg: "bg-amber-100 text-amber-600",
          btn: "bg-amber-600 hover:bg-amber-700",
        }
      : state.tone === "primary"
      ? {
          iconBg: "bg-indigo-100 text-indigo-600",
          btn: "bg-indigo-600 hover:bg-indigo-700",
        }
      : {
          iconBg: "bg-rose-100 text-rose-600",
          btn: "bg-rose-600 hover:bg-rose-700",
        };

  return (
    <ConfirmContext.Provider value={{ confirmAction }}>
      {children}

      {state.open && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <div
            onClick={() => handleClose(false)}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              aria-label="Close confirmation"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${toneStyles.iconBg}`}
              >
                <IconComponent className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-slate-900">
                  {state.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {state.message}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {state.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => handleClose(true)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer ${toneStyles.btn}`}
              >
                {state.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmProvider");
  }
  return ctx.confirmAction;
}
