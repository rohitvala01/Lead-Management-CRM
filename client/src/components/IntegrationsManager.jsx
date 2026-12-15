"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Plug,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Send,
  KeyRound,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Search,
  ExternalLink,
  Terminal,
  Info,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import { PLATFORM_DEFINITIONS } from "@/lib/integrationPlatforms";
import { IntegrationsSkeleton } from "@/components/Skeleton";

function MultiUserSelect({ selectedIds = [], users = [], onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 240, openUp: false });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 260 && rect.top > 260;
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 12),
      width: Math.max(rect.width, 220),
      openUp,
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

  const toggleUser = (id) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const selectedUsers = users.filter((u) => selectedIds.includes(u.id));
  const filteredUsers = query.trim()
    ? users.filter((u) =>
        `${u.name} ${u.role}`.toLowerCase().includes(query.trim().toLowerCase())
      )
    : users;

  const displayLabel =
    selectedUsers.length === 0
      ? "Auto (Lowest New Leads — All Team)"
      : selectedUsers.length <= 2
      ? selectedUsers.map((u) => u.name).join(", ")
      : `${selectedUsers.length} selected (${selectedUsers
          .slice(0, 2)
          .map((u) => u.name)
          .join(", ")}...)`;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!open) {
            setQuery("");
            updatePosition();
          }
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
          open
            ? "border-indigo-500 ring-2 ring-indigo-500/15 text-slate-900"
            : "border-slate-200 text-slate-800 hover:border-slate-300"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          {selectedUsers.length > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 text-[11px] font-bold text-indigo-700">
              {selectedUsers.length}
            </span>
          )}
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180 text-indigo-500" : ""
          }`}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.openUp ? "translateY(-100%)" : "none",
              zIndex: 9999,
            }}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            {users.length > 5 && (
              <div className="border-b border-slate-100 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search team member..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onChange([]);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  selectedIds.length === 0
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>Auto (Lowest New Leads — All Team)</span>
                {selectedIds.length === 0 && (
                  <Check className="h-3.5 w-3.5 text-indigo-600" />
                )}
              </button>

              {filteredUsers.length > 0 && (
                <div className="my-1 border-t border-slate-100" />
              )}

              {filteredUsers.length === 0 ? (
                <p className="px-3 py-3 text-center text-xs text-slate-400">
                  No matching team members
                </p>
              ) : (
                filteredUsers.map((u) => {
                  const checked = selectedIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleUser(u.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        checked
                          ? "bg-indigo-50/70 font-semibold text-indigo-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{u.name}</span>
                      </span>
                      <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                        {u.role}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {users.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onChange(users.map((u) => u.id))}
                  className="font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export default function IntegrationsManager() {
  const { settings, users } = useCrm();
  const confirmAction = useConfirm();
  const { toastSuccess, toastError, withLoader } = useToast();

  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState("meta");
  const [guideOpen, setGuideOpen] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // all | connected | available
  const [copiedId, setCopiedId] = useState("");
  const [savingPlatform, setSavingPlatform] = useState("");
  const [testingPlatform, setTestingPlatform] = useState("");
  const [feedback, setFeedback] = useState({}); // { [platformId]: { type: 'success'|'error', text: string } }

  // Local draft state per platform
  const [drafts, setDrafts] = useState({});

  // Custom REST API keys state
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState({});
  const [newCustom, setNewCustom] = useState({
    name: "",
    source: "Website",
    defaultStatus: "new",
    assignedTo: "",
    assignedUsers: [],
  });

  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const fetchIntegrations = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations");
      if (res.ok) {
        const data = await res.json();
        setIntegrations(data.integrations || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  // Initialize drafts only for platforms not yet populated in local state
  useEffect(() => {
    setDrafts((prev) => {
      const nextDrafts = { ...prev };
      for (const plat of PLATFORM_DEFINITIONS) {
        if (nextDrafts[plat.id]) continue;
        const existing = integrations.find((i) => i.platform === plat.id);
        nextDrafts[plat.id] = {
          source: existing?.source || plat.defaultSource,
          defaultStatus:
            existing?.defaultStatus || settings?.statuses?.[0]?.id || "new",
          assignedTo: existing?.assignedTo?.id || "",
          assignedUsers:
            Array.isArray(existing?.assignedUsers) &&
            existing.assignedUsers.length > 0
              ? existing.assignedUsers.map((u) => u.id)
              : existing?.assignedTo?.id
              ? [existing.assignedTo.id]
              : [],
          config: { ...(existing?.config || {}) },
        };
      }
      return nextDrafts;
    });
  }, [integrations, settings]);

  const copyText = (text, tag) => {
    navigator.clipboard.writeText(text);
    setCopiedId(tag);
    setTimeout(() => setCopiedId(""), 1800);
  };

  const setPlatformFeedback = (platId, type, text) => {
    setFeedback((prev) => ({ ...prev, [platId]: { type, text } }));
    setTimeout(() => {
      setFeedback((prev) => {
        const copy = { ...prev };
        delete copy[platId];
        return copy;
      });
    }, 4500);
  };

  const updateDraft = (platId, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [platId]: {
        ...(prev[platId] || { config: {} }),
        ...patch,
      },
    }));
  };

  const updateDraftConfig = (platId, key, value) => {
    setDrafts((prev) => ({
      ...prev,
      [platId]: {
        ...(prev[platId] || {}),
        config: {
          ...(prev[platId]?.config || {}),
          [key]: value,
        },
      },
    }));
  };

  const handleSavePlatform = async (plat) => {
    const existing = integrations.find((i) => i.platform === plat.id);
    const draft = drafts[plat.id] || {};

    // Validate required fields
    for (const f of plat.fields) {
      if (f.required && !String(draft.config?.[f.key] || "").trim()) {
        const msg = `Please fill in required field: ${f.label}`;
        setPlatformFeedback(plat.id, "error", msg);
        toastError(msg);
        return;
      }
    }

    setSavingPlatform(plat.id);
    try {
      await withLoader(async () => {
        const selectedUsers = Array.isArray(draft.assignedUsers)
          ? draft.assignedUsers.filter(Boolean)
          : [];
        const payload = {
          name: plat.name,
          platform: plat.id,
          source: draft.source || plat.defaultSource,
          defaultStatus: draft.defaultStatus || "new",
          assignedTo: selectedUsers.length === 1 ? selectedUsers[0] : null,
          assignedUsers: selectedUsers,
          config: draft.config || {},
          isConnected: true,
          isActive: true,
        };

        const res = existing
          ? await fetch(`/api/integrations/${existing.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          : await fetch("/api/integrations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });

        if (res.ok) {
          const { integration } = await res.json();
          setIntegrations((prev) => {
            const exists = prev.some((item) => item.id === integration.id);
            return exists
              ? prev.map((item) => (item.id === integration.id ? integration : item))
              : [integration, ...prev];
          });
          const msg = `${plat.name} saved & connected!`;
          setPlatformFeedback(plat.id, "success", msg);
          toastSuccess(msg, "Integration Saved");
        } else {
          const err = await res.json();
          const msg = err.error || "Failed to save integration";
          setPlatformFeedback(plat.id, "error", msg);
          throw new Error(msg);
        }
      }, `Saving ${plat.name}...`);
    } catch {
      // Error toast handled by withLoader
    } finally {
      setSavingPlatform("");
    }
  };

  const handleToggleActive = async (plat, existing) => {
    if (!existing) return;
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/integrations/${existing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !existing.isActive }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to update integration status");
        }
        const { integration } = data;
        setIntegrations((prev) =>
          prev.map((item) => (item.id === integration.id ? integration : item))
        );
        toastSuccess(
          `${plat.name} ${integration.isActive ? "activated" : "paused"}`,
          "Integration Status"
        );
      }, `Updating ${plat.name}...`);
    } catch {
      // Error toast handled by withLoader
    }
  };

  const handleRegenerateVerifyToken = async (plat, existing) => {
    if (!existing) return;
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/integrations/${existing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            regenerateVerifyToken: true,
            regenerateKey: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to regenerate credentials");
        }
        const { integration } = data;
        setIntegrations((prev) =>
          prev.map((item) => (item.id === integration.id ? integration : item))
        );
        setPlatformFeedback(plat.id, "success", "Credentials regenerated.");
        toastSuccess(`${plat.name} credentials regenerated`, "Credentials Updated");
      }, "Regenerating credentials...");
    } catch {
      // Error toast handled by withLoader
    }
  };

  const handleSendTestLead = async (plat) => {
    let existing = integrations.find((i) => i.platform === plat.id);
    if (!existing) {
      const msg = "Please click 'Save & Connect' first before sending a test lead.";
      setPlatformFeedback(plat.id, "error", msg);
      toastError(msg);
      return;
    }
    setTestingPlatform(plat.id);
    try {
      await withLoader(async () => {
        const res = await fetch(plat.webhookPath, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": existing.apiKey,
          },
          body: JSON.stringify({
            name: `Test Lead (${plat.name})`,
            email: `test.${plat.id}@example.com`,
            phone: "+91 98765 00000",
            company: "Sample Prospect Co.",
            notesSummary: `Automated test lead captured from ${plat.name} Integration Hub.`,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          await fetchIntegrations();
          const msg = `Test lead created (${data.leadCode})! Check your Leads page.`;
          setPlatformFeedback(plat.id, "success", msg);
          toastSuccess(msg, "Test Lead Sent");
        } else {
          const msg = data.error || "Test webhook failed";
          setPlatformFeedback(plat.id, "error", msg);
          throw new Error(msg);
        }
      }, `Sending test lead to ${plat.name}...`);
    } catch {
      // Error toast handled by withLoader
    } finally {
      setTestingPlatform("");
    }
  };

  // Custom webhook handlers
  const handleCreateCustom = async (e) => {
    e.preventDefault();
    if (!newCustom.name.trim()) return;
    setCreatingCustom(true);
    try {
      await withLoader(async () => {
        const res = await fetch("/api/integrations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...newCustom,
            platform: "custom",
            isConnected: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to create API key");
        }
        const { integration } = data;
        setIntegrations((prev) => [integration, ...prev]);
        setRevealedKeys((prev) => ({ ...prev, [integration.id]: true }));
        setNewCustom({
          name: "",
          source: settings?.sources?.[0] || "Website",
          defaultStatus: settings?.statuses?.[0]?.id || "new",
          assignedTo: "",
          assignedUsers: [],
        });
        toastSuccess(`API key "${integration.name}" created`, "API Key Created");
      }, "Creating API key...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setCreatingCustom(false);
    }
  };

  const handleDeleteCustom = async (id) => {
    const ok = await confirmAction({
      title: "Delete API Key",
      message:
        "Are you sure you want to delete this API key? External apps using it will stop working.",
      confirmLabel: "Delete Key",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/integrations/${id}`, { method: "DELETE" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete API key");
        }
        setIntegrations((prev) => prev.filter((item) => item.id !== id));
        toastSuccess("API key deleted", "API Key Deleted");
      }, "Deleting API key...");
    } catch {
      // Error toast handled by withLoader
    }
  };

  const customIntegrations = integrations.filter(
    (i) => !i.platform || i.platform === "custom"
  );

  const connectedCount = PLATFORM_DEFINITIONS.filter((p) => {
    const found = integrations.find((i) => i.platform === p.id);
    return found?.isConnected && found?.isActive;
  }).length;

  const totalCapturedLeads = integrations.reduce(
    (sum, i) => sum + (i.leadsCount || 0),
    0
  );

  const filteredPlatforms = PLATFORM_DEFINITIONS.filter((plat) => {
    const existing = integrations.find((i) => i.platform === plat.id);
    const isConnected = Boolean(existing?.isConnected);
    if (filterMode === "connected" && !isConnected) return false;
    if (filterMode === "available" && isConnected) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        plat.name.toLowerCase().includes(q) ||
        plat.subtitle.toLowerCase().includes(q) ||
        plat.defaultSource.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusOptions = (settings?.statuses || []).map((st) => ({
    value: st.id,
    label: st.label,
  }));

  const activeUsersList = (users || []).filter((u) => u.isActive !== false);

  const userOptions = [
    { value: "", label: "Round-Robin / Auto" },
    ...activeUsersList.map((u) => ({ value: u.id, label: u.name })),
  ];

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Plug className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Integration Hub
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Connect and configure external platforms to capture leads
                automatically into your CRM.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center sm:text-left text-xs">
              <span className="font-bold text-slate-900">
                {connectedCount}
              </span>{" "}
              <span className="text-slate-500">
                / {PLATFORM_DEFINITIONS.length} Connected
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center sm:text-left text-xs">
              <span className="font-bold text-indigo-600">
                {totalCapturedLeads}
              </span>{" "}
              <span className="text-slate-500">Leads Captured</span>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="mt-4 sm:mt-5 flex flex-col gap-2.5 sm:gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Meta, Google Ads, WhatsApp, Zapier..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 sm:flex sm:items-center sm:gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {[
              { id: "all", label: "All" },
              { id: "connected", label: "Connected" },
              { id: "available", label: "Available" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  filterMode === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section Label */}
      <div className="flex items-center gap-2 px-1 text-xs font-bold tracking-wider text-slate-500 uppercase">
        <Plug className="h-3.5 w-3.5 text-indigo-500" />
        Active Workspace Integrations
      </div>

      {/* Platform Cards */}
      {loading ? (
        <IntegrationsSkeleton count={5} />
      ) : (
        <div className="space-y-4">
          {filteredPlatforms.map((plat) => {
            const existing = integrations.find((i) => i.platform === plat.id);
            const isExpanded = expandedId === plat.id;
            const isConnected = Boolean(existing?.isConnected);
            const isActive = existing ? Boolean(existing.isActive) : false;
            const draft = drafts[plat.id] || {
              source: plat.defaultSource,
              defaultStatus: settings?.statuses?.[0]?.id || "new",
              assignedTo: "",
              assignedUsers: [],
              config: {},
            };
            const webhookUrl = `${origin}${plat.webhookPath}`;
            const tokenValue =
              plat.id === "meta" || plat.id === "whatsapp"
                ? existing?.verifyToken || "Save & Connect to generate token"
                : existing?.apiKey || "Save & Connect to generate API key";
            const msg = feedback[plat.id];

            return (
              <div
                key={plat.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all"
              >
                {/* Card Header */}
                <div className="flex flex-col gap-3 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start sm:items-center gap-3">
                    <div
                      className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold tracking-tight ${plat.accentBg}`}
                    >
                      {plat.badgeText}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                          {plat.name}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isConnected && isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : isConnected && !isActive
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isConnected && isActive
                                ? "bg-emerald-500"
                                : isConnected && !isActive
                                ? "bg-amber-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {isConnected
                            ? isActive
                              ? "Connected"
                              : "Paused"
                            : "Not Connected"}
                        </span>
                        {existing?.leadsCount > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {existing.leadsCount} leads
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {plat.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 sm:pt-0">
                    {existing && (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(plat, existing)}
                        className={`flex-1 sm:flex-none rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {isActive ? "Pause" : "Resume"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? "" : plat.id)
                      }
                      className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isExpanded
                          ? "bg-indigo-600 text-white hover:bg-indigo-700"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          Hide Setup
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          Configure
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Setup Panel */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/40 p-4 sm:p-5 space-y-5">
                    <p className="text-xs leading-relaxed text-slate-600">
                      {plat.description}
                    </p>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3.5">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {plat.name} Integration Settings
                          </h3>
                          <p className="text-xs text-slate-500">
                            Configure your webhook receiver credentials and
                            authorize lead imports.
                          </p>
                        </div>
                        {existing && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRegenerateVerifyToken(plat, existing)
                            }
                            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Regenerate Keys
                          </button>
                        )}
                      </div>

                      {/* Webhook URI & Verify Token / API Key */}
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            {plat.webhookLabel}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              value={webhookUrl}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                copyText(webhookUrl, `${plat.id}-uri`)
                              }
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                              title="Copy Webhook URI"
                            >
                              {copiedId === `${plat.id}-uri` ? (
                                <Check className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            {plat.tokenLabel}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              value={tokenValue}
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={!existing}
                              onClick={() =>
                                copyText(tokenValue, `${plat.id}-tok`)
                              }
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                              title="Copy Token"
                            >
                              {copiedId === `${plat.id}-tok` ? (
                                <Check className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Step-by-step Guide Accordion */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70">
                        <button
                          type="button"
                          onClick={() =>
                            setGuideOpen((prev) => ({
                              ...prev,
                              [plat.id]: !prev[plat.id],
                            }))
                          }
                          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Info className="h-4 w-4 text-indigo-600" />
                            How to connect {plat.name} — Step-by-step guide
                          </span>
                          {guideOpen[plat.id] ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </button>
                        {guideOpen[plat.id] && (
                          <ol className="space-y-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 list-decimal list-inside">
                            {plat.guideSteps.map((step, i) => (
                              <li key={i} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>

                      {/* Platform-specific Credential Fields */}
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {plat.fields.map((field) => (
                          <div
                            key={field.key}
                            className={
                              field.type === "textarea" ? "md:col-span-2" : ""
                            }
                          >
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                              {field.label}{" "}
                              {field.required && (
                                <span className="text-rose-500">*</span>
                              )}
                            </label>
                            {field.type === "textarea" ? (
                              <textarea
                                rows={2}
                                placeholder={field.placeholder}
                                value={draft.config?.[field.key] || ""}
                                onChange={(e) =>
                                  updateDraftConfig(
                                    plat.id,
                                    field.key,
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                placeholder={field.placeholder}
                                value={draft.config?.[field.key] || ""}
                                onChange={(e) =>
                                  updateDraftConfig(
                                    plat.id,
                                    field.key,
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                              />
                            )}
                            {field.hint && (
                              <p className="mt-1 text-[11px] text-slate-400">
                                {field.hint}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Lead Routing Controls */}
                      <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Lead Source Tag
                          </label>
                          <input
                            type="text"
                            value={draft.source || plat.defaultSource}
                            onChange={(e) =>
                              updateDraft(plat.id, { source: e.target.value })
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Default Pipeline Stage
                          </label>
                          <LuxurySelect
                            value={draft.defaultStatus || "new"}
                            onChange={(val) =>
                              updateDraft(plat.id, { defaultStatus: val })
                            }
                            options={statusOptions}
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Auto-Assign To (Lowest New Leads)
                          </label>
                          <MultiUserSelect
                            selectedIds={draft.assignedUsers || []}
                            users={activeUsersList}
                            onChange={(ids) =>
                              updateDraft(plat.id, {
                                assignedUsers: ids,
                                assignedTo: ids.length === 1 ? ids[0] : "",
                              })
                            }
                          />
                        </div>
                      </div>

                      {/* Feedback Banner */}
                      {msg && (
                        <div
                          className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                            msg.type === "success"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {msg.type === "success" ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4 w-4 shrink-0" />
                          )}
                          {msg.text}
                        </div>
                      )}

                      {/* Actions Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          disabled={testingPlatform === plat.id}
                          onClick={() => handleSendTestLead(plat)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5 text-indigo-600" />
                          {testingPlatform === plat.id
                            ? "Sending Test Lead..."
                            : "Send Test Lead"}
                        </button>

                        <button
                          type="button"
                          disabled={savingPlatform === plat.id}
                          onClick={() => handleSavePlatform(plat)}
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {savingPlatform === plat.id
                            ? "Saving..."
                            : isConnected
                            ? "Update Settings"
                            : "Save & Connect"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Custom API Keys & Universal Webhook Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Custom REST API Keys
            </h2>
            <p className="text-xs text-slate-500">
              Create additional API keys for custom apps or mobile backends using{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                POST /api/webhooks/leads
              </code>
            </p>
          </div>
        </div>

        <form
          onSubmit={handleCreateCustom}
          className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <input
            type="text"
            required
            placeholder="Key Name (e.g. Mobile App)"
            value={newCustom.name}
            onChange={(e) =>
              setNewCustom({ ...newCustom, name: e.target.value })
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />

          <LuxurySelect
            value={newCustom.source}
            onChange={(val) => setNewCustom({ ...newCustom, source: val })}
            options={(settings?.sources || ["Website"]).map((src) => ({
              value: src,
              label: `Source: ${src}`,
            }))}
          />

          <LuxurySelect
            value={newCustom.defaultStatus}
            onChange={(val) =>
              setNewCustom({ ...newCustom, defaultStatus: val })
            }
            options={statusOptions.map((s) => ({
              value: s.value,
              label: `Stage: ${s.label}`,
            }))}
          />

          <MultiUserSelect
            selectedIds={newCustom.assignedUsers || []}
            users={activeUsersList}
            onChange={(ids) =>
              setNewCustom({
                ...newCustom,
                assignedUsers: ids,
                assignedTo: ids.length === 1 ? ids[0] : "",
              })
            }
          />

          <button
            type="submit"
            disabled={creatingCustom}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {creatingCustom ? "Creating..." : "Create API Key"}
          </button>
        </form>

        {customIntegrations.length > 0 && (
          <div className="space-y-3">
            {customIntegrations.map((item) => {
              const revealed = revealedKeys[item.id];
              const masked = `${item.apiKey.slice(0, 12)}••••••••••••${item.apiKey.slice(-4)}`;
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {item.name}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.source}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {item.leadsCount || 0} leads
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                        {revealed ? item.apiKey : masked}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedKeys((p) => ({
                            ...p,
                            [item.id]: !p[item.id],
                          }))
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        {revealed ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(item.apiKey, item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(item.id)}
                    className="inline-flex items-center gap-1 self-start rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-xl bg-slate-900 p-4 text-slate-200">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <Terminal className="h-3.5 w-3.5" />
            Quick cURL Example (Universal Webhook)
          </div>
          <pre className="overflow-x-auto text-[11px] leading-relaxed text-slate-300">
{`curl -X POST "${origin}/api/webhooks/leads" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{"name":"Priya Sharma","email":"priya@example.com","phone":"+91 9876543210","company":"Acme Corp"}'`}
          </pre>
        </div>
      </div>
    </div>
  );
}
