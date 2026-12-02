"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  CalendarClock,
  Edit,
  Trash2,
  MessageSquare,
  PhoneCall,
  Send,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import LeadModal from "@/components/LeadModal";
import LuxurySelect from "@/components/LuxurySelect";

const ACTIVITY_ICONS = {
  note: MessageSquare,
  call: PhoneCall,
  email: Mail,
  meeting: Users,
};

export default function LeadDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, settings, users } = useCrm();
  const confirmAction = useConfirm();

  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const [actType, setActType] = useState("note");
  const [actContent, setActContent] = useState("");
  const [postingAct, setPostingAct] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      const res = await fetch(`/api/leads/${id}`);
      if (!res.ok) {
        router.push("/leads");
        return;
      }
      const data = await res.json();
      setLead(data.lead);
      setActivities(data.activities || []);
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const canEdit = user?.role !== "viewer";
  const canAssign = user?.role === "admin" || user?.role === "manager";

  const handlePatch = async (patch) => {
    const res = await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      fetchDetail();
    }
  };

  const handleDelete = async () => {
    const ok = await confirmAction({
      title: "Delete Lead",
      message: "Are you sure you want to permanently delete this lead?",
      confirmLabel: "Delete Lead",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;
    const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/leads");
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actContent.trim()) return;
    setPostingAct(true);
    try {
      const res = await fetch(`/api/leads/${id}/activities`, {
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

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-500">
        Loading lead details...
      </div>
    );
  }

  if (!lead) return null;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/leads"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{lead.name}</h1>
            <p className="text-xs text-slate-500">
              Source: {lead.source} · Created{" "}
              {new Date(lead.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
            <button
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
          )}
          {canAssign && (
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Profile Column */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Pipeline Status
              </label>
              <LuxurySelect
                disabled={!canEdit}
                value={lead.status}
                onChange={(val) => handlePatch({ status: val })}
                options={(settings?.statuses || []).map((s) => ({
                  value: s.id,
                  label: s.label,
                  color: s.color,
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Assigned To
              </label>
              <LuxurySelect
                disabled={!canAssign}
                value={lead.assignedTo?.id || ""}
                onChange={(val) => handlePatch({ assignedTo: val || null })}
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

            <div className="border-t border-slate-100 pt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Priority</span>
                <span className="capitalize font-semibold text-slate-800">
                  {lead.priority}
                </span>
              </div>
              {lead.email && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <a
                    href={`mailto:${lead.email}`}
                    className="truncate hover:text-indigo-600"
                  >
                    {lead.email}
                  </a>
                </div>
              )}
              {lead.phone && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <a
                    href={`tel:${lead.phone}`}
                    className="hover:text-indigo-600"
                  >
                    {lead.phone}
                  </a>
                </div>
              )}
              {lead.company && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{lead.company}</span>
                </div>
              )}
              {lead.nextFollowUp && (
                <div className="flex items-center gap-2 text-amber-700 bg-amber-50 rounded-xl px-3 py-2 text-xs font-semibold">
                  <CalendarClock className="h-4 w-4 shrink-0" />
                  Follow-up:{" "}
                  {new Date(lead.nextFollowUp).toLocaleDateString()}
                </div>
              )}
            </div>

            {lead.notesSummary && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Summary Notes
                </p>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {lead.notesSummary}
                </p>
              </div>
            )}

            {settings?.customFields?.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Custom Fields
                </p>
                {settings.customFields.map((cf) => (
                  <div
                    key={cf.key}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-slate-500">{cf.label}</span>
                    <span className="font-medium text-slate-900">
                      {lead.customFields?.[cf.key] || "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Activity Timeline */}
        <div className="lg:col-span-2 space-y-5">
          {canEdit && (
            <form
              onSubmit={handleAddActivity}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {["note", "call", "email", "meeting"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setActType(t)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                      actType === t
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={actContent}
                onChange={(e) => setActContent(e.target.value)}
                placeholder={`Log a ${actType} or follow-up note...`}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingAct || !actContent.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {postingAct ? "Saving..." : "Log Activity"}
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Activity Timeline
            </h2>
            {activities.length === 0 ? (
              <p className="text-sm text-slate-500">No activities yet.</p>
            ) : (
              <div className="space-y-4">
                {activities.map((act) => {
                  const Icon = ACTIVITY_ICONS[act.type] || MessageSquare;
                  return (
                    <div
                      key={act.id}
                      className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {act.user?.name || "System"}{" "}
                            <span className="font-normal text-slate-400">
                              · {act.type.replace("_", " ")}
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(act.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700 whitespace-pre-wrap">
                          {act.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <LeadModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialLead={lead}
        onSaved={() => fetchDetail()}
      />
    </div>
  );
}
