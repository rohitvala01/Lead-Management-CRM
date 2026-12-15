"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { Plus, GripVertical, ChevronDown, ChevronRight, ArrowRightLeft } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { KanbanSkeleton } from "@/components/Skeleton";

const LeadModal = dynamic(() => import("@/components/LeadModal"), {
  ssr: false,
});
const LeadDrawer = dynamic(() => import("@/components/LeadDrawer"), {
  ssr: false,
});
const StatusFollowUpModal = dynamic(
  () => import("@/components/StatusFollowUpModal"),
  { ssr: false }
);

export default function KanbanPage() {
  const { user, settings } = useCrm();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedId, setDraggedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeStage, setActiveStage] = useState("all");
  const [collapsedStages, setCollapsedStages] = useState({});
  const [statusModal, setStatusModal] = useState({
    open: false,
    lead: null,
    targetStatus: "",
  });
  const [drawerState, setDrawerState] = useState({
    open: false,
    leadId: null,
    mode: "view",
  });

  const toggleCollapse = (stageId) => {
    setCollapsedStages((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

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

  const moveLeadToStatus = (leadId, newStatus) => {
    const existing = leads.find((l) => l.id === leadId);
    if (!existing || existing.status === newStatus) return;

    setStatusModal({
      open: true,
      lead: existing,
      targetStatus: newStatus,
    });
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
        <KanbanSkeleton stages={4} />
      ) : (
        <div className="space-y-4">
          {/* Stage Quick Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveStage("all")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeStage === "all"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span>All Stages</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeStage === "all"
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {leads.length}
              </span>
            </button>
            {statuses.map((col) => {
              const count = leads.filter((l) => l.status === col.id).length;
              const isSelected = activeStage === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setActiveStage(col.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: isSelected ? "#ffffff" : col.color,
                    }}
                  />
                  <span>{col.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {statuses
            .filter((col) => activeStage === "all" || col.id === activeStage)
            .map((col) => {
              const colLeads = leads.filter((l) => l.status === col.id);
              const isCollapsed = Boolean(collapsedStages[col.id]);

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
                  className="rounded-2xl border border-slate-200 bg-slate-100/70 p-3.5 sm:p-4 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleCollapse(col.id)}
                    className="flex w-full items-center justify-between gap-2 cursor-pointer"
                  >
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
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      {isCollapsed ? (
                        <>
                          <span>Show</span>
                          <ChevronRight className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          <span>Hide</span>
                          <ChevronDown className="h-4 w-4" />
                        </>
                      )}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="mt-3">
                      {colLeads.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300/80 bg-white/40 py-4 text-center text-xs font-medium text-slate-500">
                          No leads in {col.label} — drag a lead here
                        </div>
                      ) : (
                        <div className="max-h-[380px] sm:max-h-[460px] overflow-y-auto pr-1 grid grid-cols-1 gap-2.5 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {colLeads.map((lead) => (
                            <div
                              key={lead.id}
                              draggable={canEdit}
                              onDragStart={() => setDraggedId(lead.id)}
                              onDragEnd={() => setDraggedId(null)}
                              onClick={() =>
                                setDrawerState({
                                  open: true,
                                  leadId: lead.id,
                                  mode: "view",
                                })
                              }
                              className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-sm cursor-pointer"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 truncate">
                                  {lead.name}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {canEdit && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setStatusModal({
                                          open: true,
                                          lead,
                                          targetStatus: lead.status,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                      title="Move Stage & Set Follow-up"
                                    >
                                      <ArrowRightLeft className="h-2.5 w-2.5" />
                                      Move
                                    </button>
                                  )}
                                  {canEdit && (
                                    <GripVertical className="hidden sm:block h-4 w-4 text-slate-300 group-hover:text-slate-400" />
                                  )}
                                </div>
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
                                        lead.assignedTo.avatarColor ||
                                        "#4f46e5",
                                    }}
                                    title={lead.assignedTo.name}
                                  >
                                    {lead.assignedTo.name
                                      ?.charAt(0)
                                      .toUpperCase()}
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

      <StatusFollowUpModal
        open={statusModal.open}
        lead={statusModal.lead}
        targetStatus={statusModal.targetStatus}
        onClose={() =>
          setStatusModal({ open: false, lead: null, targetStatus: "" })
        }
        onSaved={(updatedLead) => {
          if (updatedLead) {
            setLeads((prev) =>
              prev.map((l) => (l.id === updatedLead.id ? updatedLead : l))
            );
          } else {
            fetchLeads();
          }
        }}
      />
      <LeadDrawer
        open={drawerState.open}
        leadId={drawerState.leadId}
        initialMode={drawerState.mode}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onSaved={(updatedLead) => {
          if (updatedLead) {
            setLeads((prev) =>
              prev.map((l) => (l.id === updatedLead.id ? updatedLead : l))
            );
          } else {
            fetchLeads();
          }
        }}
      />
    </div>
  );
}
