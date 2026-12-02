"use client";

import { useEffect, useState, useCallback } from "react";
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
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";

const ACTIVITY_ICONS = {
  note: MessageSquare,
  call: PhoneCall,
  email: Mail,
  meeting: Users,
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

export default function LeadDrawer({
  open,
  leadId,
  initialMode = "view",
  onClose,
  onSaved,
}) {
  const { user, settings, users } = useCrm();
  const [mounted, setMounted] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [mode, setMode] = useState(initialMode);

  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [actType, setActType] = useState("note");
  const [actContent, setActContent] = useState("");
  const [postingAct, setPostingAct] = useState(false);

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
      setMode(initialMode);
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
        setError(data.error || "Failed to update lead");
        setSaving(false);
        return;
      }
      setLead(data.lead);
      onSaved?.(data.lead);
      window.dispatchEvent(new Event("crm:refresh-reminders"));
      setMode("view");
      fetchDetail();
    } catch {
      setError("Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actContent.trim()) return;
    setPostingAct(true);
    try {
      const res = await fetch(`/api/leads/${leadId}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: actType, content: actContent }),
      });
      if (res.ok) {
        setActContent("");
        fetchDetail();
      }
    } finally {
      setPostingAct(false);
    }
  };

  const handleDeleteActivity = async (activityId) => {
    const res = await fetch(
      `/api/leads/${leadId}/activities/${activityId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setActivities((prev) => prev.filter((a) => a.id !== activityId));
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
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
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

          <div className="flex items-center gap-2">
            {canEdit && !loading && lead && (
              <button
                type="button"
                onClick={() => setMode(mode === "view" ? "edit" : "view")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {mode === "view" ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 text-amber-600" />
                    Edit
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-indigo-600" />
                    View
                  </>
                )}
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Close panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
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
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {(settings?.statuses || []).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Source
                  </label>
                  <select
                    value={form.source}
                    onChange={(e) =>
                      setForm({ ...form, source: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {(settings?.sources || ["Website", "Other"]).map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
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
                    <select
                      value={form.assignedTo}
                      onChange={(e) =>
                        setForm({ ...form, assignedTo: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Unassigned</option>
                      {users
                        .filter((u) => u.role !== "admin")
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                    </select>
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
                          <select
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
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            <option value="">Select...</option>
                            {(cf.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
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
          ) : (
            lead && (
              <div className="space-y-6">
                {/* Summary Card */}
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

                {/* Category-wise Activity Tabs + Logger + Filtered List */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                    {[
                      { id: "note", label: "Note" },
                      { id: "call", label: "Call" },
                      { id: "email", label: "Email" },
                      { id: "meeting", label: "Meeting" },
                    ].map((tab) => {
                      const count = activities.filter(
                        (a) => a.type === tab.id
                      ).length;
                      const active = actType === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActType(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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

                  {canEdit && (
                    <form
                      onSubmit={handleAddActivity}
                      className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-white"
                    >
                      <textarea
                        rows={2}
                        value={actContent}
                        onChange={(e) => setActContent(e.target.value)}
                        placeholder={`Write a ${actType}...`}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={postingAct || !actContent.trim()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {postingAct
                            ? "Saving..."
                            : `Add ${
                                actType.charAt(0).toUpperCase() +
                                actType.slice(1)
                              }`}
                        </button>
                      </div>
                    </form>
                  )}

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-3 capitalize">
                      {actType} Logs
                    </h3>
                    {(() => {
                      const filteredActivities = activities.filter(
                        (a) => a.type === actType
                      );

                      if (filteredActivities.length === 0) {
                        return (
                          <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500">
                            No {actType} entries yet.
                          </p>
                        );
                      }

                      return (
                        <div className="space-y-3">
                          {filteredActivities.map((act) => {
                            const Icon =
                              ACTIVITY_ICONS[act.type] || MessageSquare;
                            return (
                              <div
                                key={act.id}
                                className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                              >
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-slate-800">
                                      {act.user?.name || "System"} ·{" "}
                                      <span className="font-normal text-slate-500">
                                        {act.type}
                                      </span>
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="text-[11px] text-slate-400">
                                        {new Date(
                                          act.createdAt
                                        ).toLocaleDateString()}
                                      </span>
                                      {canEdit && (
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
                                      )}
                                    </div>
                                  </div>
                                  <p className="mt-1 text-xs text-slate-700 whitespace-pre-wrap">
                                    {act.content}
                                  </p>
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
    </div>
  );
}
