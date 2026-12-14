"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  Activity,
  CalendarClock,
  ArrowRight,
  Award,
  BarChart3,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";

function AnimatedNumber({ value = 0, suffix = "", duration = 650 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

function FlowAreaChart({ items, getLabel, getCount, getColor }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const width = 620;
  const height = 220;
  const padX = 36;
  const padTop = 32;
  const padBottom = 38;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const totalCount = items.reduce((sum, i) => sum + getCount(i), 0);
  const maxVal = Math.max(1, ...items.map((i) => getCount(i)));
  const stepX = items.length > 1 ? plotW / (items.length - 1) : 0;

  const points = items.map((item, idx) => {
    const count = getCount(item);
    const x = items.length === 1 ? width / 2 : padX + idx * stepX;
    const y = padTop + plotH - (count / maxVal) * plotH;
    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    return {
      x,
      y,
      count,
      pct,
      label: getLabel(item),
      color: getColor(item, idx),
    };
  });

  // Build smooth cubic bezier path
  let linePath = "";
  if (points.length === 1) {
    linePath = `M ${padX} ${points[0].y} L ${width - padX} ${points[0].y}`;
  } else if (points.length > 1) {
    linePath = points
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = points[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
      })
      .join(" ");
  }

  const baseY = padTop + plotH;
  const areaPath =
    points.length === 1
      ? `M ${padX} ${points[0].y} L ${width - padX} ${points[0].y} L ${
          width - padX
        } ${baseY} L ${padX} ${baseY} Z`
      : points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${baseY} L ${
          points[0].x
        } ${baseY} Z`
      : "";

  const gradId = `flowGrad-${items.length}-${points[0]?.label?.slice(0, 3) || "x"}`;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[420px] h-56"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padTop + plotH * ratio;
          return (
            <line
              key={idx}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-700"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#6366f1"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={idx}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="11"
                  fill={p.color}
                  fillOpacity="0.2"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? "7" : "5.5"}
                fill={p.color}
                stroke="#ffffff"
                strokeWidth="2"
                className="transition-all duration-200"
              />
              <text
                x={p.x}
                y={p.y - (isHovered ? 15 : 11)}
                textAnchor="middle"
                className={`transition-all duration-200 font-bold ${
                  isHovered
                    ? "fill-indigo-600 text-[13px]"
                    : "fill-slate-800 dark:fill-slate-100 text-[11px]"
                }`}
              >
                {isHovered ? `${p.count} (${p.pct}%)` : p.count}
              </text>
              <text
                x={p.x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-medium"
              >
                {p.label.length > 11 ? `${p.label.slice(0, 10)}…` : p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useCrm();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState("bar");

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded-lg bg-slate-200" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalLeads: 0,
    wonCount: 0,
    activeCount: 0,
    conversionRate: 0,
    dueFollowUps: 0,
  };

  const maxStatusCount = Math.max(
    1,
    ...(data?.statusBreakdown || []).map((s) => s.count)
  );
  const maxSourceCount = Math.max(
    1,
    ...(data?.sourceBreakdown || []).map((s) => s.count)
  );
  const SOURCE_COLORS = [
    "#6366f1",
    "#06b6d4",
    "#10b981",
    "#f59e0b",
    "#ec4899",
    "#8b5cf6",
    "#3b82f6",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500">
            Here is your lead pipeline overview and performance metrics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/kanban"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Open Pipeline
          </Link>
          <Link
            href="/leads"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Manage Leads
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Leads
            </span>
            <div className="rounded-xl bg-indigo-50 p-1.5 sm:p-2 text-indigo-600 shrink-0">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-bold text-slate-900">
            <AnimatedNumber value={kpis.totalLeads} />
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
            {kpis.wonCount} deals won
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Open Leads
            </span>
            <div className="rounded-xl bg-cyan-50 p-1.5 sm:p-2 text-cyan-600 shrink-0">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-bold text-slate-900">
            <AnimatedNumber value={kpis.activeCount} />
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
            Currently in pipeline
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
              Conversion Rate
            </span>
            <div className="rounded-xl bg-emerald-50 p-1.5 sm:p-2 text-emerald-600 shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-bold text-slate-900">
            <AnimatedNumber value={kpis.conversionRate} suffix="%" />
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
            Leads moved to Won
          </p>
        </div>

        <Link
          href="/leads?dueOnly=true"
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
              Due Follow-ups
            </span>
            <div className="rounded-xl bg-amber-50 p-1.5 sm:p-2 text-amber-600 shrink-0">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-2xl sm:text-3xl font-bold text-slate-900">
            <AnimatedNumber value={kpis.dueFollowUps} />
          </p>
          <p className="mt-1 text-[11px] sm:text-xs font-medium text-amber-600">
            Click to view due today / overdue →
          </p>
        </Link>
      </div>

      {/* Chart Mode Toggle + Status Breakdown & Sources */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Analytics Charts
          </h2>
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setChartMode("bar")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                chartMode === "bar"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartMode("flow")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                chartMode === "flow"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Flow Chart
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Status-wise Lead Chart */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Status-wise Lead Funnel
            </h3>

            {chartMode === "flow" ? (
              <FlowAreaChart
                items={data?.statusBreakdown || []}
                getLabel={(s) => s.label}
                getCount={(s) => s.count}
                getColor={(s) => s.color || "#6366f1"}
              />
            ) : (
              <div className="flex items-end justify-between gap-2 sm:gap-4 h-56 pt-6 pb-2 border-b border-slate-100">
                {(data?.statusBreakdown || []).map((item) => {
                  const pct = Math.round((item.count / maxStatusCount) * 100);
                  return (
                    <div
                      key={item.id}
                      className="group relative flex flex-1 flex-col items-center h-full justify-end gap-1.5 min-w-0 cursor-pointer"
                    >
                      <span className="text-xs font-bold text-slate-900 transition-transform duration-200 group-hover:scale-125 group-hover:text-indigo-600">
                        <AnimatedNumber value={item.count} />
                      </span>
                      <div className="w-full max-w-[44px] flex-1 flex items-end justify-center bg-slate-100 rounded-t-xl overflow-hidden transition-all duration-200 group-hover:shadow-md group-hover:ring-2 group-hover:ring-indigo-400/40">
                        <div
                          className="w-full rounded-t-xl transition-all duration-500 group-hover:brightness-110"
                          style={{
                            height: `${item.count > 0 ? Math.max(pct, 10) : 0}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                      <div className="flex items-center gap-1 max-w-full">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate text-[11px] font-medium text-slate-600 group-hover:text-slate-900">
                          {item.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Leads by Source Chart */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Leads by Source
            </h3>
            {data?.sourceBreakdown?.length ? (
              chartMode === "flow" ? (
                <FlowAreaChart
                  items={data.sourceBreakdown}
                  getLabel={(s) => s.source}
                  getCount={(s) => s.count}
                  getColor={(_, idx) =>
                    SOURCE_COLORS[idx % SOURCE_COLORS.length]
                  }
                />
              ) : (
                <div className="space-y-3.5">
                  {data.sourceBreakdown.map((item, idx) => {
                    const pct = Math.round((item.count / maxSourceCount) * 100);
                    const color = SOURCE_COLORS[idx % SOURCE_COLORS.length];
                    return (
                      <div
                        key={item.source}
                        className="group space-y-1.5 cursor-pointer rounded-xl p-1.5 -mx-1.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 group-hover:text-slate-900">
                            {item.source}
                          </span>
                          <span className="font-bold text-slate-900 transition-transform duration-200 group-hover:scale-125 group-hover:text-indigo-600">
                            <AnimatedNumber value={item.count} />
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full transition-all duration-500 group-hover:brightness-110"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <p className="text-sm text-slate-500">No lead data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming & 1-Hour Follow-up Reminders */}
      {data?.upcomingFollowUps?.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                Upcoming &amp; 1-Hour Follow-up Reminders
              </h2>
            </div>
            <Link
              href="/leads?dueOnly=true"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All Due →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.upcomingFollowUps.slice(0, 6).map((item) => (
              <Link
                key={item.id}
                href={`/leads/${item.id}`}
                className={`rounded-xl border bg-white p-3.5 transition-colors hover:border-indigo-300 ${
                  item.isWithinOneHour
                    ? "border-amber-300"
                    : item.isOverdue
                    ? "border-rose-300"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 truncate">
                    {item.name}
                  </span>
                  {item.isWithinOneHour ? (
                    <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      In &lt; 1 hr
                    </span>
                  ) : item.isOverdue ? (
                    <span className="shrink-0 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                      Overdue
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Upcoming
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(item.nextFollowUp).toLocaleString("en-US", {
                    month: "short",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {item.company ? ` · ${item.company}` : ""}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Team Performance (Admin Only) */}
      {user?.role === "admin" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Team Assignment &amp; Performance
            </h2>
          </div>
          {data?.agentPerformance?.length ? (
            <>
              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {data.agentPerformance.map((member) => {
                  const winRate =
                    member.total > 0
                      ? `${Math.round((member.won / member.total) * 100)}%`
                      : "0%";
                  return (
                    <div
                      key={member.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{
                              backgroundColor: member.avatarColor || "#4f46e5",
                            }}
                          >
                            {member.name?.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {member.name}
                            </p>
                            <span className="inline-block rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                              {member.role}
                            </span>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                          {winRate} Win
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-2.5 text-center">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Assigned
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {member.total}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Won
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-emerald-600">
                            {member.won}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Win Rate
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {winRate}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="pb-3">Team Member</th>
                      <th className="pb-3">Role</th>
                      <th className="pb-3">Assigned Leads</th>
                      <th className="pb-3">Converted / Won</th>
                      <th className="pb-3 text-right">Win Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.agentPerformance.map((member) => (
                      <tr key={member.id}>
                        <td className="py-3 font-medium text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
                              style={{
                                backgroundColor: member.avatarColor || "#4f46e5",
                              }}
                            >
                              {member.name?.charAt(0).toUpperCase()}
                            </span>
                            {member.name}
                          </div>
                        </td>
                        <td className="py-3 capitalize text-slate-600">
                          {member.role}
                        </td>
                        <td className="py-3 font-semibold text-slate-900">
                          {member.total}
                        </td>
                        <td className="py-3 text-emerald-600 font-semibold">
                          {member.won}
                        </td>
                        <td className="py-3 text-right font-semibold text-slate-900">
                          {member.total > 0
                            ? `${Math.round((member.won / member.total) * 100)}%`
                            : "0%"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              Assign leads to team members to track performance here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
