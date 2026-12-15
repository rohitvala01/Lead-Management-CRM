"use client";

import { useEffect, useState } from "react";
import {
  X,
  Mail,
  Phone,
  Briefcase,
  Shield,
  Lock,
  Eye,
  Pencil,
  Save,
  Calendar,
  Copy,
  Check,
  Loader2,
} from "lucide-react";
import LuxurySelect from "@/components/LuxurySelect";
import { useToast } from "@/context/ToastContext";

export default function TeamDrawer({
  open,
  member,
  initialMode = "view",
  isSelf = false,
  canEdit = false,
  onClose,
  onSaved,
}) {
  const { toastSuccess, withLoader } = useToast();
  const [mounted, setMounted] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "Sales",
    role: "agent",
    isActive: true,
    password: "",
  });

  useEffect(() => {
    if (open) {
      setMounted(true);
      setMode(initialMode);
      setResettingPassword(false);
      setNewPassword("");
      setError("");
      if (member) {
        setForm({
          name: member.name || "",
          email: member.email || "",
          phone: member.phone || "",
          department: member.department || "Sales",
          role: member.role || "agent",
          isActive: member.isActive ?? true,
        });
      }
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimateIn(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setAnimateIn(false);
      const timer = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(timer);
    }
  }, [open, initialMode, member]);

  if (!mounted || !member) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await withLoader(async () => {
        const payload = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          department: form.department,
        };
        if (!isSelf) {
          payload.role = form.role;
          payload.isActive = form.isActive;
        }

        const res = await fetch(`/api/users/${member.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update member");
        }
        toastSuccess("Team member updated", "Member Updated");
        onSaved?.(data.user);
        setMode("view");
      }, "Saving member changes...");
    } catch (err) {
      setError(err?.message || "Network error while saving");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) return;
    setSavingPassword(true);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/users/${member.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: newPassword }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to reset password");
        }
        setResettingPassword(false);
        setNewPassword("");
        toastSuccess("Password reset successfully", "Password Updated");
        onSaved?.(data.user);
      }, "Resetting password...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
          animateIn ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Right Side Panel */}
      <aside
        className={`relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200 transition-transform duration-300 ease-out ${
          animateIn ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: member.avatarColor || "#4f46e5" }}
            >
              {member.name?.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">
                {member.name}
              </h2>
              <p className="text-xs capitalize text-slate-500">
                {member.role} · {member.department || "Sales"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => setMode(mode === "view" ? "edit" : "view")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {mode === "view" ? (
                  <>
                    <Pencil className="h-3.5 w-3.5 text-amber-600" />
                    Edit
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-indigo-600" />
                    View
                  </>
                )}
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Close panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {mode === "edit" ? (
            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="+1 555-0100"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) =>
                      setForm({ ...form, department: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {!isSelf && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Role
                    </label>
                    <LuxurySelect
                      value={form.role}
                      onChange={(val) => setForm({ ...form, role: val })}
                      options={[
                        { value: "admin", label: "Admin" },
                        { value: "manager", label: "Manager" },
                        { value: "agent", label: "Agent" },
                        { value: "viewer", label: "Viewer" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Account Status
                    </label>
                    <LuxurySelect
                      value={form.isActive ? "active" : "inactive"}
                      onChange={(val) =>
                        setForm({ ...form, isActive: val === "active" })
                      }
                      options={[
                        { value: "active", label: "Active", color: "#10b981" },
                        { value: "inactive", label: "Inactive", color: "#94a3b8" },
                      ]}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMode("view")}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Account Status
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      member.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {member.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-500">Email</p>
                      <p className="font-semibold text-slate-900">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Lock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] text-slate-500">Password</p>
                          <p className="font-mono text-sm font-semibold text-slate-900">
                            {member.visiblePassword || "Not available (reset below)"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {member.visiblePassword && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  member.visiblePassword
                                );
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1500);
                              }}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                              title="Copy password"
                            >
                              {copied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          {canEdit && !resettingPassword && (
                            <button
                              type="button"
                              onClick={() => setResettingPassword(true)}
                              className="ml-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {resettingPassword && (
                        <form
                          onSubmit={handleResetPassword}
                          className="mt-2.5 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            required
                            minLength={6}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="New password (min 6 chars)"
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={savingPassword || newPassword.length < 6}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                          >
                            {savingPassword ? "..." : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResettingPassword(false);
                              setNewPassword("");
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-500">Phone</p>
                      <p className="font-semibold text-slate-900">
                        {member.phone || "Not provided"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-500">Department</p>
                      <p className="font-semibold text-slate-900">
                        {member.department || "Sales"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Shield className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-500">Role</p>
                      <p className="font-semibold capitalize text-slate-900">
                        {member.role}
                      </p>
                    </div>
                  </div>

                  {member.createdAt && (
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-[11px] text-slate-500">Joined</p>
                        <p className="font-semibold text-slate-900">
                          {new Date(member.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
