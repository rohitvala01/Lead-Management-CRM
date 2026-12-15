"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  X,
  Mail,
  Phone,
  Building2,
  CalendarClock,
  Pencil,
  Eye,
  Send,
  MessageSquare,
  PhoneCall,
  Users,
  Save,
  Trash2,
  GitCommitHorizontal,
  UserCheck,
  Sparkles,
  Check,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import StatusFollowUpModal from "@/components/StatusFollowUpModal";

const ACTIVITY_ICONS = {
  note: MessageSquare,
  call: PhoneCall,
  email: Mail,
  meeting: Users,
  status_change: GitCommitHorizontal,
  assignment: UserCheck,
  created: Sparkles,
};

function toLocalDateTimeInput(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function matchesHistoryTab(act, tabId) {
  if (tabId === "all") return true;
  if (tabId === "status_change") {
    return act.type === "status_change" || Boolean(act.meta?.isFollowUp);
  }
  if (tabId === "note") {
    return (
      (act.type === "note" && act.meta?.channel !== "chat") ||
      act.meta?.channel === "note"
    );
  }
  if (tabId === "chat") {
    return act.meta?.channel === "chat";
  }
  return act.type === tabId || act.meta?.channel === tabId;
}

export default function LeadDrawer({
  open,
  leadId,
  initialMode = "view",
  onClose,
  onSaved,
}) {
  const { user, settings, users } = useCrm();
  const confirmAction = useConfirm();
  const { toastSuccess, withLoader } = useToast();
  const [mounted, setMounted] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [mode, setMode] = useState(initialMode);

  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [historyFilter, setHistoryFilter] = useState("all");
  const [actType, setActType] = useState("note");
  const [actContent, setActContent] = useState("");
  const [postingAct, setPostingAct] = useState(false);
  const [editingActId, setEditingActId] = useState(null);
  const [editingActContent, setEditingActContent] = useState("");
  const [savingActEdit, setSavingActEdit] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const historyRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    status: "new",
    source: "Website",
    priority: "medium",
    assignedTo: "",
    nextFollowUp: "",
    notesSummary: "",
    customFields: {},
  });

  // Smooth open/close transition lifecycle
  useEffect(() => {
    if (open) {
      setMounted(true);
      setMode(initialMode || "view");
      if (initialMode === "history") {
        setHistoryFilter("all");
      }
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimateIn(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setAnimateIn(false);
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open, initialMode]);

  const fetchDetail = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/leads/${leadId}`);
      if (!res.ok) return;
      const data = await res.json();
      setLead(data.lead);
      setActivities(data.activities || []);
      setForm({
        name: data.lead.name || "",
        email: data.lead.email || "",
        phone: data.lead.phone || "",
        company: data.lead.company || "",
        status: data.lead.status || "new",
        source: data.lead.source || "Website",
        priority: data.lead.priority || "medium",
        assignedTo: data.lead.assignedTo?.id || "",
        nextFollowUp: toLocalDateTimeInput(data.lead.nextFollowUp),
        notesSummary: data.lead.notesSummary || "",
        customFields: data.lead.customFields || {},
      });
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    if (open && leadId) {
      fetchDetail();
    }
  }, [open, leadId, fetchDetail]);

  if (!mounted) return null;

  const canEdit = user?.role !== "viewer";
  const canAssign = user?.role === "admin";

  const statusObj = (settings?.statuses || []).find(
    (s) => s.id === lead?.status
  );

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${leadId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            assignedTo: form.assignedTo || null,
            nextFollowUp: form.nextFollowUp || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update lead");
        }
        setLead(data.lead);
        onSaved?.(data.lead);
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess("Lead details updated successfully", "Lead Updated");
        setMode("view");
        fetchDetail();
      }, "Saving lead changes...");
    } catch (err) {
      setError(err?.message || "Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actContent.trim()) return;
    setPostingAct(true);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${leadId}/activities`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: actType, content: actContent }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to add activity");
        }
        setActContent("");
        toastSuccess("Activity note added", "Activity Added");
        fetchDetail();
      }, "Adding activity...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setPostingAct(false);
    }
  };

  const handleDeleteActivity = async (activityId) => {
    const ok = await confirmAction({
      title: "Delete Entry",
      message: "Are you sure you want to delete this log entry permanently?",
      confirmLabel: "Delete",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;

    try {
      await withLoader(async () => {
        const res = await fetch(
          `/api/leads/${leadId}/activities/${activityId}`,
          { method: "DELETE" }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete entry");
        }
        setActivities((prev) => prev.filter((a) => a.id !== activityId));
        toastSuccess("Activity log deleted", "Entry Deleted");
      }, "Deleting entry...");
    } catch {
      // Error toast handled by withLoader
    }
  };

  const handleSaveEditActivity = async (activityId) => {
    if (!editingActContent.trim()) return;
    setSavingActEdit(true);
    try {
      await withLoader(async () => {
        const res = await fetch(
          `/api/leads/${leadId}/activities/${activityId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: editingActContent.trim() }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to update entry");
        }
        setActivities((prev) =>
          prev.map((a) => (a.id === activityId ? data.activity : a))
        );
        setEditingActId(null);
        setEditingActContent("");
        toastSuccess("Activity log updated", "Entry Updated");
      }, "Updating entry...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setSavingActEdit(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          animateIn ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Right Side Panel */}
      <aside
        className={`relative z-10 flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl border-l border-slate-200 transition-transform duration-300 ease-out ${
          animateIn ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4 bg-slate-50/70">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                  {lead?.leadCode || "LEAD"}
                </span>
                {statusObj && (
                  <span
                    style={{
                      backgroundColor: `${statusObj.color}18`,
                      color: statusObj.color,
                    }}
                    className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                  >
                    {statusObj.label}
                  </span>
                )}
              </div>
              <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                {loading ? "Loading..." : lead?.name || "Lead Details"}
              </h2>
            </div>

            <button
              onClick={onClose}
              className="shrink-0 rounded-xl p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Close panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {canEdit && !loading && lead && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStatusModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                Status &amp; Follow-up
              </button>
              {mode !== "view" && (
                <button
                  type="button"
                  onClick={() => setMode("view")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  Details
                </button>
              )}
              {mode !== "history" && (
                <button
                  type="button"
                  onClick={() => setMode("history")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  History
                </button>
              )}
              {mode !== "edit" && (
                <button
                  type="button"
                  onClick={() => setMode("edit")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  Edit
                </button>
              )}
            </div>
          )}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-24 rounded-2xl bg-slate-100" />
              <div className="h-40 rounded-2xl bg-slate-100" />
            </div>
          ) : mode === "edit" ? (
            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) =>
                      setForm({ ...form, company: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <LuxurySelect
                    value={form.status}
                    onChange={(val) => setForm({ ...form, status: val })}
                    options={(settings?.statuses || []).map((st) => ({
                      value: st.id,
                      label: st.label,
                      color: st.color,
                    }))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Source
                  </label>
                  <LuxurySelect
                    value={form.source}
                    onChange={(val) => setForm({ ...form, source: val })}
                    options={settings?.sources || ["Website", "Other"]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <LuxurySelect
                    value={form.priority}
                    onChange={(val) => setForm({ ...form, priority: val })}
                    options={[
                      { value: "low", label: "Low", color: "#10b981" },
                      { value: "medium", label: "Medium", color: "#f59e0b" },
                      { value: "high", label: "High", color: "#f43f5e" },
                      { value: "urgent", label: "Urgent", color: "#dc2626" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Next Follow-up (Date &amp; Time)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.nextFollowUp}
                    onChange={(e) =>
                      setForm({ ...form, nextFollowUp: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                {canAssign && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned To
                    </label>
                    <LuxurySelect
                      value={form.assignedTo}
                      onChange={(val) => setForm({ ...form, assignedTo: val })}
                      options={[
                        { value: "", label: "Unassigned" },
                        ...users
                          .filter((u) => u.role !== "admin")
                          .map((u) => ({
                            value: u.id,
                            label: `${u.name} (${u.role})`,
                          })),
                      ]}
                    />
                  </div>
                )}
              </div>

              {settings?.customFields?.length > 0 && (
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Custom Fields
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {settings.customFields.map((cf) => (
                      <div key={cf.key}>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {cf.label}
                        </label>
                        {cf.type === "select" ? (
                          <LuxurySelect
                            value={form.customFields?.[cf.key] || ""}
                            onChange={(val) =>
                              setForm({
                                ...form,
                                customFields: {
                                  ...form.customFields,
                                  [cf.key]: val,
                                },
                              })
                            }
                            placeholder="Select..."
                            options={[
                              { value: "", label: "Select..." },
                              ...(cf.options || []).map((opt) => ({
                                value: opt,
                                label: opt,
                              })),
                            ]}
                          />
                        ) : (
                          <input
                            type={cf.type}
                            value={form.customFields?.[cf.key] || ""}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                customFields: {
                                  ...form.customFields,
                                  [cf.key]: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes / Summary
                </label>
                <textarea
                  rows={3}
                  value={form.notesSummary}
                  onChange={(e) =>
                    setForm({ ...form, notesSummary: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMode("view")}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : mode === "view" ? (
            lead && (
              <div className="space-y-6">
                {/* Summary Card (Lead Details Only) */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-xs text-slate-500">Source</span>
                      <p className="font-semibold text-slate-900">
                        {lead.source || "Website"}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Priority</span>
                      <p className="font-semibold capitalize text-slate-900">
                        {lead.priority}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Assigned To</span>
                      <p className="font-semibold text-slate-900">
                        {lead.assignedTo?.name || "Unassigned"}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Follow-up</span>
                      <p className="font-semibold text-slate-900">
                        {lead.nextFollowUp
                          ? new Date(lead.nextFollowUp).toLocaleString("en-US", {
                              month: "short",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Not set"}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <span className="text-xs text-slate-500">
                        Created Date &amp; Time
                      </span>
                      <p className="font-semibold text-slate-900">
                        {lead.createdAt
                          ? new Date(lead.createdAt).toLocaleString("en-US", {
                              month: "short",
                              day: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-200/70 pt-3 space-y-2">
                    {lead.email && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Mail className="h-4 w-4 text-slate-400" />
                        <span>{lead.email}</span>
                      </div>
                    )}
                    {lead.phone && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span>{lead.phone}</span>
                      </div>
                    )}
                    {lead.company && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Building2 className="h-4 w-4 text-slate-400" />
                        <span>{lead.company}</span>
                      </div>
                    )}
                    {lead.nextFollowUp && (
                      <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold pt-1">
                        <CalendarClock className="h-4 w-4" />
                        Scheduled follow-up:{" "}
                        {new Date(lead.nextFollowUp).toLocaleString("en-US", {
                          month: "short",
                          day: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </div>

                  {lead.notesSummary && (
                    <div className="border-t border-slate-200/70 pt-3">
                      <span className="text-xs font-semibold text-slate-500">
                        Notes
                      </span>
                      <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">
                        {lead.notesSummary}
                      </p>
                    </div>
                  )}
                </div>

                {/* Campaign & Platform Arrival Details */}
                {(() => {
                  const cf = lead.customFields || {};
                  const platformLabel =
                    cf.metaPlatform === "ig"
                      ? "Instagram (Meta Ads)"
                      : cf.metaPlatform === "fb"
                      ? "Facebook (Meta Ads)"
                      : cf.metaPlatform || lead.source || "";
                  const campaignVal =
                    cf.metaCampaignName ||
                    cf.metaCampaignId ||
                    cf.googleCampaignId ||
                    "";
                  const formVal =
                    cf.metaFormName || cf.metaFormId || cf.googleFormId || "";
                  const hasCampaignData =
                    campaignVal ||
                    formVal ||
                    cf.metaPlatform ||
                    cf.metaAdSetName ||
                    cf.metaAdName ||
                    cf.metaPageId;

                  if (!hasCampaignData) return null;

                  return (
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-2.5 text-sm">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                        Campaign &amp; Platform Source
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {platformLabel && (
                          <div>
                            <span className="text-slate-500">Platform</span>
                            <p className="font-semibold text-slate-900">
                              {platformLabel}
                            </p>
                          </div>
                        )}
                        {campaignVal && (
                          <div>
                            <span className="text-slate-500">Campaign</span>
                            <p className="font-semibold text-slate-900">
                              {cf.metaCampaignName
                                ? cf.metaCampaignName
                                : `ID: ${campaignVal}`}
                            </p>
                          </div>
                        )}
                        {cf.metaAdSetName && (
                          <div>
                            <span className="text-slate-500">Ad Set</span>
                            <p className="font-semibold text-slate-900">
                              {cf.metaAdSetName}
                            </p>
                          </div>
                        )}
                        {cf.metaAdName && (
                          <div>
                            <span className="text-slate-500">Ad Name</span>
                            <p className="font-semibold text-slate-900">
                              {cf.metaAdName}
                            </p>
                          </div>
                        )}
                        {formVal && (
                          <div>
                            <span className="text-slate-500">Lead Form</span>
                            <p className="font-semibold text-slate-900">
                              {cf.metaFormName
                                ? cf.metaFormName
                                : `ID: ${formVal}`}
                            </p>
                          </div>
                        )}
                        {cf.metaPageId && (
                          <div>
                            <span className="text-slate-500">Page ID</span>
                            <p className="font-mono text-[11px] font-semibold text-slate-700">
                              {cf.metaPageId}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )
          ) : (
            lead && (
              <div className="space-y-6">
                {/* Unified History & Quick Remark Logger (History Mode Only) */}
                <div ref={historyRef} className="space-y-4">
                  <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200 pb-3 sm:flex-wrap">
                    {[
                      { id: "all", label: "All History" },
                      { id: "note", label: "Remarks / Notes" },
                      { id: "call", label: "Calls" },
                      { id: "email", label: "Emails" },
                      { id: "chat", label: "Chat / WhatsApp" },
                      { id: "meeting", label: "Meetings" },
                    ].map((tab) => {
                      const count = activities.filter((a) =>
                        matchesHistoryTab(a, tab.id)
                      ).length;
                      const active = historyFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHistoryFilter(tab.id)}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? "bg-indigo-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-white text-slate-600"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-3">
                      {historyFilter === "all"
                        ? "Complete Lead History"
                        : `${historyFilter.replace("_", " ")} History`}
                    </h3>
                    {(() => {
                      const filteredActivities = activities.filter((a) =>
                        matchesHistoryTab(a, historyFilter)
                      );

                      if (filteredActivities.length === 0) {
                        return (
                          <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                            No history entries yet.
                          </p>
                        );
                      }

                      return (
                        <div className="space-y-3">
                          {filteredActivities.map((act) => {
                            const Icon =
                              ACTIVITY_ICONS[act.type] || MessageSquare;
                            const isEditingThis = editingActId === act.id;
                            const statuses = settings?.statuses || [];
                            const fromSt = act.meta?.fromStatus
                              ? statuses.find(
                                  (s) => s.id === act.meta.fromStatus
                                )
                              : null;
                            const toSt = act.meta?.toStatus
                              ? statuses.find((s) => s.id === act.meta.toStatus)
                              : null;
                            const extractedRemark =
                              act.meta?.remark ||
                              (act.type === "status_change"
                                ? act.content?.includes(" — ")
                                  ? act.content.split(" — ").slice(1).join(" — ")
                                  : act.content?.startsWith("Status changed") ||
                                    act.content?.startsWith("Moved from")
                                  ? ""
                                  : act.content
                                : act.content);

                            return (
                              <div
                                key={act.id}
                                className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                              >
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold text-slate-800 truncate">
                                        {act.user?.name || "System"}
                                      </p>
                                      <p className="text-[11px] capitalize text-slate-400">
                                        {act.type.replace("_", " ")} ·{" "}
                                        {new Date(
                                          act.createdAt
                                        ).toLocaleString("en-US", {
                                          month: "short",
                                          day: "numeric",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      {canEdit && !isEditingThis && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingActId(act.id);
                                              setEditingActContent(
                                                extractedRemark || ""
                                              );
                                            }}
                                            className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors cursor-pointer"
                                            title="Edit entry"
                                          >
                                            <Pencil className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteActivity(act.id)
                                            }
                                            className="rounded-md p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                                            title="Delete entry"
                                          >
                                            <Trash2 className="h-3.5 w-3.5" />
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>

                                  {(act.meta?.fromStatus ||
                                    act.meta?.toStatus ||
                                    act.meta?.nextFollowUp ||
                                    act.meta?.channel) && (
                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                      {act.meta?.fromStatus &&
                                        act.meta?.toStatus && (
                                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                                            <span
                                              className="rounded-md px-1.5 py-0.5"
                                              style={{
                                                backgroundColor: `${
                                                  fromSt?.color || "#94a3b8"
                                                }1a`,
                                                color:
                                                  fromSt?.color || "#475569",
                                              }}
                                            >
                                              {fromSt?.label ||
                                                act.meta.fromStatus}
                                            </span>
                                            <ArrowRight className="h-3 w-3 text-slate-400" />
                                            <span
                                              className="rounded-md px-1.5 py-0.5"
                                              style={{
                                                backgroundColor: `${
                                                  toSt?.color || "#6366f1"
                                                }1a`,
                                                color: toSt?.color || "#4f46e5",
                                              }}
                                            >
                                              {toSt?.label || act.meta.toStatus}
                                            </span>
                                          </span>
                                        )}

                                      {act.meta?.channel && (
                                        <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                                          {act.meta.channel === "chat"
                                            ? "Chat / WhatsApp"
                                            : act.meta.channel}
                                        </span>
                                      )}

                                      {act.meta?.nextFollowUp && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                          <CalendarClock className="h-3 w-3" />
                                          Follow-up:{" "}
                                          {new Date(
                                            act.meta.nextFollowUp
                                          ).toLocaleString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {isEditingThis ? (
                                    <div className="mt-2 space-y-2">
                                      <textarea
                                        rows={2}
                                        value={editingActContent}
                                        onChange={(e) =>
                                          setEditingActContent(e.target.value)
                                        }
                                        placeholder="Enter remark..."
                                        className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
                                      />
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingActId(null);
                                            setEditingActContent("");
                                          }}
                                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          disabled={
                                            savingActEdit ||
                                            !editingActContent.trim()
                                          }
                                          onClick={() =>
                                            handleSaveEditActivity(act.id)
                                          }
                                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                                        >
                                          <Check className="h-3 w-3" />
                                          {savingActEdit ? "Saving..." : "Save"}
                                        </button>
                                      </div>
                                    </div>
                                  ) : extractedRemark ? (
                                    <p className="mt-1.5 text-xs text-slate-700 whitespace-pre-wrap">
                                      {(act.type === "status_change" ||
                                        act.meta?.isFollowUp) && (
                                        <span className="font-semibold text-slate-900">
                                          Remark:{" "}
                                        </span>
                                      )}
                                      {extractedRemark}
                                    </p>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </aside>

      <StatusFollowUpModal
        open={statusModalOpen}
        lead={lead}
        targetStatus={lead?.status}
        onClose={() => setStatusModalOpen(false)}
        onSaved={(updatedLead) => {
          if (updatedLead) {
            setLead(updatedLead);
            onSaved?.(updatedLead);
          }
          fetchDetail();
        }}
      />
    </div>
  );
}
