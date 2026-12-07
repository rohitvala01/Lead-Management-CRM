"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarClock,
  X,
  Clock,
  Check,
  CheckCheck,
  UserPlus,
  MessageSquare,
  RefreshCw,
} from "lucide-react";

const FOLLOWUP_READ_KEY = "crm_read_followups_v1";

function getFollowUpKey(item) {
  return `${item.id}:${item.nextFollowUp}`;
}

export default function FollowUpNotifier() {
  const [followUps, setFollowUps] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [readFollowUpKeys, setReadFollowUpKeys] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FOLLOWUP_READ_KEY) || "[]");
      if (Array.isArray(saved)) setReadFollowUpKeys(saved);
    } catch {
      // ignore
    }
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setFollowUps(data.followUpReminders || []);
      setNotifications(data.notifications || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    const eventSource = new EventSource("/api/notifications/stream");

    const handleNotifications = (event) => {
      try {
        const data = JSON.parse(event.data);
        setFollowUps(data.followUpReminders || []);
        setNotifications(data.notifications || []);
      } catch {
        // ignore malformed event payload
      }
    };

    eventSource.addEventListener("notifications", handleNotifications);

    const onRefresh = () => fetchAll();
    window.addEventListener("crm:refresh-reminders", onRefresh);

    return () => {
      eventSource.removeEventListener("notifications", handleNotifications);
      eventSource.close();
      window.removeEventListener("crm:refresh-reminders", onRefresh);
    };
  }, [fetchAll]);

  // Only unread follow-up reminders remain in the list
  const visibleFollowUps = followUps.filter(
    (f) => !readFollowUpKeys.includes(getFollowUpKey(f))
  );

  const totalUnread = visibleFollowUps.length + notifications.length;

  const markFollowUpRead = (keys) => {
    setReadFollowUpKeys((prev) => {
      const next = Array.from(new Set([...prev, ...keys]));
      try {
        localStorage.setItem(FOLLOWUP_READ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const markNotificationRead = async (ids) => {
    setNotifications((prev) => prev.filter((n) => !ids.includes(n.id)));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationIds: ids }),
    });
  };

  const markAllRead = async () => {
    if (visibleFollowUps.length > 0) {
      markFollowUpRead(visibleFollowUps.map(getFollowUpKey));
    }
    if (notifications.length > 0) {
      setNotifications([]);
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
    }
  };

  const activeFollowUpToast = visibleFollowUps.find((r) => r.isWithinOneHour);
  const activeNotifToast = !activeFollowUpToast ? notifications[0] : null;

  const formatDateTime = (dt) => {
    const d = new Date(dt);
    return d.toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getNotifIcon = (type) => {
    if (type === "new_lead" || type === "assignment") return UserPlus;
    if (type === "status_change") return RefreshCw;
    return MessageSquare;
  };

  return (
    <>
      {/* Bell Trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          title="Notifications & Follow-up Reminders"
        >
          <Bell className="h-4 w-4" />
          {totalUnread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
              {totalUnread}
            </span>
          )}
        </button>

        {open && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
            />
            <div className="absolute right-0 z-50 mt-2 w-88 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Notifications ({totalUnread})
                </span>
                {totalUnread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {totalUnread === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  You&apos;re all caught up! No unread notifications.
                </p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {/* Follow-up Reminders */}
                  {visibleFollowUps.map((r) => {
                    const key = getFollowUpKey(r);
                    return (
                      <div
                        key={key}
                        className={`rounded-xl border p-2.5 transition-colors ${
                          r.isWithinOneHour
                            ? "border-amber-200 bg-amber-50/70"
                            : "border-rose-200 bg-rose-50/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/leads/${r.id}`}
                            onClick={() => {
                              markFollowUpRead([key]);
                              setOpen(false);
                            }}
                            className="min-w-0 flex-1"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {r.name}
                              </span>
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  r.isWithinOneHour
                                    ? "bg-amber-200/70 text-amber-900"
                                    : "bg-rose-200/70 text-rose-900"
                                }`}
                              >
                                {r.isWithinOneHour ? "In < 1 hr" : "Overdue"}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-600">
                              Follow-up: {formatDateTime(r.nextFollowUp)}
                              {r.company ? ` · ${r.company}` : ""}
                            </p>
                          </Link>

                          <button
                            type="button"
                            onClick={() => markFollowUpRead([key])}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white p-1 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
                            title="Mark as read"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Real-time Activity & Lead Notifications */}
                  {notifications.map((n) => {
                    const Icon = getNotifIcon(n.type);
                    return (
                      <div
                        key={n.id}
                        className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={n.leadId ? `/leads/${n.leadId}` : "/leads"}
                            onClick={() => {
                              markNotificationRead([n.id]);
                              setOpen(false);
                            }}
                            className="flex min-w-0 flex-1 gap-2.5"
                          >
                            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {n.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                                {n.message}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {formatDateTime(n.createdAt)}
                              </p>
                            </div>
                          </Link>

                          <button
                            type="button"
                            onClick={() => markNotificationRead([n.id])}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white p-1 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600 cursor-pointer"
                            title="Mark as read"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* 1-Hour Follow-up Toast */}
      {activeFollowUpToast && (
        <div className="fixed bottom-20 right-4 z-40 md:bottom-5 md:right-6 w-80 rounded-2xl border border-amber-300 bg-white p-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800">
                  1-Hour Follow-up Reminder
                </span>
                <button
                  type="button"
                  onClick={() =>
                    markFollowUpRead([getFollowUpKey(activeFollowUpToast)])
                  }
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Mark as read"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                {activeFollowUpToast.name}
              </p>
              <p className="text-xs text-slate-500">
                Scheduled at {formatDateTime(activeFollowUpToast.nextFollowUp)}
              </p>
              <Link
                href={`/leads/${activeFollowUpToast.id}`}
                onClick={() =>
                  markFollowUpRead([getFollowUpKey(activeFollowUpToast)])
                }
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Open Lead →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Real-time New Lead / Note / Assignment Toast */}
      {activeNotifToast && (
        <div className="fixed bottom-20 right-4 z-40 md:bottom-5 md:right-6 w-80 rounded-2xl border border-indigo-200 bg-white p-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700">
                  {activeNotifToast.title}
                </span>
                <button
                  type="button"
                  onClick={() => markNotificationRead([activeNotifToast.id])}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Mark as read"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-700 line-clamp-2">
                {activeNotifToast.message}
              </p>
              <Link
                href={
                  activeNotifToast.leadId
                    ? `/leads/${activeNotifToast.leadId}`
                    : "/leads"
                }
                onClick={() => markNotificationRead([activeNotifToast.id])}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                View Lead →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
