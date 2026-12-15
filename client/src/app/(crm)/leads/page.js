"use client";

import { useEffect, useState, useCallback, useMemo, Suspense } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  History,
  Phone,
  Mail,
  Building2,
  User,
  Loader2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import { TableRowsSkeleton } from "@/components/Skeleton";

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

function SortHeader({ label, sortKey, activeSortKey, onSort }) {
  const isActive = activeSortKey === sortKey;
  return (
    <th
      onClick={() => onSort(sortKey)}
      className={`px-3.5 py-3 text-left text-xs font-semibold tracking-wide text-white whitespace-nowrap cursor-pointer select-none transition-colors focus:outline-none ${
        isActive
          ? "bg-[#0d2f57] hover:bg-[#123d70]"
          : "bg-[#062343] hover:bg-[#0d2f57] active:bg-[#123d70]"
      }`}
    >
      <div className="inline-flex items-center gap-1.5">
        <span>{label}</span>
        <ArrowUpDown
          className={`h-3 w-3 ${
            isActive ? "text-indigo-300 opacity-100" : "text-slate-300 opacity-75"
          }`}
        />
      </div>
    </th>
  );
}

function LeadsContent() {
  const searchParams = useSearchParams();
  const { user, settings, users } = useCrm();
  const confirmAction = useConfirm();
  const { toastSuccess, toastError, withLoader } = useToast();

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerState, setDrawerState] = useState({
    open: false,
    leadId: null,
    mode: "view",
  });
  const [statusModal, setStatusModal] = useState({
    open: false,
    lead: null,
    targetStatus: "",
  });
  const [selectedIds, setSelectedIds] = useState([]);
  const [importing, setImporting] = useState(false);
  const [rowLoading, setRowLoading] = useState({});
  const [bulkLoading, setBulkLoading] = useState(null);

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
    campaign: "all",
    dateRange: "all",
    dateFrom: "",
    dateTo: "",
    dueOnly: searchParams.get("dueOnly") === "true",
  });

  const getDateBounds = (range, customFrom, customTo) => {
    if (range === "custom") {
      return { from: customFrom, to: customTo };
    }
    if (!range || range === "all") return { from: "", to: "" };
    const now = new Date();
    const toStr = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    };
    const today = toStr(now);
    if (range === "today") return { from: today, to: today };
    if (range === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = toStr(y);
      return { from: yStr, to: yStr };
    }
    if (range === "7d") {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      return { from: toStr(d), to: today };
    }
    if (range === "30d") {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      return { from: toStr(d), to: today };
    }
    if (range === "month") {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: toStr(start), to: today };
    }
    return { from: "", to: "" };
  };

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.status !== "all") params.set("status", filters.status);
      if (filters.assignedTo) params.set("assignedTo", filters.assignedTo);
      if (filters.source !== "all") params.set("source", filters.source);
      if (filters.priority !== "all") params.set("priority", filters.priority);
      if (filters.campaign !== "all") params.set("campaign", filters.campaign);
      const { from, to } = getDateBounds(
        filters.dateRange,
        filters.dateFrom,
        filters.dateTo
      );
      if (from) params.set("dateFrom", from);
      if (to) params.set("dateTo", to);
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

  const campaignOptions = useMemo(() => {
    const names = new Set();
    leads.forEach((l) => {
      const c =
        l.customFields?.metaCampaignName ||
        l.customFields?.metaFormName ||
        l.company;
      if (c && String(c).trim()) names.add(String(c).trim());
    });
    if (filters.campaign !== "all") names.add(filters.campaign);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [leads, filters.campaign]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.status !== "all" ||
    Boolean(filters.assignedTo) ||
    filters.source !== "all" ||
    filters.priority !== "all" ||
    filters.campaign !== "all" ||
    filters.dateRange !== "all" ||
    filters.dueOnly;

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
      } else if (key === "campaign") {
        valA = (
          a.customFields?.metaCampaignName ||
          a.customFields?.metaFormName ||
          a.company ||
          ""
        ).toLowerCase();
        valB = (
          b.customFields?.metaCampaignName ||
          b.customFields?.metaFormName ||
          b.company ||
          ""
        ).toLowerCase();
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
    const actionKey =
      "assignedTo" in patch
        ? "assign"
        : "priority" in patch
        ? "priority"
        : "update";
    const loadingLabel =
      actionKey === "assign"
        ? "Assigning lead..."
        : actionKey === "priority"
        ? "Updating priority..."
        : "Updating lead...";

    setRowLoading((prev) => ({ ...prev, [leadId]: actionKey }));
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${leadId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to update lead");
        }
        setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
        window.dispatchEvent(new Event("crm:refresh-reminders"));

        if (actionKey === "assign") {
          const assigneeName = data.lead?.assignedTo?.name;
          toastSuccess(
            assigneeName
              ? `Lead assigned to ${assigneeName}`
              : "Lead marked as Unassigned",
            "Lead Assignment"
          );
        } else if (actionKey === "priority") {
          toastSuccess(
            `Priority updated to ${patch.priority}`,
            "Lead Updated"
          );
        } else {
          toastSuccess("Lead updated successfully");
        }
      }, loadingLabel);
    } catch {
      // Error toast already handled by withLoader
    } finally {
      setRowLoading((prev) => {
        const next = { ...prev };
        delete next[leadId];
        return next;
      });
    }
  };

  const handleDelete = async (leadId) => {
    const ok = await confirmAction({
      title: "Delete Lead",
      message: "Are you sure you want to permanently delete this lead and all its activity logs?",
      confirmLabel: "Delete Lead",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;

    setRowLoading((prev) => ({ ...prev, [leadId]: "delete" }));
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${leadId}`, { method: "DELETE" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete lead");
        }
        setLeads((prev) => prev.filter((l) => l.id !== leadId));
        setSelectedIds((prev) => prev.filter((id) => id !== leadId));
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess("Lead deleted successfully", "Lead Deleted");
      }, "Deleting lead...");
    } catch {
      // Error toast already handled by withLoader
    } finally {
      setRowLoading((prev) => {
        const next = { ...prev };
        delete next[leadId];
        return next;
      });
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    const count = selectedIds.length;
    const ok = await confirmAction({
      title: "Delete Selected Leads",
      message: `Are you sure you want to permanently delete ${count} selected lead${
        count === 1 ? "" : "s"
      }?`,
      confirmLabel: "Delete All",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;

    setBulkLoading("delete");
    try {
      await withLoader(async () => {
        const res = await fetch("/api/leads/bulk", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadIds: selectedIds }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete selected leads");
        }
        setLeads((prev) => prev.filter((l) => !selectedIds.includes(l.id)));
        setSelectedIds([]);
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess(
          `${count} lead${count === 1 ? "" : "s"} deleted successfully`,
          "Bulk Delete"
        );
      }, `Deleting ${count} lead${count === 1 ? "" : "s"}...`);
    } catch {
      // Error toast already handled by withLoader
    } finally {
      setBulkLoading(null);
    }
  };

  const handleBulkAssign = async (assigneeId) => {
    if (!selectedIds.length) return;
    const targetId = assigneeId === "unassigned" ? null : assigneeId;
    const count = selectedIds.length;
    setBulkLoading("assign");
    try {
      await withLoader(async () => {
        const res = await fetch("/api/leads/bulk", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadIds: selectedIds,
            assignedTo: targetId,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to assign selected leads");
        }
        const assignedUser = targetId
          ? users.find((u) => u.id === targetId) || null
          : null;
        setLeads((prev) =>
          prev.map((l) =>
            selectedIds.includes(l.id)
              ? {
                  ...l,
                  assignedTo: assignedUser
                    ? {
                        id: assignedUser.id,
                        name: assignedUser.name,
                        role: assignedUser.role,
                      }
                    : null,
                }
              : l
          )
        );
        setSelectedIds([]);
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess(
          assignedUser
            ? `${count} lead${count === 1 ? "" : "s"} assigned to ${assignedUser.name}`
            : `${count} lead${count === 1 ? "" : "s"} marked as Unassigned`,
          "Bulk Assignment"
        );
      }, `Assigning ${count} lead${count === 1 ? "" : "s"}...`);
    } catch {
      // Error toast already handled by withLoader
    } finally {
      setBulkLoading(null);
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
    toastSuccess(`Exported ${sortedLeads.length} leads to CSV`, "Export Complete");
  };

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      await withLoader(async () => {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) {
          throw new Error("CSV file has no data rows to import");
        }
        const headers = lines[0]
          .split(",")
          .map((h) => h.replace(/"/g, "").trim().toLowerCase());

        let importedCount = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i]
            .split(",")
            .map((c) => c.replace(/^"|"$/g, "").trim());
          const row = {};
          headers.forEach((h, idx) => {
            row[h] = cols[idx] || "";
          });
          if (!row.name) continue;
          const res = await fetch("/api/leads", {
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
          if (res.ok) importedCount++;
        }
        await fetchLeads();
        toastSuccess(
          `Imported ${importedCount} lead${importedCount === 1 ? "" : "s"} from CSV`,
          "Import Complete"
        );
      }, "Importing CSV leads...");
    } catch {
      // Error toast already handled
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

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

        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            onClick={exportCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Export</span>
            <span className="hidden sm:inline">CSV</span>
          </button>

          {canEdit && (
            <label className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
              <Upload className="h-3.5 w-3.5 shrink-0" />
              {importing ? (
                "Importing..."
              ) : (
                <>
                  <span>Import</span>
                  <span className="hidden sm:inline">CSV</span>
                </>
              )}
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
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-2.5 py-2 sm:px-4 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>Add Lead</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-12">
          <div className="relative col-span-2 lg:col-span-4">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search ID, name, email, phone, campaign..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <LuxurySelect
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val })}
              options={[
                { value: "all", label: "All Statuses" },
                ...(settings?.statuses || []).map((s) => ({
                  value: s.id,
                  label: s.label,
                  color: s.color,
                })),
              ]}
            />
          </div>

          {canAssign && (
            <div className="lg:col-span-2">
              <LuxurySelect
                value={filters.assignedTo}
                onChange={(val) => setFilters({ ...filters, assignedTo: val })}
                options={[
                  { value: "", label: "All Assignees" },
                  { value: "unassigned", label: "Unassigned" },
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

          <div className={canAssign ? "lg:col-span-2" : "lg:col-span-3"}>
            <LuxurySelect
              value={filters.priority}
              onChange={(val) => setFilters({ ...filters, priority: val })}
              options={[
                { value: "all", label: "All Priorities" },
                { value: "low", label: "Low", color: "#10b981" },
                { value: "medium", label: "Medium", color: "#f59e0b" },
                { value: "high", label: "High", color: "#f43f5e" },
                { value: "urgent", label: "Urgent", color: "#dc2626" },
              ]}
            />
          </div>

          <button
            onClick={() => setFilters({ ...filters, dueOnly: !filters.dueOnly })}
            className={`${
              canAssign ? "lg:col-span-2" : "lg:col-span-3"
            } inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
              filters.dueOnly
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>Due Follow-ups</span>
          </button>
        </div>

        {/* Second Filter Row: Source, Campaign, Date Range, Custom Dates, Clear */}
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <LuxurySelect
              value={filters.source}
              onChange={(val) => setFilters({ ...filters, source: val })}
              options={[
                { value: "all", label: "All Sources" },
                ...(settings?.sources || []).map((src) => ({
                  value: src,
                  label: src,
                })),
              ]}
            />
          </div>

          <div className="lg:col-span-3">
            <LuxurySelect
              value={filters.campaign}
              onChange={(val) => setFilters({ ...filters, campaign: val })}
              options={[
                { value: "all", label: "All Campaigns" },
                ...campaignOptions.map((c) => ({
                  value: c,
                  label: c,
                })),
              ]}
            />
          </div>

          <div className="col-span-2 lg:col-span-3">
            <LuxurySelect
              value={filters.dateRange}
              onChange={(val) =>
                setFilters({
                  ...filters,
                  dateRange: val,
                  ...(val !== "custom" ? { dateFrom: "", dateTo: "" } : {}),
                })
              }
              options={[
                { value: "all", label: "All Dates" },
                { value: "today", label: "Today" },
                { value: "yesterday", label: "Yesterday" },
                { value: "7d", label: "Last 7 Days" },
                { value: "30d", label: "Last 30 Days" },
                { value: "month", label: "This Month" },
                { value: "custom", label: "Custom Date Range" },
              ]}
            />
          </div>

          <div className="col-span-2 lg:col-span-3 flex items-center gap-2">
            {filters.dateRange === "custom" ? (
              <>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) =>
                    setFilters({ ...filters, dateFrom: e.target.value })
                  }
                  aria-label="From date"
                  className="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                />
                <span className="text-xs font-medium text-slate-400">to</span>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) =>
                    setFilters({ ...filters, dateTo: e.target.value })
                  }
                  aria-label="To date"
                  className="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                />
              </>
            ) : null}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    search: "",
                    status: "all",
                    assignedTo: "",
                    source: "all",
                    priority: "all",
                    campaign: "all",
                    dateRange: "all",
                    dateFrom: "",
                    dateTo: "",
                    dueOnly: false,
                  })
                }
                className="ml-auto shrink-0 inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && canAssign && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50/70 border border-indigo-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-800">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="min-w-[200px] flex items-center gap-2">
              {bulkLoading === "assign" && (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0" />
              )}
              <LuxurySelect
                value=""
                disabled={Boolean(bulkLoading)}
                onChange={(val) => {
                  if (val) handleBulkAssign(val);
                }}
                options={[
                  { value: "", label: bulkLoading === "assign" ? "Assigning..." : "Assign selected to..." },
                  { value: "unassigned", label: "Unassigned" },
                  ...users
                    .filter((u) => u.role !== "admin")
                    .map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.role})`,
                    })),
                ]}
              />
            </div>
            <button
              onClick={handleBulkDelete}
              disabled={Boolean(bulkLoading)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {bulkLoading === "delete" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              {bulkLoading === "delete" ? "Deleting..." : "Delete Selected"}
            </button>
          </div>
        </div>
      )}

      {/* Desktop Data Table (matching reference layout) */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#062343] text-white">
              <tr className="bg-[#062343]">
                {canAssign && (
                  <th className="w-10 bg-[#062343] px-3.5 py-3">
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
                <SortHeader label="ID" sortKey="leadCode" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Name" sortKey="name" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Email" sortKey="email" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Phone" sortKey="phone" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Campaign Name" sortKey="campaign" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Status" sortKey="status" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Source" sortKey="source" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Priority" sortKey="priority" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Assigned To" sortKey="assignedTo" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <SortHeader label="Follow-up" sortKey="nextFollowUp" activeSortKey={sortConfig.key} onSort={toggleSort} />
                <th className="bg-[#062343] px-3.5 py-3 text-left text-xs font-semibold tracking-wide text-white whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableRowsSkeleton rows={7} cols={canAssign ? 12 : 11} />
              ) : sortedLeads.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500">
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
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerState({
                              open: true,
                              leadId: lead.id,
                              mode: "view",
                            })
                          }
                          className="text-left hover:text-indigo-600 cursor-pointer"
                        >
                          {lead.name}
                        </button>
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                        {lead.email || "-"}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                        {lead.phone || "-"}
                      </td>
                      <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                        {lead.customFields?.metaCampaignName ||
                          lead.customFields?.metaFormName ||
                          lead.company ||
                          "-"}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {canEdit ? (
                          <LuxurySelect
                            size="sm"
                            variant="pill"
                            value={lead.status}
                            onChange={(val) => {
                              if (val !== lead.status) {
                                setStatusModal({
                                  open: true,
                                  lead,
                                  targetStatus: val,
                                });
                              }
                            }}
                            pillStyle={{
                              backgroundColor: `${st?.color || "#6366f1"}18`,
                              color: st?.color || "#4f46e5",
                            }}
                            options={(settings?.statuses || []).map((s) => ({
                              value: s.id,
                              label: s.label,
                              color: s.color,
                            }))}
                          />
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
                          <LuxurySelect
                            size="sm"
                            variant="pill"
                            value={lead.priority}
                            onChange={(val) =>
                              handleQuickUpdate(lead.id, { priority: val })
                            }
                            pillClassName={
                              PRIORITY_STYLES[lead.priority] ||
                              PRIORITY_STYLES.medium
                            }
                            options={[
                              { value: "low", label: "Low", color: "#10b981" },
                              { value: "medium", label: "Medium", color: "#f59e0b" },
                              { value: "high", label: "High", color: "#f43f5e" },
                              { value: "urgent", label: "Urgent", color: "#dc2626" },
                            ]}
                          />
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
                          <div className="inline-flex items-center gap-1.5">
                            <LuxurySelect
                              size="sm"
                              disabled={Boolean(rowLoading[lead.id])}
                              value={lead.assignedTo?.id || ""}
                              onChange={(val) =>
                                handleQuickUpdate(lead.id, {
                                  assignedTo: val || null,
                                })
                              }
                              options={[
                                { value: "", label: "Unassigned" },
                                ...users
                                  .filter((u) => u.role !== "admin")
                                  .map((u) => ({
                                    value: u.id,
                                    label: u.name,
                                  })),
                              ]}
                            />
                            {rowLoading[lead.id] === "assign" && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 shrink-0" />
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-600">
                            {lead.assignedTo?.name || "Unassigned"}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerState({
                              open: true,
                              leadId: lead.id,
                              mode: "history",
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                          title={
                            lead.nextFollowUp
                              ? `Next follow-up: ${formatFollowUp(lead.nextFollowUp).label}`
                              : "View follow-up & remark history"
                          }
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>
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
                              disabled={Boolean(rowLoading[lead.id])}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
                              title="Delete Lead"
                            >
                              {rowLoading[lead.id] === "delete" ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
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
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="space-y-1.5">
                  <div className="h-3 w-16 rounded bg-slate-200" />
                  <div className="h-5 w-36 rounded bg-slate-200" />
                </div>
                <div className="h-6 w-16 rounded-md bg-slate-200" />
              </div>
              <div className="h-3 w-48 rounded bg-slate-200" />
              <div className="h-3 w-40 rounded bg-slate-200" />
              <div className="flex justify-between pt-2">
                <div className="h-7 w-24 rounded-full bg-slate-200" />
                <div className="h-7 w-28 rounded-lg bg-slate-200" />
              </div>
            </div>
          ))
        ) : sortedLeads.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
            No leads found. Click &ldquo;Add Lead&rdquo; to create your first
            lead.
          </div>
        ) : (
          sortedLeads.map((lead) => {
            const st = statusMap[lead.status];
            const code =
              lead.leadCode || `LEAD${lead.id.slice(-3).toUpperCase()}`;
            return (
              <div
                key={lead.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
              >
                {/* Card Top: Code, Name, Company + Priority/Source */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-slate-500">
                        {code}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {lead.source || "Website"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerState({
                          open: true,
                          leadId: lead.id,
                          mode: "view",
                        })
                      }
                      className="mt-1 block truncate text-left text-base font-bold text-slate-900 hover:text-indigo-600 cursor-pointer"
                    >
                      {lead.name}
                    </button>
                    {lead.company && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 truncate">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{lead.company}</span>
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      PRIORITY_STYLES[lead.priority] || PRIORITY_STYLES.medium
                    }`}
                  >
                    {lead.priority}
                  </span>
                </div>

                {/* Direct Contact & Assignment Details */}
                <div className="space-y-1.5 rounded-xl bg-slate-50/80 p-2.5 text-xs text-slate-600">
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-2 font-medium text-slate-700 hover:text-indigo-600"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{lead.phone}</span>
                    </a>
                  )}
                  {lead.email && (
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-2 truncate hover:text-indigo-600"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{lead.email}</span>
                    </a>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3 w-3 text-slate-400" />
                      {lead.assignedTo?.name || "Unassigned"}
                    </span>
                    {lead.nextFollowUp && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <CalendarClock className="h-3 w-3" />
                        {formatFollowUp(lead.nextFollowUp).label}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div>
                    {canEdit ? (
                      <LuxurySelect
                        size="sm"
                        variant="pill"
                        value={lead.status}
                        onChange={(val) => {
                          if (val !== lead.status) {
                            setStatusModal({
                              open: true,
                              lead,
                              targetStatus: val,
                            });
                          }
                        }}
                        pillStyle={{
                          backgroundColor: `${st?.color || "#6366f1"}18`,
                          color: st?.color || "#4f46e5",
                        }}
                        options={(settings?.statuses || []).map((s) => ({
                          value: s.id,
                          label: s.label,
                          color: s.color,
                        }))}
                      />
                    ) : (
                      <span
                        style={{
                          backgroundColor: `${st?.color || "#6366f1"}18`,
                          color: st?.color || "#4f46e5",
                        }}
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                      >
                        {st?.label || lead.status}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerState({
                          open: true,
                          leadId: lead.id,
                          mode: "history",
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" />
                      History
                    </button>
                    {canAssign && (
                      <button
                        type="button"
                        onClick={() => handleDelete(lead.id)}
                        disabled={Boolean(rowLoading[lead.id])}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
                        title="Delete Lead"
                      >
                        {rowLoading[lead.id] === "delete" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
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
