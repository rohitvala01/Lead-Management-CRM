"use client";

import { useEffect, useState } from "react";
import {
  X,
  CalendarClock,
  MessageSquarePlus,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";

function toLocalParts(val) {
  if (!val) return { date: "", time: "" };
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export default function StatusFollowUpModal({
  open,
  onClose,
  lead,
  targetStatus,
  onSaved,
}) {
  const { settings } = useCrm();
  const { toastSuccess, withLoader } = useToast();
  const [status, setStatus] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [channel, setChannel] = useState("note");
  const [remark, setRemark] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && lead) {
      setStatus(targetStatus || lead.status || "new");
      const parts = toLocalParts(lead.nextFollowUp);
      setFollowUpDate(parts.date);
      setFollowUpTime(parts.time);
      setChannel("note");
      setRemark("");
      setError("");
    }
  }, [open, lead, targetStatus]);

  if (!open || !lead) return null;

  const statuses = settings?.statuses || [];
  const fromObj = statuses.find((s) => s.id === lead.status);
  const toObj = statuses.find((s) => s.id === status);

  const submitPatch = async ({ includeFollowUpAndRemark = true } = {}) => {
    setSaving(true);
    setError("");
    try {
      await withLoader(async () => {
        const payload = { status };
        if (includeFollowUpAndRemark) {
          if (followUpDate) {
            const timeVal = followUpTime || "10:00";
            payload.nextFollowUp = new Date(
              `${followUpDate}T${timeVal}`
            ).toISOString();
          } else {
            payload.nextFollowUp = null;
          }
          if (remark.trim()) {
            payload.remark = remark.trim();
            payload.channel = channel;
          }
        }

        const res = await fetch(`/api/leads/${lead.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update lead");
        }
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess(
          `Status updated to ${toObj?.label || status}`,
          "Status Updated"
        );
        onSaved?.(data.lead);
        onClose();
      }, "Updating lead status...");
    } catch (err) {
      setError(err?.message || "Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPatch({ includeFollowUpAndRemark: true });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 truncate">
              Update Status &amp; Follow-up
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {lead.name}
              {lead.company ? ` · ${lead.company}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 sm:space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Status Transition */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border"
                style={{
                  borderColor: `${fromObj?.color || "#94a3b8"}40`,
                  backgroundColor: `${fromObj?.color || "#94a3b8"}15`,
                  color: fromObj?.color || "#475569",
                }}
              >
                {fromObj?.label || lead.status}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border"
                style={{
                  borderColor: `${toObj?.color || "#6366f1"}40`,
                  backgroundColor: `${toObj?.color || "#6366f1"}18`,
                  color: toObj?.color || "#4f46e5",
                }}
              >
                {toObj?.label || status}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Status
              </label>
              <LuxurySelect
                value={status}
                onChange={setStatus}
                options={statuses.map((s) => ({
                  value: s.id,
                  label: s.label,
                  color: s.color,
                }))}
              />
            </div>
          </div>

          {/* Follow-up Timing */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <CalendarClock className="h-3.5 w-3.5 text-indigo-600" />
                Next Follow-up Date &amp; Time
              </label>
              {(followUpDate || followUpTime) && (
                <button
                  type="button"
                  onClick={() => {
                    setFollowUpDate("");
                    setFollowUpTime("");
                  }}
                  className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                  Date
                </span>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => {
                    setFollowUpDate(e.target.value);
                    if (e.target.value && !followUpTime) {
                      setFollowUpTime("10:00");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <span className="block text-[11px] font-medium text-slate-500 mb-1">
                  Time
                </span>
                <input
                  type="time"
                  value={followUpTime}
                  onChange={(e) => setFollowUpTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Remark / Note */}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <MessageSquarePlus className="h-3.5 w-3.5 text-indigo-600" />
              Remark / Log Channel
            </label>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "note", label: "Note" },
                { id: "call", label: "Call" },
                { id: "email", label: "Email" },
                { id: "chat", label: "Chat / WhatsApp" },
                { id: "meeting", label: "Meeting" },
              ].map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    channel === ch.id
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Write what was discussed, next steps, or follow-up remark..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 border-t border-slate-100 pt-4 pb-2 sm:pb-0">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto rounded-xl border border-slate-200 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            {status !== lead.status && (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitPatch({ includeFollowUpAndRemark: false })}
                className="w-full sm:w-auto rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
              >
                Just Update Status
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 sm:py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : "Save Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
