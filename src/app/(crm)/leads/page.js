"use client";

import { useEffect, useState, useCallback, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Download,
  Upload,
  Trash2,
  CalendarClock,
  ArrowUpDown,
  Eye,
  Pencil,
  Check,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import LeadModal from "@/components/LeadModal";
import LeadDrawer from "@/components/LeadDrawer";

const PRIORITY_STYLES = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
  urgent: "bg-red-100 text-red-800 border-red-300",
};

function formatShortDate(dateVal) {
  if (!dateVal) return "-";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function formatFollowUp(dateVal) {
  if (!dateVal) return { label: "-", tone: "normal" };
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return { label: "-", tone: "normal" };
  const now = Date.now();
  const diff = d.getTime() - now;
  const label = d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  if (diff < 0) return { label, tone: "overdue" };
  if (diff <= 60 * 60 * 1000) return { label, tone: "soon" };
  return { label, tone: "normal" };
}

function LeadsContent() {
  const searchParams = useSearchParams();
  const { user, settings, users } = useCrm();

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerState, setDrawerState] = useState({
    open: false,
    leadId: null,
    mode: "view",
  });
  const [selectedIds, setSelectedIds] = useState([]);
  const [importing, setImporting] = useState(false);

  const [sortConfig, setSortConfig] = useState({
    key: "createdAt",
    direction: "desc",
  });

  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    assignedTo: "",
    source: "all",
    priority: "all",
    dueOnly: searchParams.get("dueOnly") === "true",
  });

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.status !== "all") params.set("status", filters.status);
      if (filters.assignedTo) params.set("assignedTo", filters.assignedTo);
      if (filters.source !== "all") params.set("source", filters.source);
      if (filters.priority !== "all") params.set("priority", filters.priority);
      if (filters.dueOnly) params.set("dueOnly", "true");

      const res = await fetch(`/api/leads?${params.toString()}`);
      const data = await res.json();
      setLeads(data.leads || []);
    } catch (err) {
      console.error("Failed to fetch leads:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const statusMap = useMemo(() => {
    const map = {};
    (settings?.statuses || []).forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [settings?.statuses]);

  const sortedLeads = useMemo(() => {
    const items = [...leads];
    const { key, direction } = sortConfig;
    const mult = direction === "asc" ? 1 : -1;

    items.sort((a, b) => {
      let valA = "";
      let valB = "";

      if (key === "assignedTo") {
        valA = a.assignedTo?.name || "";
        valB = b.assignedTo?.name || "";
      } else if (key === "nextFollowUp" || key === "createdAt") {
        valA = a[key] ? new Date(a[key]).getTime() : 0;
        valB = b[key] ? new Date(b[key]).getTime() : 0;
        return (valA - valB) * mult;
      } else {
        valA = String(a[key] || "").toLowerCase();
        valB = String(b[key] || "").toLowerCase();
      }

      return valA.localeCompare(valB) * mult;
    });

    return items;
  }, [leads, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const canEdit = user?.role !== "viewer";
  const canAssign = user?.role === "admin";

  const handleQuickUpdate = async (leadId, patch) => {
    const res = await fetch(`/api/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const { lead } = await res.json();
      setLeads((prev) => prev.map((l) => (l.id === leadId ? lead : l)));
      window.dispatchEvent(new Event("crm:refresh-reminders"));
    }
  };

  const handleDelete = async (leadId) => {
    if (!confirm("Delete this lead permanently?")) return;
    const res = await fetch(`/api/leads/${leadId}`, { method: "DELETE" });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      window.dispatchEvent(new Event("crm:refresh-reminders"));
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (
      !confirm(
        `Delete ${selectedIds.length} selected lead${
          selectedIds.length === 1 ? "" : "s"
        } permanently?`
      )
    ) {
      return;
    }
    const res = await fetch("/api/leads/bulk", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadIds: selectedIds }),
    });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => !selectedIds.includes(l.id)));
      setSelectedIds([]);
      window.dispatchEvent(new Event("crm:refresh-reminders"));
    }
  };

  const exportCsv = () => {
    const headers = [
      "ID",
      "Name",
      "Email",
      "Phone",
      "Company",
      "Status",
      "Source",
      "Priority",
      "Assigned To",
      "Follow-up",
      "Created",
    ];
    const rows = sortedLeads.map((l) => [
      l.leadCode || l.id.slice(-6).toUpperCase(),
      l.name,
      l.email,
      l.phone,
      l.company,
      statusMap[l.status]?.label || l.status,
      l.source,
      l.priority,
      l.assignedTo?.name || "Unassigned",
      formatShortDate(l.nextFollowUp),
      formatShortDate(l.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((r) =>
        r.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return;
      const headers = lines[0]
        .split(",")
        .map((h) => h.replace(/"/g, "").trim().toLowerCase());

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i]
          .split(",")
          .map((c) => c.replace(/^"|"$/g, "").trim());
        const row = {};
        headers.forEach((h, idx) => {
          row[h] = cols[idx] || "";
        });
        if (!row.name) continue;
        await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: row.name,
            email: row.email || "",
            phone: row.phone || "",
            company: row.company || "",
            source: row.source || "Website",
          }),
        });
      }
      fetchLeads();
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const SortHeader = ({ label, sortKey }) => (
    <th
      onClick={() => toggleSort(sortKey)}
      className="px-3.5 py-3 text-left text-xs font-semibold tracking-wide text-white whitespace-nowrap cursor-pointer select-none hover:bg-[#0d2f57] transition-colors"
    >
      <div className="inline-flex items-center gap-1.5">
        <span>{label}</span>
        <ArrowUpDown className="h-3 w-3 text-slate-300 opacity-75" />
      </div>
    </th>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Leads
          </h1>
          <p className="text-sm text-slate-500">
            {sortedLeads.length} lead{sortedLeads.length === 1 ? "" : "s"}{" "}
            matching your filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          {canEdit && (
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {importing ? "Importing..." : "Import CSV"}
              <input
                type="file"
                accept=".csv"
                onChange={handleImportCsv}
                className="hidden"
              />
            </label>
          )}

          {canEdit && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, email, phone, company..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Statuses</option>
          {(settings?.statuses || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        {canAssign && (
          <select
            value={filters.assignedTo}
            onChange={(e) =>
              setFilters({ ...filters, assignedTo: e.target.value })
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {users
              .filter((u) => u.role !== "admin")
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
          </select>
        )}

        <select
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All Priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <button
          onClick={() => setFilters({ ...filters, dueOnly: !filters.dueOnly })}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium cursor-pointer ${
            filters.dueOnly
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <CalendarClock className="h-4 w-4" />
          Due Follow-ups
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && canAssign && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50/70 border border-rose-200 px-4 py-3">
          <span className="text-sm font-semibold text-slate-800">
            {selectedIds.length} selected
          </span>
          <button
            onClick={handleBulkDelete}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
          </button>
        </div>
      )}

      {/* Desktop Data Table (matching reference layout) */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#062343] text-white">
              <tr>
                {canAssign && (
                  <th className="w-10 px-3.5 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(
                          sortedLeads.length > 0 &&
                            selectedIds.length === sortedLeads.length
                            ? []
                            : sortedLeads.map((l) => l.id)
                        )
                      }
                      className={`flex h-4 w-4 items-center justify-center rounded border transition-colors cursor-pointer ${
                        sortedLeads.length > 0 &&
                        selectedIds.length === sortedLeads.length
                          ? "border-indigo-500 bg-indigo-500 text-white"
                          : "border-slate-400/70 bg-white/10 hover:border-white"
                      }`}
                      aria-label="Select all leads"
                    >
                      {sortedLeads.length > 0 &&
                        selectedIds.length === sortedLeads.length && (
                          <Check className="h-3 w-3 stroke-[3]" />
                        )}
                    </button>
                  </th>
                )}
                <SortHeader label="ID" sortKey="leadCode" />
                <SortHeader label="Name" sortKey="name" />
                <SortHeader label="Email" sortKey="email" />
                <SortHeader label="Phone" sortKey="phone" />
                <SortHeader label="Company" sortKey="company" />
                <SortHeader label="Status" sortKey="status" />
                <SortHeader label="Source" sortKey="source" />
                <SortHeader label="Priority" sortKey="priority" />
                <SortHeader label="Assigned To" sortKey="assignedTo" />
                <SortHeader label="Follow-up" sortKey="nextFollowUp" />
                <SortHeader label="Created" sortKey="createdAt" />
                <th className="px-3.5 py-3 text-left text-xs font-semibold tracking-wide text-white whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={13} className="py-10 text-center text-slate-400">
                    Loading leads...
                  </td>
                </tr>
              ) : sortedLeads.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-500">
                    No leads found. Click &ldquo;Add Lead&rdquo; to create your
                    first lead.
                  </td>
                </tr>
              ) : (
                sortedLeads.map((lead) => {
                  const st = statusMap[lead.status];
                  const code =
                    lead.leadCode || `LEAD${lead.id.slice(-3).toUpperCase()}`;

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      {canAssign && (
                        <td className="px-3.5 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedIds((prev) =>
                                prev.includes(lead.id)
                                  ? prev.filter((id) => id !== lead.id)
                                  : [...prev, lead.id]
                              )
                            }
                            className={`flex h-4 w-4 items-center justify-center rounded border transition-colors cursor-pointer ${
                              selectedIds.includes(lead.id)
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-300 bg-white hover:border-indigo-400"
                            }`}
                            aria-label={`Select ${lead.name}`}
                          >
                            {selectedIds.includes(lead.id) && (
                              <Check className="h-3 w-3 stroke-[3]" />
                            )}
                          </button>
                        </td>
                      )}
                      <td className="px-3.5 py-3 font-medium text-slate-500 whitespace-nowrap">
                        {code}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        <Link
                          href={`/leads/${lead.id}`}
                          className="hover:text-indigo-600"
                        >
                          {lead.name}
                        </Link>
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                        {lead.email || "-"}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                        {lead.phone || "-"}
                      </td>
                      <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                        {lead.company || "-"}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {canEdit ? (
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              handleQuickUpdate(lead.id, {
                                status: e.target.value,
                              })
                            }
                            style={{
                              backgroundColor: `${st?.color || "#6366f1"}18`,
                              color: st?.color || "#4f46e5",
                            }}
                            className="rounded-md px-2.5 py-1 text-xs font-semibold border border-transparent focus:border-slate-300 focus:outline-none cursor-pointer"
                          >
                            {(settings?.statuses || []).map((s) => (
                              <option
                                key={s.id}
                                value={s.id}
                                className="bg-white text-slate-900"
                              >
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            style={{
                              backgroundColor: `${st?.color || "#6366f1"}18`,
                              color: st?.color || "#4f46e5",
                            }}
                            className="inline-block rounded-md px-2.5 py-1 text-xs font-semibold"
                          >
                            {st?.label || lead.status}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                        {lead.source || "Website"}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {canEdit ? (
                          <select
                            value={lead.priority}
                            onChange={(e) =>
                              handleQuickUpdate(lead.id, {
                                priority: e.target.value,
                              })
                            }
                            className={`rounded-md border px-2 py-1 text-xs font-semibold capitalize focus:outline-none cursor-pointer ${
                              PRIORITY_STYLES[lead.priority] ||
                              PRIORITY_STYLES.medium
                            }`}
                          >
                            <option value="low" className="bg-white text-slate-900">
                              Low
                            </option>
                            <option value="medium" className="bg-white text-slate-900">
                              Medium
                            </option>
                            <option value="high" className="bg-white text-slate-900">
                              High
                            </option>
                            <option value="urgent" className="bg-white text-slate-900">
                              Urgent
                            </option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-md border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              PRIORITY_STYLES[lead.priority] ||
                              PRIORITY_STYLES.medium
                            }`}
                          >
                            {lead.priority}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {canAssign ? (
                          <select
                            value={lead.assignedTo?.id || ""}
                            onChange={(e) =>
                              handleQuickUpdate(lead.id, {
                                assignedTo: e.target.value || null,
                              })
                            }
                            className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-200 focus:border-indigo-400 focus:bg-white focus:outline-none cursor-pointer"
                          >
                            <option value="">Unassigned</option>
                            {users
                              .filter((u) => u.role !== "admin")
                              .map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-600">
                            {lead.assignedTo?.name || "Unassigned"}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {(() => {
                          const fu = formatFollowUp(lead.nextFollowUp);
                          if (fu.label === "-") {
                            return <span className="text-slate-400">-</span>;
                          }
                          return (
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ${
                                fu.tone === "soon"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : fu.tone === "overdue"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "text-slate-600"
                              }`}
                            >
                              {fu.label}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-3.5 py-3 text-slate-500 whitespace-nowrap">
                        {formatShortDate(lead.createdAt)}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              setDrawerState({
                                open: true,
                                leadId: lead.id,
                                mode: "view",
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
                            title="View Lead"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {canEdit && (
                            <button
                              onClick={() =>
                                setDrawerState({
                                  open: true,
                                  leadId: lead.id,
                                  mode: "edit",
                                })
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors cursor-pointer"
                              title="Edit Lead"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}

                          {canAssign && (
                            <button
                              onClick={() => handleDelete(lead.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                              title="Delete Lead"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {sortedLeads.map((lead) => {
          const st = statusMap[lead.status];
          const code =
            lead.leadCode || `LEAD${lead.id.slice(-3).toUpperCase()}`;
          return (
            <Link
              key={lead.id}
              href={`/leads/${lead.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {code}
                  </span>
                  <h3 className="font-bold text-slate-900">{lead.name}</h3>
                  <p className="text-xs text-slate-500">
                    {[lead.company, lead.email, lead.phone]
                      .filter(Boolean)
                      .join(" · ") || lead.source}
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                    PRIORITY_STYLES[lead.priority] || PRIORITY_STYLES.medium
                  }`}
                >
                  {lead.priority}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: `${st?.color || "#6366f1"}18`,
                    color: st?.color || "#4f46e5",
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold"
                >
                  {st?.label || lead.status}
                </span>
                <span className="text-xs text-slate-500">
                  {lead.assignedTo?.name || "Unassigned"} ·{" "}
                  {formatShortDate(lead.createdAt)}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <LeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => fetchLeads()}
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

export default function LeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 text-center text-slate-500">Loading leads...</div>
      }
    >
      <LeadsContent />
    </Suspense>
  );
}
