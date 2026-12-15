"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  CalendarDays,
  ListTodo,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Phone,
  Mail,
  Search,
  CalendarPlus,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useToast } from "@/context/ToastContext";
import { CalendarSkeleton } from "@/components/Skeleton";
import LuxurySelect from "@/components/LuxurySelect";

const LeadDrawer = dynamic(() => import("@/components/LeadDrawer"), {
  ssr: false,
});

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const PRIORITY_STYLES = {
  urgent: "bg-rose-50 text-rose-700 border-rose-200",
  high: "bg-amber-50 text-amber-700 border-amber-200",
  medium: "bg-indigo-50 text-indigo-700 border-indigo-200",
  low: "bg-slate-100 text-slate-600 border-slate-200",
};

function toDateKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    cells.push({
      date: d,
      key: toDateKey(d),
      inCurrentMonth: d.getMonth() === month,
    });
  }
  return cells;
}

function formatTime(dt) {
  return new Date(dt).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateTime(dt) {
  return new Date(dt).toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CalendarPage() {
  const { user, settings, users } = useCrm();
  const { toastSuccess, withLoader } = useToast();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("calendar"); // "calendar" | "agenda"

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState(() => toDateKey(new Date()));

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [hideClosed, setHideClosed] = useState(true);

  const [drawerLeadId, setDrawerLeadId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const canEdit = user?.role !== "viewer";

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch("/api/leads");
      if (!res.ok) return;
      const data = await res.json();
      setLeads(data.leads || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
    const onRefresh = () => fetchLeads();
    window.addEventListener("crm:refresh-reminders", onRefresh);
    return () => window.removeEventListener("crm:refresh-reminders", onRefresh);
  }, [fetchLeads]);

  const closedStatusIds = useMemo(() => {
    const statuses = settings?.statuses || [];
    return new Set(
      statuses
        .filter((s) => s.category === "won" || s.category === "lost")
        .map((s) => s.id)
    );
  }, [settings]);

  const statusMap = useMemo(() => {
    const map = {};
    for (const s of settings?.statuses || []) {
      map[s.id] = s;
    }
    return map;
  }, [settings]);

  const scheduledLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => Boolean(l.nextFollowUp))
      .filter((l) => (hideClosed ? !closedStatusIds.has(l.status) : true))
      .filter((l) =>
        priorityFilter === "all" ? true : l.priority === priorityFilter
      )
      .filter((l) => {
        if (assigneeFilter === "all") return true;
        if (assigneeFilter === "unassigned") return !l.assignedTo;
        return l.assignedTo?.id === assigneeFilter;
      })
      .filter((l) => {
        if (!q) return true;
        return (
          l.name?.toLowerCase().includes(q) ||
          l.company?.toLowerCase().includes(q) ||
          l.email?.toLowerCase().includes(q) ||
          l.phone?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(a.nextFollowUp) - new Date(b.nextFollowUp));
  }, [
    leads,
    hideClosed,
    closedStatusIds,
    priorityFilter,
    assigneeFilter,
    search,
  ]);

  const now = new Date();
  const todayKey = toDateKey(now);

  const stats = useMemo(() => {
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);

    const endOfWeek = new Date(endOfToday);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    let overdue = 0;
    let today = 0;
    let upcoming = 0;

    for (const l of scheduledLeads) {
      const d = new Date(l.nextFollowUp);
      if (d < startOfToday) overdue++;
      else if (d <= endOfToday) today++;
      else if (d <= endOfWeek) upcoming++;
    }

    return {
      overdue,
      today,
      upcoming,
      total: scheduledLeads.length,
    };
  }, [scheduledLeads, now]);

  const leadsByDay = useMemo(() => {
    const map = {};
    for (const l of scheduledLeads) {
      const key = toDateKey(l.nextFollowUp);
      if (!map[key]) map[key] = [];
      map[key].push(l);
    }
    return map;
  }, [scheduledLeads]);

  const agendaGroups = useMemo(() => {
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const endOfToday = new Date(startOfToday);
    endOfToday.setHours(23, 59, 59, 999);
    const endOfWeek = new Date(endOfToday);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    const overdue = [];
    const today = [];
    const upcoming = [];
    const later = [];

    for (const l of scheduledLeads) {
      const d = new Date(l.nextFollowUp);
      if (d < startOfToday) overdue.push(l);
      else if (d <= endOfToday) today.push(l);
      else if (d <= endOfWeek) upcoming.push(l);
      else later.push(l);
    }

    return [
      { key: "overdue", title: "Overdue", tone: "rose", items: overdue },
      { key: "today", title: "Due Today", tone: "amber", items: today },
      { key: "upcoming", title: "Next 7 Days", tone: "indigo", items: upcoming },
      { key: "later", title: "Later", tone: "slate", items: later },
    ];
  }, [scheduledLeads, now]);

  const monthCells = useMemo(
    () => buildMonthGrid(currentMonth.getFullYear(), currentMonth.getMonth()),
    [currentMonth]
  );

  const monthLabel = currentMonth.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const shiftMonth = (delta) => {
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const jumpToToday = () => {
    const d = new Date();
    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelectedDayKey(toDateKey(d));
  };

  const handleMarkDone = async (lead) => {
    if (!canEdit || busyId) return;
    setBusyId(lead.id);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/leads/${lead.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextFollowUp: null,
            lastContactedAt: new Date().toISOString(),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to mark follow-up done");
        }
        await fetch(`/api/leads/${lead.id}/activities`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "note",
            content: `Completed scheduled follow-up (${formatDateTime(
              lead.nextFollowUp
            )})`,
          }),
        });
        setLeads((prev) =>
          prev.map((l) =>
            l.id === lead.id ? { ...l, nextFollowUp: null } : l
          )
        );
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess(
          `Follow-up completed for ${lead.name}`,
          "Follow-up Done"
        );
      }, "Completing follow-up...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setBusyId(null);
    }
  };

  const handleReschedule = async (lead, daysToAdd) => {
    if (!canEdit || busyId) return;
    setBusyId(lead.id);
    try {
      await withLoader(async () => {
        const base = new Date(lead.nextFollowUp);
        const target = base < new Date() ? new Date() : base;
        target.setDate(target.getDate() + daysToAdd);
        if (base < new Date()) {
          target.setHours(10, 0, 0, 0);
        }
        const nextIso = target.toISOString();

        const res = await fetch(`/api/leads/${lead.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nextFollowUp: nextIso }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to reschedule follow-up");
        }
        setLeads((prev) =>
          prev.map((l) =>
            l.id === lead.id ? { ...l, nextFollowUp: nextIso } : l
          )
        );
        window.dispatchEvent(new Event("crm:refresh-reminders"));
        toastSuccess(
          `Follow-up rescheduled +${daysToAdd} day${daysToAdd === 1 ? "" : "s"} for ${lead.name}`,
          "Rescheduled"
        );
      }, "Rescheduling follow-up...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setBusyId(null);
    }
  };

  const selectedDayLeads = leadsByDay[selectedDayKey] || [];
  const selectedDayFormatted = new Date(`${selectedDayKey}T00:00:00`).toLocaleDateString(
    "en-US",
    { weekday: "short", month: "short", day: "numeric", year: "numeric" }
  );

  const renderTaskCard = (lead) => {
    const isOverdue = new Date(lead.nextFollowUp) < new Date();
    const statusInfo = statusMap[lead.status];
    const isBusy = busyId === lead.id;

    return (
      <div
        key={lead.id}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-xs transition-all hover:border-indigo-200 hover:shadow-sm space-y-3"
      >
        {/* Top Row: Name & Badges */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setDrawerLeadId(lead.id)}
            className="min-w-0 flex-1 text-left cursor-pointer"
          >
            <p className="truncate text-sm font-bold text-slate-900 hover:text-indigo-600">
              {lead.name}
            </p>
            {lead.company && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{lead.company}</span>
              </p>
            )}
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {statusInfo && (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: `${statusInfo.color}18`,
                  color: statusInfo.color,
                }}
              >
                {statusInfo.label}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                PRIORITY_STYLES[lead.priority] || PRIORITY_STYLES.medium
              }`}
            >
              {lead.priority}
            </span>
          </div>
        </div>

        {/* Contact & Follow-up Details */}
        <button
          type="button"
          onClick={() => setDrawerLeadId(lead.id)}
          className="w-full rounded-xl bg-slate-50/80 p-2.5 text-left space-y-1.5 text-xs text-slate-600 cursor-pointer"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                isOverdue ? "text-rose-600" : "text-indigo-600"
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              {formatDateTime(lead.nextFollowUp)}
            </span>
            {lead.assignedTo && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{
                    backgroundColor: lead.assignedTo.avatarColor || "#4f46e5",
                  }}
                >
                  {lead.assignedTo.name?.[0]?.toUpperCase() || "U"}
                </span>
                <span>{lead.assignedTo.name}</span>
              </span>
            )}
          </div>

          {lead.phone && (
            <div className="flex items-center gap-1.5 text-slate-700">
              <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{lead.phone}</span>
            </div>
          )}

          {lead.email && (
            <div className="flex items-center gap-1.5 min-w-0">
              <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{lead.email}</span>
            </div>
          )}
        </button>

        {/* Bottom Action Row */}
        {canEdit && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex items-center gap-1.5">
              {[
                { label: "+1d", days: 1 },
                { label: "+3d", days: 3 },
                { label: "+1w", days: 7 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleReschedule(lead, opt.days)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                  title={`Reschedule by ${opt.label}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleMarkDone(lead)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
              title="Mark follow-up completed"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Done
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tasks &amp; Calendar
          </h1>
          <p className="text-sm text-slate-500">
            Track overdue, today&apos;s, and upcoming lead follow-ups in one place.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode("calendar")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "calendar"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Calendar
          </button>
          <button
            type="button"
            onClick={() => setViewMode("agenda")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === "agenda"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ListTodo className="h-3.5 w-3.5" />
            Agenda
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>OVERDUE</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-900">{stats.overdue}</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>DUE TODAY</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-900">{stats.today}</p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
            <span>NEXT 7 DAYS</span>
            <CalendarPlus className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-indigo-900">
            {stats.upcoming}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>TOTAL SCHEDULED</span>
            <CalendarDays className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 lg:flex lg:flex-wrap lg:items-center lg:gap-3">
        <div className="relative col-span-2 lg:min-w-[220px] lg:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead, company, phone..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="w-full lg:w-40">
          <LuxurySelect
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: "all", label: "All Priorities" },
              { value: "urgent", label: "Urgent" },
              { value: "high", label: "High" },
              { value: "medium", label: "Medium" },
              { value: "low", label: "Low" },
            ]}
          />
        </div>

        {user?.role === "admin" && (
          <div className="w-full lg:w-44">
            <LuxurySelect
              value={assigneeFilter}
              onChange={setAssigneeFilter}
              options={[
                { value: "all", label: "All Team" },
                { value: "unassigned", label: "Unassigned" },
                ...users.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
          </div>
        )}

        <label
          className={`${
            user?.role === "admin" ? "col-span-2" : "col-span-1"
          } lg:col-span-1 inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer`}
        >
          <input
            type="checkbox"
            checked={hideClosed}
            onChange={(e) => setHideClosed(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Hide Won / Lost
        </label>
      </div>

      {loading ? (
        <CalendarSkeleton />
      ) : viewMode === "calendar" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Monthly Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {monthLabel}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1.5">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const dayItems = leadsByDay[cell.key] || [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDayKey;
                const isPastDay = cell.key < todayKey;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={`flex min-h-[54px] sm:min-h-[86px] flex-col rounded-xl border p-1 sm:p-1.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500"
                        : "border-slate-100 hover:border-slate-300"
                    } ${!cell.inCurrentMonth ? "bg-slate-50/60 opacity-55" : "bg-white"}`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isToday
                            ? "bg-indigo-600 text-white"
                            : "text-slate-700"
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {dayItems.length > 0 && (
                        <span className="hidden sm:inline text-[10px] font-semibold text-slate-400">
                          {dayItems.length}
                        </span>
                      )}
                    </div>

                    {/* Mobile Dot Indicators */}
                    {dayItems.length > 0 && (
                      <div className="mt-1.5 flex items-center justify-center gap-1 sm:hidden">
                        {dayItems.slice(0, 3).map((item) => (
                          <span
                            key={item.id}
                            className={`h-1.5 w-1.5 rounded-full ${
                              isPastDay
                                ? "bg-rose-500"
                                : isToday
                                ? "bg-amber-500"
                                : "bg-indigo-500"
                            }`}
                          />
                        ))}
                        {dayItems.length > 3 && (
                          <span className="text-[9px] font-bold text-slate-400">
                            +
                          </span>
                        )}
                      </div>
                    )}

                    {/* Desktop Event Chips */}
                    <div className="mt-1 hidden sm:block w-full space-y-1">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            isPastDay
                              ? "bg-rose-100 text-rose-800"
                              : isToday
                              ? "bg-amber-100 text-amber-800"
                              : "bg-indigo-100 text-indigo-800"
                          }`}
                        >
                          {formatTime(item.nextFollowUp)} {item.name}
                        </div>
                      ))}
                      {dayItems.length > 2 && (
                        <div className="px-1 text-[10px] font-semibold text-slate-500">
                          +{dayItems.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {selectedDayFormatted}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedDayLeads.length}{" "}
                  {selectedDayLeads.length === 1 ? "follow-up" : "follow-ups"}
                </p>
              </div>
              {selectedDayKey === todayKey && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  Today
                </span>
              )}
            </div>

            {selectedDayLeads.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No follow-ups scheduled for this day.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {selectedDayLeads.map(renderTaskCard)}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Agenda View */
        <div className="space-y-5">
          {scheduledLeads.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              No scheduled follow-ups match your filters.
            </div>
          ) : (
            agendaGroups.map((group) => {
              if (group.items.length === 0) return null;
              const badgeColor =
                group.tone === "rose"
                  ? "bg-rose-100 text-rose-700"
                  : group.tone === "amber"
                  ? "bg-amber-100 text-amber-700"
                  : group.tone === "indigo"
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-700";

              return (
                <div
                  key={group.key}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">
                      {group.title}
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badgeColor}`}
                    >
                      {group.items.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {group.items.map(renderTaskCard)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <LeadDrawer
        open={Boolean(drawerLeadId)}
        leadId={drawerLeadId}
        initialMode="view"
        onClose={() => setDrawerLeadId(null)}
        onSaved={() => {
          fetchLeads();
          window.dispatchEvent(new Event("crm:refresh-reminders"));
        }}
      />
    </div>
  );
}
