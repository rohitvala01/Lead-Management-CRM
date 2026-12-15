"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Clock,
  CreditCard,
  LogOut,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  DollarSign,
  PlusCircle,
  PowerOff,
  Pencil,
  X,
  Mail,
  Phone,
  Building2,
  Calendar,
  Save,
  UserPlus,
  AlertCircle,
} from "lucide-react";
import { AdminOverviewSkeleton, Skeleton } from "@/components/Skeleton";
import { useToast } from "@/context/ToastContext";

function formatRemaining(expiresAt) {
  if (!expiresAt) return "—";
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m left`;
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { toastSuccess, toastInfo, withLoader } = useToast();
  const [tab, setTab] = useState("overview"); // overview | users | demos | payments
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all"); // all | paid | demo | active | inactive
  const [paymentFilter, setPaymentFilter] = useState("all"); // all | purchase | demo
  const [revealedPass, setRevealedPass] = useState({});
  const [copiedId, setCopiedId] = useState("");
  const [busyId, setBusyId] = useState("");
  const [toast, setToast] = useState("");
  const [loadError, setLoadError] = useState("");
  const [drawerUserId, setDrawerUserId] = useState("");
  const [drawerMode, setDrawerMode] = useState("view"); // "view" | "edit"
  const [drawerDetails, setDrawerDetails] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    companyName: "",
    role: "admin",
    plan: "free",
    billingCycle: "none",
    isActive: true,
  });
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    companyName: "",
    role: "admin",
    plan: "starter",
    billingCycle: "monthly",
    isActive: true,
  });

  const showToast = (msg) => {
    toastSuccess(msg);
  };

  const fetchOverview = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/super-admin/overview");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setLoadError(json.error || "Failed to load Super Admin data");
        return;
      }
      setData(json);
    } catch {
      setLoadError("Network error while connecting to Admin API");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const fetchDrawerDetails = useCallback(async (uid) => {
    if (!uid) {
      setDrawerDetails(null);
      return;
    }
    setDrawerLoading(true);
    try {
      const res = await fetch(`/api/super-admin/users/${uid}`);
      if (res.ok) {
        const json = await res.json();
        setDrawerDetails(json);
      }
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrawerDetails(drawerUserId);
  }, [drawerUserId, fetchDrawerDetails]);

  const handleLogout = async () => {
    await withLoader(async () => {
      await fetch("/api/super-admin/auth/logout", { method: "POST" });
      toastInfo("Signed out of Super Admin", "Signed Out");
      router.push("/admin/login");
    }, "Signing out...");
  };

  const copyText = (val, tag) => {
    navigator.clipboard.writeText(val);
    setCopiedId(tag);
    toastSuccess("Copied to clipboard", "Copied");
    setTimeout(() => setCopiedId(""), 1600);
  };

  const patchUser = async (userId, payload, successMessage) => {
    setBusyId(userId);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/super-admin/users/${userId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || "Failed to update user");
        }
        await fetchOverview();
        if (successMessage) showToast(successMessage);
        else showToast("User updated successfully");
      }, "Updating user...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setBusyId("");
    }
  };

  const deleteUser = async (userId, email) => {
    if (!window.confirm(`Delete user ${email} and their orders permanently?`)) {
      return;
    }
    setBusyId(userId);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/super-admin/users/${userId}`, { method: "DELETE" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || "Failed to delete user");
        }
        await fetchOverview();
        showToast(`Deleted ${email}`);
      }, "Deleting user...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setBusyId("");
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddError("");
    setAddLoading(true);
    try {
      await withLoader(async () => {
        const res = await fetch("/api/super-admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(addForm),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to add user");
        }
        await fetchOverview();
        setAddModalOpen(false);
        setAddForm({
          name: "",
          email: "",
          password: "",
          phone: "",
          companyName: "",
          role: "admin",
          plan: "starter",
          billingCycle: "monthly",
          isActive: true,
        });
        showToast(
          `Added ${json.user.email} (Password: ${json.user.visiblePassword})`
        );
      }, "Creating user account...");
    } catch (err) {
      setAddError(err?.message || "Network error while creating user");
    } finally {
      setAddLoading(false);
    }
  };

  const stats = data?.stats || {
    totalUsers: 0,
    paidUsers: 0,
    activeDemos: 0,
    expiredDemos: 0,
    totalRevenue: 0,
    totalPayments: 0,
    totalDemoEnquiries: 0,
  };

  const users = data?.users || [];
  const orders = data?.orders || [];

  const filteredUsers = users.filter((u) => {
    if (userFilter === "paid" && u.isDemo) return false;
    if (userFilter === "demo" && !u.isDemo) return false;
    if (userFilter === "active" && !u.isActive) return false;
    if (userFilter === "inactive" && u.isActive) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.companyName || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const demoEnquiries = orders.filter((o) => {
    if (o.type !== "demo") return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.companyName || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredOrders = orders.filter((o) => {
    if (paymentFilter !== "all" && o.type !== paymentFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q) ||
        o.planName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "All Users", icon: Users, count: stats.totalUsers },
    {
      id: "demos",
      label: "Demo Enquiries",
      icon: Clock,
      count: stats.totalDemoEnquiries,
    },
    {
      id: "payments",
      label: "Payments & Plans",
      icon: CreditCard,
      count: stats.totalPayments,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:fixed md:inset-y-0 bg-slate-950 text-slate-200 flex flex-col justify-between border-r border-slate-800">
        <div>
          <div className="flex flex-col gap-1.5 px-5 py-4 border-b border-slate-800">
            <img
              src="/logo.png"
              alt="ZOKEP — Capture. Convert. Close"
              className="h-10 w-auto object-contain self-start brightness-0 invert"
            />
            <p className="text-[11px] text-indigo-400 font-semibold">
              Super Admin Panel
            </p>
          </div>

          <nav className="space-y-1 px-3 py-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-rose-950/50 hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 min-w-0">
        <main className="w-full p-4 sm:p-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {navItems.find((n) => n.id === tab)?.label}
            </h2>
            <p className="text-xs text-slate-500">
              Connected to shared CRM database (universal_lead_crm)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, TXN..."
                className="w-56 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={fetchOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={fetchOverview}
              className="rounded-lg bg-rose-600 px-3 py-1 text-white hover:bg-rose-700 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total Revenue
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              ${stats.totalRevenue}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {stats.totalPayments} paid orders
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Paid Subscribers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <CreditCard className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {stats.paidUsers}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Out of {stats.totalUsers} total accounts
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Active Demo Users
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {stats.activeDemos}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {stats.expiredDemos} expired / turned off
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Demo Enquiries
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {stats.totalDemoEnquiries}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              2-hour auto-expiring trials
            </p>
          </div>
        </div>

        {loading ? (
          <AdminOverviewSkeleton />
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {tab === "overview" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Recent Demo Enquiries
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab("demos")}
                      className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {demoEnquiries.slice(0, 5).map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {d.customerName}{" "}
                            {d.companyName ? `(${d.companyName})` : ""}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {d.email} {d.phone ? `• ${d.phone}` : ""}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            d.userActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {d.userActive
                            ? formatRemaining(d.demoExpiresAt)
                            : "Expired"}
                        </span>
                      </div>
                    ))}
                    {demoEnquiries.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No demo enquiries yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Recent Plan Payments
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab("payments")}
                      className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {orders
                      .filter((o) => o.type === "purchase")
                      .slice(0, 5)
                      .map((o) => (
                        <div
                          key={o.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {o.customerName} — {o.planName} ({o.billingCycle})
                            </p>
                            <p className="text-[11px] text-slate-500 font-mono">
                              {o.transactionId} • {o.paymentMethod.toUpperCase()}
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                            ${o.amount}
                          </span>
                        </div>
                      ))}
                    {orders.filter((o) => o.type === "purchase").length ===
                      0 && (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No paid orders yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ALL USERS TAB */}
            {tab === "users" && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "all", label: "All" },
                      { id: "paid", label: "Paid Plans" },
                      { id: "demo", label: "Demo Accounts" },
                      { id: "active", label: "Active" },
                      { id: "inactive", label: "Off / Expired" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUserFilter(f.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          userFilter === f.id
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddError("");
                      setAddModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add User
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3">User / Company</th>
                        <th className="px-4 py-3">Credentials</th>
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => {
                        const revealed = revealedPass[u.id];
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/60">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-slate-900">
                                  {u.name}
                                </p>
                                {u.subUsersCount > 0 && (
                                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                    +{u.subUsersCount} sub-user{u.subUsersCount > 1 ? "s" : ""}
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-500">
                                {u.companyName || "—"} {u.phone ? `• ${u.phone}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-mono text-slate-800">{u.email}</p>
                              {u.visiblePassword && (
                                <div className="mt-1 flex items-center gap-1.5">
                                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                                    {revealed ? u.visiblePassword : "••••••••"}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedPass((p) => ({
                                        ...p,
                                        [u.id]: !p[u.id],
                                      }))
                                    }
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    {revealed ? (
                                      <EyeOff className="h-3.5 w-3.5" />
                                    ) : (
                                      <Eye className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyText(u.visiblePassword, `u-${u.id}`)
                                    }
                                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    {copiedId === `u-${u.id}` ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                disabled={busyId === u.id}
                                value={u.plan}
                                onChange={(e) =>
                                  patchUser(
                                    u.id,
                                    { plan: e.target.value },
                                    `Updated ${u.email} to ${e.target.value} plan`
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold capitalize"
                              >
                                <option value="free">Free</option>
                                <option value="demo">Demo</option>
                                <option value="starter">Starter</option>
                                <option value="growth">Growth</option>
                                <option value="enterprise">Enterprise</option>
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              {u.isActive ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {u.isDemo
                                    ? formatRemaining(u.demoExpiresAt)
                                    : "Active"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                                  <XCircle className="h-3 w-3" />
                                  {u.isDemo ? "Demo Off" : "Deactivated"}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDrawerUserId(u.id);
                                    setDrawerMode("view");
                                    setEditForm({
                                      name: u.name,
                                      email: u.email || "",
                                      password: "",
                                      phone: u.phone || "",
                                      companyName: u.companyName || "",
                                      role: u.role || "admin",
                                      plan: u.plan || "free",
                                      billingCycle: u.billingCycle || "none",
                                      isActive: u.isActive,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                  title="View Details"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDrawerUserId(u.id);
                                    setDrawerMode("edit");
                                    setEditForm({
                                      name: u.name,
                                      email: u.email || "",
                                      password: "",
                                      phone: u.phone || "",
                                      companyName: u.companyName || "",
                                      role: u.role || "admin",
                                      plan: u.plan || "free",
                                      billingCycle: u.billingCycle || "none",
                                      isActive: u.isActive,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  title="Edit User"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === u.id}
                                  onClick={() => deleteUser(u.id, u.email)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer"
                                  title="Delete User"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* DEMO ENQUIRIES TAB */}
            {tab === "demos" && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3">Lead / Enquiry</th>
                        <th className="px-4 py-3">Company &amp; Phone</th>
                        <th className="px-4 py-3">Booked At</th>
                        <th className="px-4 py-3">Demo Status</th>
                        <th className="px-4 py-3 text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {demoEnquiries.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">
                              {d.customerName}
                            </p>
                            <p className="font-mono text-slate-500">{d.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">
                              {d.companyName || "—"}
                            </p>
                            <p className="text-slate-500">{d.phone || "—"}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {d.createdAt
                              ? new Date(d.createdAt).toLocaleString()
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            {d.userIsDemo === false ? (
                              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                                Converted ({d.userPlan})
                              </span>
                            ) : d.userActive ? (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                                Active • {formatRemaining(d.demoExpiresAt)}
                              </span>
                            ) : (
                              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                                Expired / Off
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {d.userId && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDrawerUserId(d.userId);
                                    setDrawerMode("view");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                                  title="View Demo User & Sub-Users"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === d.userId}
                                  onClick={() =>
                                    patchUser(
                                      d.userId,
                                      { extendDemoHours: 2 },
                                      `Extended demo by +2h for ${d.email}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  <PlusCircle className="h-3.5 w-3.5" />
                                  +2h Extend
                                </button>
                                {d.userActive && (
                                  <button
                                    type="button"
                                    disabled={busyId === d.userId}
                                    onClick={() =>
                                      patchUser(
                                        d.userId,
                                        { expireDemoNow: true },
                                        `Turned off demo for ${d.email}`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 hover:bg-amber-100 cursor-pointer"
                                  >
                                    <PowerOff className="h-3.5 w-3.5" />
                                    Turn Off
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busyId === d.userId}
                                  onClick={() => deleteUser(d.userId, d.email)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer"
                                  title="Delete Demo User & All Data"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {demoEnquiries.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-10 text-center text-slate-400"
                          >
                            No demo enquiries found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYMENTS & PLANS TAB */}
            {tab === "payments" && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                  <div className="flex gap-1.5">
                    {[
                      { id: "all", label: "All Transactions" },
                      { id: "purchase", label: "Paid Purchases" },
                      { id: "demo", label: "Demo Bookings" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPaymentFilter(f.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          paymentFilter === f.id
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3">Transaction ID</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Plan &amp; Cycle</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                            {o.transactionId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">
                              {o.customerName}
                            </p>
                            <p className="text-slate-500">{o.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-800">
                              {o.planName}
                            </span>{" "}
                            <span className="text-slate-500 capitalize">
                              ({o.billingCycle})
                            </span>
                          </td>
                          <td className="px-4 py-3 uppercase text-slate-600 font-semibold">
                            {o.paymentMethod}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900">
                            ${o.amount}
                          </td>
                          <td className="px-4 py-3">
                            {o.paymentStatus === "paid" ? (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                                Paid
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                                Demo
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {o.createdAt
                              ? new Date(o.createdAt).toLocaleString()
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
        </main>
      </div>

      {/* Right-Side Slide-Over User Details & Edit Panel */}
      {(() => {
        const drawerUser = drawerUserId
          ? users.find((u) => u.id === drawerUserId) || drawerDetails?.user
          : null;
        if (!drawerUser) return null;

        const userOrders = orders.filter(
          (o) =>
            o.userId === drawerUser.id ||
            o.email.toLowerCase() === drawerUser.email.toLowerCase()
        );

        return (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setDrawerUserId("")}
            />
            <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {drawerUser.name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        drawerUser.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {drawerUser.isActive ? "Active" : "Turned Off"}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {drawerUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerUserId("")}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mode Switcher */}
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-6 py-2.5">
                <button
                  type="button"
                  onClick={() => setDrawerMode("view")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    drawerMode === "view"
                      ? "bg-white text-indigo-700 shadow-xs border border-slate-200"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Full Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditForm({
                      name: drawerUser.name,
                      email: drawerUser.email || "",
                      password: "",
                      phone: drawerUser.phone || "",
                      companyName: drawerUser.companyName || "",
                      role: drawerUser.role || "admin",
                      plan: drawerUser.plan || "free",
                      billingCycle: drawerUser.billingCycle || "none",
                      isActive: drawerUser.isActive,
                    });
                    setDrawerMode("edit");
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    drawerMode === "edit"
                      ? "bg-white text-indigo-700 shadow-xs border border-slate-200"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Edit User
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {drawerMode === "view" ? (
                  <>
                    {/* Profile Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <Building2 className="h-3.5 w-3.5" />
                          Company
                        </p>
                        <p className="mt-1 text-xs font-bold text-slate-900">
                          {drawerUser.companyName || "—"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <Phone className="h-3.5 w-3.5" />
                          Phone
                        </p>
                        <p className="mt-1 text-xs font-bold text-slate-900">
                          {drawerUser.phone || "—"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Plan &amp; Role
                        </p>
                        <p className="mt-1 text-xs font-bold capitalize text-slate-900">
                          {drawerUser.plan} ({drawerUser.role})
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <Calendar className="h-3.5 w-3.5" />
                          Joined
                        </p>
                        <p className="mt-1 text-xs font-bold text-slate-900">
                          {drawerUser.createdAt
                            ? new Date(drawerUser.createdAt).toLocaleDateString()
                            : "—"}
                        </p>
                      </div>
                    </div>

                    {/* Credentials Card */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-900">
                          CRM Login Credentials
                        </p>
                        <button
                          type="button"
                          disabled={busyId === drawerUser.id}
                          onClick={() =>
                            patchUser(
                              drawerUser.id,
                              { resetPassword: true },
                              `Password reset for ${drawerUser.email}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset Password
                        </button>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200">
                        <div>
                          <p className="text-[10px] text-slate-500">Email</p>
                          <p className="font-mono text-xs font-bold text-slate-900">
                            {drawerUser.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(drawerUser.email, "drawer-email")
                          }
                          className="p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {copiedId === "drawer-email" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200">
                        <div>
                          <p className="text-[10px] text-slate-500">Password</p>
                          <p className="font-mono text-xs font-bold text-slate-900">
                            {drawerUser.visiblePassword || "Not stored"}
                          </p>
                        </div>
                        {drawerUser.visiblePassword && (
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                drawerUser.visiblePassword,
                                "drawer-pass"
                              )
                            }
                            className="p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            {copiedId === "drawer-pass" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick Status & Demo Controls */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === drawerUser.id}
                        onClick={() =>
                          patchUser(
                            drawerUser.id,
                            { isActive: !drawerUser.isActive },
                            `${drawerUser.email} ${
                              drawerUser.isActive ? "turned off" : "activated"
                            }`
                          )
                        }
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                          drawerUser.isActive
                            ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        {drawerUser.isActive
                          ? "Turn Off Account"
                          : "Activate Account"}
                      </button>

                      {drawerUser.isDemo && (
                        <button
                          type="button"
                          disabled={busyId === drawerUser.id}
                          onClick={() =>
                            patchUser(
                              drawerUser.id,
                              { extendDemoHours: 2 },
                              `Extended demo +2h for ${drawerUser.email}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Extend Demo +2h
                        </button>
                      )}
                    </div>

                    {/* User Dashboard Overview */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        User Dashboard Overview
                      </h4>
                      {drawerLoading ? (
                        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 animate-pulse">
                          <div className="grid grid-cols-3 gap-2.5">
                            <Skeleton className="h-14 w-full rounded-xl" />
                            <Skeleton className="h-14 w-full rounded-xl" />
                            <Skeleton className="h-14 w-full rounded-xl" />
                          </div>
                          <Skeleton className="h-10 w-full rounded-xl" />
                          <Skeleton className="h-10 w-full rounded-xl" />
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-4 gap-2">
                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-center">
                              <p className="text-base font-extrabold text-slate-900">
                                {drawerDetails?.dashboard?.totalLeads ?? 0}
                              </p>
                              <p className="text-[10px] font-semibold text-slate-500">
                                Total Leads
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-emerald-50/60 p-2.5 text-center">
                              <p className="text-base font-extrabold text-emerald-700">
                                {drawerDetails?.dashboard?.wonLeads ?? 0}
                              </p>
                              <p className="text-[10px] font-semibold text-emerald-600">
                                Won
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-indigo-50/60 p-2.5 text-center">
                              <p className="text-base font-extrabold text-indigo-700">
                                {drawerDetails?.dashboard?.openLeads ?? 0}
                              </p>
                              <p className="text-[10px] font-semibold text-indigo-600">
                                Open
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-violet-50/60 p-2.5 text-center">
                              <p className="text-base font-extrabold text-violet-700">
                                {drawerDetails?.dashboard?.totalActivities ?? 0}
                              </p>
                              <p className="text-[10px] font-semibold text-violet-600">
                                Activities
                              </p>
                            </div>
                          </div>

                          {/* Sub-Users Created */}
                          <div className="space-y-2 pt-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Sub-Users Created (
                              {drawerDetails?.subUsers?.length ?? 0})
                            </h4>
                            {drawerDetails?.subUsers?.length > 0 ? (
                              <div className="space-y-2">
                                {drawerDetails.subUsers.map((sub) => (
                                  <div
                                    key={sub.id}
                                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                                  >
                                    <div>
                                      <p className="font-bold text-slate-900">
                                        {sub.name}{" "}
                                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                          {sub.role}
                                        </span>
                                      </p>
                                      <p className="font-mono text-[11px] text-slate-500">
                                        {sub.email}
                                        {sub.visiblePassword
                                          ? ` • Pass: ${sub.visiblePassword}`
                                          : ""}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                          sub.isActive
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-rose-50 text-rose-700"
                                        }`}
                                      >
                                        {sub.isActive ? "Active" : "Off"}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await patchUser(
                                            sub.id,
                                            { isActive: !sub.isActive },
                                            `Updated sub-user ${sub.email}`
                                          );
                                          fetchDrawerDetails(drawerUser.id);
                                        }}
                                        className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                      >
                                        {sub.isActive ? "Turn Off" : "Activate"}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-400">
                                No sub-users created by this account yet.
                              </p>
                            )}
                          </div>

                          {/* Recent Leads in User Workspace */}
                          <div className="space-y-2 pt-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                              Recent Leads (
                              {drawerDetails?.dashboard?.recentLeads?.length ??
                                0}
                              )
                            </h4>
                            {drawerDetails?.dashboard?.recentLeads?.length >
                            0 ? (
                              <div className="space-y-1.5">
                                {drawerDetails.dashboard.recentLeads.map(
                                  (lead) => (
                                    <div
                                      key={lead.id}
                                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                                    >
                                      <div>
                                        <p className="font-bold text-slate-900">
                                          {lead.leadCode
                                            ? `${lead.leadCode} • `
                                            : ""}
                                          {lead.name}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                          {lead.source}{" "}
                                          {lead.phone ? `• ${lead.phone}` : ""}
                                        </p>
                                      </div>
                                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                        {lead.status}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            ) : (
                              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-400">
                                No leads in this user&apos;s workspace yet.
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    {/* User Orders & Payment History */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Payments &amp; Demo History ({userOrders.length})
                      </h4>
                      {userOrders.length > 0 ? (
                        <div className="space-y-2">
                          {userOrders.map((ord) => (
                            <div
                              key={ord.id}
                              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                            >
                              <div>
                                <p className="font-bold text-slate-900">
                                  {ord.planName} ({ord.billingCycle})
                                </p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  {ord.transactionId} •{" "}
                                  {ord.createdAt
                                    ? new Date(ord.createdAt).toLocaleString()
                                    : ""}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-bold ${
                                  ord.paymentStatus === "paid"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {ord.paymentStatus === "paid"
                                  ? `$${ord.amount}`
                                  : "Demo"}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-400">
                          No orders or demo records linked to this user.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await patchUser(
                        drawerUser.id,
                        editForm,
                        `Updated ${drawerUser.email}`
                      );
                      setDrawerMode("view");
                    }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm({ ...editForm, name: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={editForm.email}
                        onChange={(e) =>
                          setEditForm({ ...editForm, email: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        New Password (leave blank to keep current)
                      </label>
                      <input
                        type="text"
                        minLength={6}
                        placeholder="Enter new password (min 6 chars)"
                        value={editForm.password}
                        onChange={(e) =>
                          setEditForm({ ...editForm, password: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={editForm.phone}
                        onChange={(e) =>
                          setEditForm({ ...editForm, phone: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={editForm.companyName}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            companyName: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Role
                        </label>
                        <select
                          value={editForm.role}
                          onChange={(e) =>
                            setEditForm({ ...editForm, role: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="agent">Agent</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Plan
                        </label>
                        <select
                          value={editForm.plan}
                          onChange={(e) =>
                            setEditForm({ ...editForm, plan: e.target.value })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="free">Free</option>
                          <option value="demo">Demo</option>
                          <option value="starter">Starter</option>
                          <option value="growth">Growth</option>
                          <option value="enterprise">Enterprise</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.isActive}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            isActive: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded text-indigo-600"
                      />
                      Account Active (can sign in to CRM)
                    </label>

                    <button
                      type="submit"
                      disabled={busyId === drawerUser.id}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      {busyId === drawerUser.id ? "Saving..." : "Save Changes"}
                    </button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        );
      })()}

      {/* Add User Manually Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                Add User Manually
              </h3>
              <p className="text-xs text-slate-500">
                Create a CRM user account with custom credentials and plan.
              </p>
            </div>

            {addError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {addError}
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Rohit Vala"
                    value={addForm.name}
                    onChange={(e) =>
                      setAddForm({ ...addForm, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={addForm.phone}
                    onChange={(e) =>
                      setAddForm({ ...addForm, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="user@company.com"
                    value={addForm.email}
                    onChange={(e) =>
                      setAddForm({ ...addForm, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank"
                    value={addForm.password}
                    onChange={(e) =>
                      setAddForm({ ...addForm, password: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company Name
                </label>
                <input
                  type="text"
                  placeholder="Kurm Infotech"
                  value={addForm.companyName}
                  onChange={(e) =>
                    setAddForm({ ...addForm, companyName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Role
                  </label>
                  <select
                    value={addForm.role}
                    onChange={(e) =>
                      setAddForm({ ...addForm, role: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="admin">Admin</option>
                    <option value="manager">Manager</option>
                    <option value="agent">Agent</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Plan
                  </label>
                  <select
                    value={addForm.plan}
                    onChange={(e) =>
                      setAddForm({ ...addForm, plan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="free">Free</option>
                    <option value="demo">Demo (2 Hours)</option>
                    <option value="starter">Starter ($19/mo)</option>
                    <option value="growth">Growth ($49/mo)</option>
                    <option value="enterprise">Enterprise ($99/mo)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Billing Cycle
                  </label>
                  <select
                    disabled={
                      !["starter", "growth", "enterprise"].includes(
                        addForm.plan
                      )
                    }
                    value={addForm.billingCycle}
                    onChange={(e) =>
                      setAddForm({ ...addForm, billingCycle: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm disabled:opacity-50 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addForm.isActive}
                  onChange={(e) =>
                    setAddForm({ ...addForm, isActive: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-indigo-600"
                />
                Account Active immediately
              </label>

              <button
                type="submit"
                disabled={addLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                {addLoading ? "Creating User..." : "Create User"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
