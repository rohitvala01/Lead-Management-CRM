"use client";

import { useEffect, useState, useCallback } from "react";
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Terminal,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import LuxurySelect from "@/components/LuxurySelect";

export default function IntegrationsManager() {
  const { settings, users } = useCrm();
  const confirmAction = useConfirm();
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState({});
  const [copiedId, setCopiedId] = useState("");

  const [newInt, setNewInt] = useState({
    name: "",
    source: "Website",
    defaultStatus: "new",
    assignedTo: "",
  });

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

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newInt.name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newInt),
      });
      if (res.ok) {
        const { integration } = await res.json();
        setIntegrations((prev) => [integration, ...prev]);
        setRevealedKeys((prev) => ({ ...prev, [integration.id]: true }));
        setNewInt({
          name: "",
          source: settings?.sources?.[0] || "Website",
          defaultStatus: settings?.statuses?.[0]?.id || "new",
          assignedTo: "",
        });
      }
    } finally {
      setCreating(false);
    }
  };

  const handlePatch = async (id, patch) => {
    const res = await fetch(`/api/integrations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { integration } = await res.json();
      setIntegrations((prev) =>
        prev.map((item) => (item.id === id ? integration : item))
      );
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirmAction({
      title: "Delete API Key",
      message: "Are you sure you want to delete this API key? External apps using it will stop working.",
      confirmLabel: "Delete Key",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;
    const res = await fetch(`/api/integrations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setIntegrations((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const copyText = (text, tag) => {
    navigator.clipboard.writeText(text);
    setCopiedId(tag);
    setTimeout(() => setCopiedId(""), 1800);
  };

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/leads`
      : "/api/webhooks/leads";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              API Keys &amp; Webhook Integrations
            </h2>
            <p className="text-xs text-slate-500">
              Connect external websites, Meta Lead Ads, Google Ads, WhatsApp, or Zapier to{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                POST /api/webhooks/leads
              </code>
            </p>
          </div>
        </div>
      </div>

      {/* Create New Integration */}
      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Integration Name (e.g. Facebook Ads)"
          value={newInt.name}
          onChange={(e) => setNewInt({ ...newInt, name: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />

        <LuxurySelect
          value={newInt.source}
          onChange={(val) => setNewInt({ ...newInt, source: val })}
          options={(settings?.sources || ["Website", "Other"]).map((src) => ({
            value: src,
            label: `Source: ${src}`,
          }))}
        />

        <LuxurySelect
          value={newInt.defaultStatus}
          onChange={(val) => setNewInt({ ...newInt, defaultStatus: val })}
          options={(settings?.statuses || []).map((st) => ({
            value: st.id,
            label: `Status: ${st.label}`,
            color: st.color,
          }))}
        />

        <LuxurySelect
          value={newInt.assignedTo}
          onChange={(val) => setNewInt({ ...newInt, assignedTo: val })}
          options={[
            { value: "", label: "Assign: Auto / Round-Robin" },
            ...users
              .filter((u) => u.role !== "admin")
              .map((u) => ({
                value: u.id,
                label: `Assign: ${u.name}`,
              })),
          ]}
        />

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {creating ? "Generating..." : "Generate API Key"}
        </button>
      </form>

      {/* Integrations List */}
      {loading ? (
        <p className="py-6 text-center text-xs text-slate-400">
          Loading integrations...
        </p>
      ) : integrations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
          No API keys created yet. Generate one above to connect your first external lead source.
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map((item) => {
            const revealed = Boolean(revealedKeys[item.id]);
            const maskedKey = `${item.apiKey.slice(0, 12)}••••••••••••••••${item.apiKey.slice(-4)}`;
            const curlSnippet = `curl -X POST "${webhookUrl}" -H "Content-Type: application/json" -H "x-api-key: ${item.apiKey}" -d '{"name":"John Doe","email":"john@example.com","phone":"9876543210","company":"Acme"}'`;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.name}
                    </h3>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {item.source}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.assignedTo?.name
                        ? `Assigned: ${item.assignedTo.name}`
                        : "Round-Robin / Unassigned"}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {item.leadsCount || 0} leads received
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handlePatch(item.id, { isActive: !item.isActive })
                      }
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                        item.isActive
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      }`}
                    >
                      {item.isActive ? "Active" : "Paused"}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirmAction({
                          title: "Regenerate API Key",
                          message:
                            "Generate a new API key? The previous key will immediately stop working.",
                          confirmLabel: "Regenerate",
                          tone: "warning",
                        });
                        if (ok) {
                          handlePatch(item.id, { regenerateKey: true });
                        }
                      }}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                      title="Regenerate API Key"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Delete Integration"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-[240px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 truncate">
                    {revealed ? item.apiKey : maskedKey}
                  </code>

                  <button
                    type="button"
                    onClick={() =>
                      setRevealedKeys((prev) => ({
                        ...prev,
                        [item.id]: !revealed,
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Show
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => copyText(item.apiKey, `key-${item.id}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedId === `key-${item.id}` ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Key
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => copyText(curlSnippet, `curl-${item.id}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedId === `curl-${item.id}` ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied cURL
                      </>
                    ) : (
                      <>
                        <Terminal className="h-3.5 w-3.5" />
                        Copy cURL
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
