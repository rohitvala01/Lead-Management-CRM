"use client";

import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  GitCommitHorizontal,
  UserCheck,
  Sparkles,
  Check,
  Pencil,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import { LeadDetailSkeleton } from "@/components/Skeleton";

const LeadModal = dynamic(() => import("@/components/LeadModal"), {
  ssr: false,
});
const StatusFollowUpModal = dynamic(
  () => import("@/components/StatusFollowUpModal"),
  { ssr: false }
);

const ACTIVITY_ICONS = {
  note: MessageSquare,
  call: PhoneCall,
  email: Mail,
  meeting: Users,
  status_change: GitCommitHorizontal,
  assignment: UserCheck,
  created: Sparkles,
};

export default function LeadDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, settings, users } = useCrm();
  const confirmAction = useConfirm();
  const { toastSuccess, withLoader } = useToast();
  const [deletingLead, setDeletingLead] = useState(false);

  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [statusModal, setStatusModal] = useState({
    open: false,
    targetStatus: "",
  });

  const [actType, setActType] = useState("note");
  const [actContent, setActContent] = useState("");
  const [postingAct, setPostingAct] = useState(false);
  const [editingActId, setEditingActId] = useState(null);
  const [editingActContent, setEditingActContent] = useState("");
  const [savingActEdit, setSavingActEdit] = useState(false);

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
  const canAssign = user?.role === "admin";

  const handlePatch = async (patch) => {
    const isAssign = "assignedTo" in patch;
    const isPriority = "priority" in patch;
    const label = isAssign
      ? "Assigning lead..."
      : isPriority
      ? "Updating priority..."
      : "Updating lead...";
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to update lead");
        }
        await fetchDetail();
        if (isAssign) {
          const assigneeName = data.lead?.assignedTo?.name;
          toastSuccess(
            assigneeName
              ? `Lead assigned to ${assigneeName}`
              : "Lead marked as Unassigned",
            "Lead Assignment"
          );
        } else if (isPriority) {
          toastSuccess(`Priority updated to ${patch.priority}`, "Lead Updated");
        } else {
          toastSuccess("Lead updated successfully");
        }
      }, label);
    } catch {
      // Error toast handled by withLoader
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
    setDeletingLead(true);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete lead");
        }
        toastSuccess("Lead deleted successfully", "Lead Deleted");
        router.push("/leads");
      }, "Deleting lead...");
    } catch {
      setDeletingLead(false);
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!actContent.trim()) return;
    setPostingAct(true);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${id}/activities`, {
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

  if (loading) {
    return <LeadDetailSkeleton />;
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
                onChange={(val) => {
                  if (val !== lead.status) {
                    setStatusModal({ open: true, targetStatus: val });
                  }
                }}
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
                <div className="flex items-center justify-between gap-2 text-amber-700 bg-amber-50 rounded-xl px-3 py-2 text-xs font-semibold">
                  <span className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 shrink-0" />
                    Follow-up:{" "}
                    {new Date(lead.nextFollowUp).toLocaleString("en-US", {
                      month: "short",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setStatusModal({ open: true, targetStatus: lead.status })
                      }
                      className="text-[11px] underline cursor-pointer"
                    >
                      Change
                    </button>
                  )}
                </div>
              )}
              {!lead.nextFollowUp && canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    setStatusModal({ open: true, targetStatus: lead.status })
                  }
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                >
                  <CalendarClock className="h-3.5 w-3.5" />
                  Set Follow-up &amp; Remark
                </button>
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
                  const isEditingThis = editingActId === act.id;
                  const statuses = settings?.statuses || [];
                  const fromSt = act.meta?.fromStatus
                    ? statuses.find((s) => s.id === act.meta.fromStatus)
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
                      className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {act.user?.name || "System"}{" "}
                            <span className="font-normal capitalize text-slate-400">
                              · {act.type.replace("_", " ")}
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400">
                              {new Date(act.createdAt).toLocaleString()}
                            </span>
                            {canEdit && !isEditingThis && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingActId(act.id);
                                    setEditingActContent(extractedRemark || "");
                                  }}
                                  className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                                  title="Edit entry"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await confirmAction({
                                      title: "Delete Entry",
                                      message:
                                        "Are you sure you want to delete this log entry permanently?",
                                      confirmLabel: "Delete",
                                      tone: "danger",
                                      icon: "trash",
                                    });
                                    if (!ok) return;
                                    try {
                                      await withLoader(async () => {
                                        const res = await fetch(
                                          `/api/leads/${id}/activities/${act.id}`,
                                          { method: "DELETE" }
                                        );
                                        const data = await res.json().catch(() => ({}));
                                        if (!res.ok) {
                                          throw new Error(data.error || "Failed to delete entry");
                                        }
                                        setActivities((prev) =>
                                          prev.filter((a) => a.id !== act.id)
                                        );
                                        toastSuccess("Activity entry deleted", "Entry Deleted");
                                      }, "Deleting entry...");
                                    } catch {
                                      // Error toast handled by withLoader
                                    }
                                  }}
                                  className="rounded-md p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
                            {act.meta?.fromStatus && act.meta?.toStatus && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                                <span
                                  className="rounded-md px-1.5 py-0.5"
                                  style={{
                                    backgroundColor: `${
                                      fromSt?.color || "#94a3b8"
                                    }1a`,
                                    color: fromSt?.color || "#475569",
                                  }}
                                >
                                  {fromSt?.label || act.meta.fromStatus}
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
                              className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm focus:outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingActId(null);
                                  setEditingActContent("");
                                }}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={
                                  savingActEdit || !editingActContent.trim()
                                }
                                onClick={async () => {
                                  setSavingActEdit(true);
                                  try {
                                    await withLoader(async () => {
                                      const res = await fetch(
                                        `/api/leads/${id}/activities/${act.id}`,
                                        {
                                          method: "PATCH",
                                          headers: {
                                            "Content-Type": "application/json",
                                          },
                                          body: JSON.stringify({
                                            content: editingActContent.trim(),
                                          }),
                                        }
                                      );
                                      const data = await res.json().catch(() => ({}));
                                      if (!res.ok) {
                                        throw new Error(data.error || "Failed to update entry");
                                      }
                                      setActivities((prev) =>
                                        prev.map((a) =>
                                          a.id === act.id ? data.activity : a
                                        )
                                      );
                                      setEditingActId(null);
                                      setEditingActContent("");
                                      toastSuccess("Activity entry updated", "Entry Updated");
                                    }, "Updating entry...");
                                  } catch {
                                    // Error toast handled by withLoader
                                  } finally {
                                    setSavingActEdit(false);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                                {savingActEdit ? "Saving..." : "Save"}
                              </button>
                            </div>
                          </div>
                        ) : extractedRemark ? (
                          <p className="mt-1.5 text-sm text-slate-700 whitespace-pre-wrap">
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

      <StatusFollowUpModal
        open={statusModal.open}
        lead={lead}
        targetStatus={statusModal.targetStatus}
        onClose={() => setStatusModal({ open: false, targetStatus: "" })}
        onSaved={() => fetchDetail()}
      />
    </div>
  );
}
