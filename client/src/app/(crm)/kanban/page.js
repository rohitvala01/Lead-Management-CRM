"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, GripVertical } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import LeadModal from "@/components/LeadModal";

export default function KanbanPage() {
  const { user, settings } = useCrm();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedId, setDraggedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const canEdit = user?.role !== "viewer";

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch("/api/leads");
      const data = await res.json();
      setLeads(data.leads || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const moveLeadToStatus = async (leadId, newStatus) => {
    const existing = leads.find((l) => l.id === leadId);
    if (!existing || existing.status === newStatus) return;

    // Optimistic UI update
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
    );

    const res = await fetch(`/api/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });

    if (!res.ok) {
      fetchLeads();
    } else {
      window.dispatchEvent(new Event("crm:refresh-reminders"));
    }
  };

  const statuses = settings?.statuses || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Status Pipeline
          </h1>
          <p className="text-sm text-slate-500">
            Drag and drop leads across stages to update their status.
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer self-start"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">
          Loading pipeline board...
        </div>
      ) : (
        <div className="space-y-4">
          {statuses.map((col) => {
            const colLeads = leads.filter((l) => l.status === col.id);

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  if (canEdit) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (canEdit && draggedId) {
                    moveLeadToStatus(draggedId, col.id);
                    setDraggedId(null);
                  }
                }}
                className="rounded-2xl border border-slate-200 bg-slate-100/70 p-4 transition-colors"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: col.color }}
                    />
                    <h2 className="text-sm font-bold text-slate-800">
                      {col.label}
                    </h2>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                      {colLeads.length}
                    </span>
                  </div>
                </div>

                {colLeads.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300/80 bg-white/40 py-4 text-center text-xs font-medium text-slate-500">
                    No leads in {col.label} — drag a lead here
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {colLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable={canEdit}
                        onDragStart={() => setDraggedId(lead.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className={`group rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition-all hover:border-indigo-300 ${
                          canEdit ? "cursor-grab active:cursor-grabbing" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="font-semibold text-sm text-slate-900 hover:text-indigo-600 truncate"
                          >
                            {lead.name}
                          </Link>
                          {canEdit && (
                            <GripVertical className="h-4 w-4 text-slate-300 group-hover:text-slate-400 shrink-0" />
                          )}
                        </div>

                        {(lead.company || lead.source) && (
                          <p className="mt-0.5 text-xs text-slate-500 truncate">
                            {lead.company || lead.source}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-[11px] font-medium capitalize text-slate-500">
                            {lead.priority} priority
                          </span>
                          {lead.assignedTo ? (
                            <span
                              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{
                                backgroundColor:
                                  lead.assignedTo.avatarColor || "#4f46e5",
                              }}
                              title={lead.assignedTo.name}
                            >
                              {lead.assignedTo.name?.charAt(0).toUpperCase()}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              Unassigned
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <LeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => fetchLeads()}
      />
    </div>
  );
}
