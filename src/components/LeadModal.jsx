"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";

function toLocalDateTimeInput(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function LeadModal({ open, onClose, onSaved, initialLead = null }) {
  const { user, settings, users } = useCrm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    jobTitle: "",
    status: "new",
    source: "Website",
    priority: "medium",
    assignedTo: "",
    nextFollowUp: "",
    notesSummary: "",
    customFields: {},
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialLead) {
      setForm({
        name: initialLead.name || "",
        email: initialLead.email || "",
        phone: initialLead.phone || "",
        company: initialLead.company || "",
        jobTitle: initialLead.jobTitle || "",
        status: initialLead.status || settings?.statuses?.[0]?.id || "new",
        source: initialLead.source || settings?.sources?.[0] || "Website",
        priority: initialLead.priority || "medium",
        assignedTo: initialLead.assignedTo?.id || "",
        nextFollowUp: toLocalDateTimeInput(initialLead.nextFollowUp),
        notesSummary: initialLead.notesSummary || "",
        customFields: initialLead.customFields || {},
      });
    } else {
      setForm({
        name: "",
        email: "",
        phone: "",
        company: "",
        jobTitle: "",
        status: settings?.statuses?.[0]?.id || "new",
        source: settings?.sources?.[0] || "Website",
        priority: "medium",
        assignedTo: user?.role === "agent" ? user.id : "",
        nextFollowUp: "",
        notesSummary: "",
        customFields: {},
      });
    }
  }, [open, initialLead, settings, user]);

  if (!open) return null;

  const canAssign = user?.role === "admin";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const url = initialLead ? `/api/leads/${initialLead.id}` : "/api/leads";
      const method = initialLead ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          assignedTo: form.assignedTo || null,
          nextFollowUp: form.nextFollowUp || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save lead");
        setSaving(false);
        return;
      }

      onSaved(data.lead);
      window.dispatchEvent(new Event("crm:refresh-reminders"));
      onClose();
    } catch {
      setError("Network error while saving lead");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialLead ? "Edit Lead" : "Add New Lead"}
            </h2>
            <p className="text-xs text-slate-500">
              Fill in lead details, status, and assignment
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
                placeholder="John Doe"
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
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="john@company.com"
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
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 555-0123"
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
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Acme Inc."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {(settings?.sources || ["Website", "Referral", "Other"]).map(
                  (src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {canAssign && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign To (Team / Role)
                </label>
                <select
                  value={form.assignedTo}
                  onChange={(e) =>
                    setForm({ ...form, assignedTo: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Unassigned (or Round-Robin)</option>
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {settings?.customFields?.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Custom Fields
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {settings.customFields.map((cf) => (
                  <div key={cf.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {cf.label} {cf.required ? "*" : ""}
                    </label>
                    {cf.type === "select" ? (
                      <select
                        required={cf.required}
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
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                        type={cf.type === "number" ? "number" : cf.type === "date" ? "date" : "text"}
                        required={cf.required}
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
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes / Requirements
            </label>
            <textarea
              rows={3}
              value={form.notesSummary}
              onChange={(e) =>
                setForm({ ...form, notesSummary: e.target.value })
              }
              placeholder="Key context or requirements..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : initialLead ? "Save Changes" : "Create Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
