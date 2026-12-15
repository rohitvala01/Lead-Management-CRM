"use client";

import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";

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
  const { toastSuccess, withLoader } = useToast();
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
      await withLoader(
        async () => {
          const url = initialLead
            ? `/api/leads/${initialLead.id}`
            : "/api/leads";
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
            throw new Error(data.error || "Failed to save lead");
          }

          onSaved(data.lead);
          window.dispatchEvent(new Event("crm:refresh-reminders"));
          toastSuccess(
            initialLead
              ? `Lead "${data.lead?.name || form.name}" updated`
              : `Lead "${data.lead?.name || form.name}" created`,
            initialLead ? "Lead Updated" : "Lead Created"
          );
          onClose();
        },
        initialLead ? "Saving lead changes..." : "Creating new lead..."
      );
    } catch (err) {
      setError(err?.message || "Network error while saving lead");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialLead ? "Edit Lead" : "Add New Lead"}
            </h2>
            <p className="text-xs text-slate-500">
              Fill in lead details, status, and assignment
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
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
                options={settings?.sources || ["Website", "Referral", "Other"]}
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

            {canAssign && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign To (Team / Role)
                </label>
                <LuxurySelect
                  value={form.assignedTo}
                  onChange={(val) => setForm({ ...form, assignedTo: val })}
                  options={[
                    { value: "", label: "Unassigned (or Round-Robin)" },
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

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto rounded-xl border border-slate-200 px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 sm:py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : initialLead ? "Save Changes" : "Create Lead"}
              </button>
            </div>
          </form>
        </div>
      </aside>
    </div>
  );
}
