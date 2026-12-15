"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Kanban,
  CalendarDays,
  UserCog,
  Plug,
  Settings,
  LogOut,
  MoreHorizontal,
  Sun,
  Moon,
  Clock,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import { useTheme } from "@/context/ThemeContext";
import FollowUpNotifier from "@/components/FollowUpNotifier";
import CrmLogo from "@/components/CrmLogo";
import { AppShellSkeleton } from "@/components/Skeleton";
import PwaInstallButton from "@/components/PwaInstallButton";

const ROLE_BADGE_STYLES = {
  admin: "bg-indigo-50 text-indigo-700 border-indigo-200",
  manager: "bg-amber-50 text-amber-700 border-amber-200",
  agent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  viewer: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { user, settings, loading, logout } = useCrm();
  const confirmAction = useConfirm();
  const { toastInfo, withLoader } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const [demoRemaining, setDemoRemaining] = useState("");

  useEffect(() => {
    if (!user?.isDemo || !user?.demoExpiresAt) return;
    const target = new Date(user.demoExpiresAt).getTime();

    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setDemoRemaining("00:00:00");
        logout();
        return;
      }
      const hrs = String(Math.floor(diff / 3600000)).padStart(2, "0");
      const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(
        2,
        "0"
      );
      const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
      setDemoRemaining(`${hrs}:${mins}:${secs}`);
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [user?.isDemo, user?.demoExpiresAt, logout]);

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: "Sign Out",
      message: "Are you sure you want to sign out of your CRM account?",
      confirmLabel: "Sign Out",
      tone: "danger",
      icon: "logout",
    });
    if (ok) {
      await withLoader(async () => {
        await logout();
        toastInfo("Signed out successfully", "Signed Out");
      }, "Signing out...");
    }
  };

  if (loading) {
    return <AppShellSkeleton />;
  }

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/leads", label: "Leads", icon: Users },
    { href: "/kanban", label: "Pipeline", icon: Kanban },
    { href: "/calendar", label: "Calendar", icon: CalendarDays },
    ...(user?.role === "admin"
      ? [
          { href: "/team", label: "Team", icon: UserCog },
          { href: "/integrations", label: "Integrations", icon: Plug },
          { href: "/settings", label: "Settings", icon: Settings },
        ]
      : []),
  ];

  const isActive = (href) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        <div className="flex flex-col gap-2.5 px-5 py-4 border-b border-slate-100">
          <CrmLogo className="h-10 self-start" autoDark />
          {settings?.businessName || user?.companyName ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">
                  {settings?.businessName || user?.companyName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {settings?.industry || "Lead Management"}
                </p>
              </div>
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            </div>
          ) : null}
        </div>

        <nav className="space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-indigo-600" : "text-slate-400"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {user && (
        <div className="border-t border-slate-100 p-3.5 space-y-2.5">
          <PwaInstallButton label="Install App" className="w-full" />
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-xs"
                style={{ backgroundColor: user.avatarColor || "#4f46e5" }}
              >
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <span
                    className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.viewer
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-500">
                  {user.email}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:block md:w-64">
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-2.5">
          <CrmLogo className="h-8" autoDark />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <FollowUpNotifier />
        </div>
      </header>

      {/* Mobile More Popover Menu (Remaining items + Account) */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px]"
            onClick={() => setMoreOpen(false)}
          />
          <div className="fixed bottom-16 right-3 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
            <div className="mb-1.5 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user?.email}
                </p>
              </div>
              {user?.role && (
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                    ROLE_BADGE_STYLES[user.role] || ROLE_BADGE_STYLES.viewer
                  }`}
                >
                  {user.role}
                </span>
              )}
            </div>

            {navItems.slice(4).length > 0 && (
              <div className="space-y-0.5 border-b border-slate-100 pb-1.5 mb-1.5">
                {navItems.slice(4).map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-indigo-50 text-indigo-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-indigo-600" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="space-y-1">
              <PwaInstallButton
                label="Install App"
                className="w-full justify-start rounded-xl border-0 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              />
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="md:pl-64 pb-20 md:pb-8">
        {user?.isDemo && (
          <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 px-4 py-2.5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  <strong>Live Demo Mode</strong> — Your temporary demo account
                  will automatically turn off in{" "}
                  <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono font-bold">
                    {demoRemaining || "--:--:--"}
                  </span>
                </span>
              </div>
              <Link
                href="/#pricing"
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 font-semibold text-indigo-700 shadow-xs hover:bg-indigo-50"
              >
                Choose a Plan
              </Link>
            </div>
          </div>
        )}
        <div className="hidden md:flex items-center justify-end gap-2.5 px-6 pt-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <FollowUpNotifier />
        </div>
        <div className="w-full px-4 py-4 sm:px-6">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white py-2 md:hidden">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] font-medium ${
                active ? "text-indigo-600" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
            moreOpen || navItems.slice(4).some((i) => isActive(i.href))
              ? "text-indigo-600"
              : "text-slate-500"
          }`}
          aria-label="More options"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
