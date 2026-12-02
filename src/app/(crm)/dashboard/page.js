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
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";

export default function DashboardPage() {
  const { user } = useCrm();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Leads
            </span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.totalLeads}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {kpis.wonCount} deals won
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Open Leads
            </span>
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-600">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.activeCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Currently in pipeline
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Conversion Rate
            </span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.conversionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Leads moved to Won
          </p>
        </div>

        <Link
          href="/leads?dueOnly=true"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-amber-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Due Follow-ups
            </span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {kpis.dueFollowUps}
          </p>
          <p className="mt-1 text-xs font-medium text-amber-600">
            Click to view due today / overdue →
          </p>
        </Link>
      </div>

      {/* Status Breakdown + Sources */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Status-wise Lead Funnel
          </h2>
          <div className="space-y-3.5">
            {(data?.statusBreakdown || []).map((item) => {
              const pct = Math.round((item.count / maxStatusCount) * 100);
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-slate-700">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-semibold text-slate-900">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Leads by Source
          </h2>
          {data?.sourceBreakdown?.length ? (
            <div className="space-y-3">
              {data.sourceBreakdown.map((item) => (
                <div
                  key={item.source}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
                >
                  <span className="text-sm font-medium text-slate-700">
                    {item.source}
                  </span>
                  <span className="rounded-lg bg-white px-2.5 py-0.5 text-xs font-bold text-slate-900 border border-slate-200">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No lead data yet.</p>
          )}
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
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Team Assignment & Performance
            </h2>
          </div>
          {data?.agentPerformance?.length ? (
            <div className="overflow-x-auto">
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
