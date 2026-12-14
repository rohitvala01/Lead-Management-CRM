"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X } from "lucide-react";

export default function LuxurySelect({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  size = "md",
  variant = "default",
  disabled = false,
  searchable,
  className = "",
  pillStyle,
  pillClassName = "",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    width: 200,
    openUp: false,
    isMobile: false,
  });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const selectedOption = normalizedOptions.find(
    (o) => String(o.value) === String(value ?? "")
  );

  const showSearch =
    searchable !== undefined ? searchable : normalizedOptions.length > 7;

  const filteredOptions = query.trim()
    ? normalizedOptions.filter((o) =>
        o.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : normalizedOptions;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const isMobile = window.innerWidth < 640;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 240 && rect.top > 240;
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 190) - 12),
      width: Math.max(rect.width, 180),
      openUp,
      isMobile,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleClickOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        menuRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, updatePosition]);

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      setQuery("");
      updatePosition();
    }
    setOpen((prev) => !prev);
  };

  const triggerBase =
    variant === "pill"
      ? `inline-flex items-center justify-between gap-1.5 rounded-lg border font-semibold transition-all ${
          size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-xs"
        } ${pillClassName || "border-transparent"}`
      : `flex w-full items-center justify-between gap-2 rounded-xl border bg-white text-left transition-all ${
          size === "sm"
            ? "px-2.5 py-1.5 text-xs font-medium"
            : "px-3.5 py-2 text-sm font-medium"
        } ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-500/20"
            : "border-slate-200 hover:border-slate-300"
        } text-slate-800`;

  return (
    <div className={`relative ${variant === "pill" ? "inline-block" : "w-full"} ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        style={variant === "pill" ? pillStyle : undefined}
        className={`${triggerBase} ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          {selectedOption?.color && variant !== "pill" && (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selectedOption.color }}
            />
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          coords.isMobile ? (
            <div
              className="fixed inset-0 z-[9999] flex items-end bg-slate-900/40 backdrop-blur-[1px]"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
            >
              <div
                ref={menuRef}
                className="w-full rounded-t-2xl border-t border-slate-200 bg-white p-3.5 pb-6 shadow-2xl"
              >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {placeholder === "Select..." ? "Choose Option" : placeholder}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {showSearch && (
                  <div className="relative mb-2">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div className="max-h-[52vh] overflow-y-auto space-y-1">
                  {filteredOptions.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-400">
                      No options found
                    </div>
                  ) : (
                    filteredOptions.map((opt) => {
                      const isSelected =
                        String(opt.value) === String(value ?? "");
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-indigo-50 text-indigo-700 font-semibold"
                              : "text-slate-700 hover:bg-slate-100/80"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            {opt.color && (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: opt.color }}
                              />
                            )}
                            <span className="truncate">{opt.label}</span>
                          </span>
                          {isSelected && (
                            <Check className="h-4 w-4 shrink-0 text-indigo-600" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={menuRef}
              style={{
                position: "fixed",
                top: coords.openUp ? "auto" : `${coords.top}px`,
                bottom: coords.openUp
                  ? `${window.innerHeight - coords.top}px`
                  : "auto",
                left: `${coords.left}px`,
                minWidth: `${coords.width}px`,
                maxWidth: "320px",
              }}
              className="z-[9999] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md p-1.5 shadow-xl ring-1 ring-slate-900/5"
            >
              {showSearch && (
                <div className="relative mb-1.5 px-1 pt-0.5">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search..."
                    autoFocus
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="max-h-56 overflow-y-auto space-y-0.5">
                {filteredOptions.length === 0 ? (
                  <div className="px-3 py-3 text-center text-xs text-slate-400">
                    No options found
                  </div>
                ) : (
                  filteredOptions.map((opt) => {
                    const isSelected = String(opt.value) === String(value ?? "");
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-indigo-50 text-indigo-700 font-semibold"
                            : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {opt.color && (
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: opt.color }}
                            />
                          )}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ),
          document.body
        )}
    </div>
  );
}
