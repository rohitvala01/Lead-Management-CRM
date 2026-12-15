"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { UserPlus, X, Shield, Trash2, Eye, Pencil, Loader2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useConfirm } from "@/context/ConfirmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import { TableRowsSkeleton } from "@/components/Skeleton";

const TeamDrawer = dynamic(() => import("@/components/TeamDrawer"), {
  ssr: false,
});

export default function TeamPage() {
  const { user, refreshAll } = useCrm();
  const confirmAction = useConfirm();
  const { toastSuccess, withLoader } = useToast();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerState, setDrawerState] = useState({
    open: false,
    member: null,
    mode: "view",
  });
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "agent",
    phone: "",
    department: "Sales",
  });

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setMembers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      await withLoader(async () => {
        const res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to create team member");
        }
        setModalOpen(false);
        setForm({
          name: "",
          email: "",
          password: "",
          role: "agent",
          phone: "",
          department: "Sales",
        });
        toastSuccess(
          `Team member "${data.user?.name || form.name}" created`,
          "Member Added"
        );
        fetchMembers();
        refreshAll();
      }, "Creating team member...");
    } catch (err) {
      setError(err?.message || "Failed to create team member");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (id, patch) => {
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/users/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to update team member");
        }
        toastSuccess("Team member updated", "Member Updated");
        fetchMembers();
        refreshAll();
      }, "Updating team member...");
    } catch {
      // Error toast handled by withLoader
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirmAction({
      title: "Remove Team Member",
      message: "Are you sure you want to remove this team member from the CRM?",
      confirmLabel: "Remove Member",
      tone: "danger",
      icon: "trash",
    });
    if (!ok) return;
    setDeletingId(id);
    try {
      await withLoader(async () => {
        const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to remove team member");
        }
        toastSuccess("Team member removed", "Member Removed");
        fetchMembers();
        refreshAll();
      }, "Removing team member...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setDeletingId(null);
    }
  };

  const isAdmin = user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Team & Roles
          </h1>
          <p className="text-sm text-slate-500">
            Manage team members, assign roles, and control CRM access.
          </p>
        </div>

        {(isAdmin || user?.role === "manager") && (
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer self-start"
          >
            <UserPlus className="h-4 w-4" />
            Add Team Member
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Member</th>
                <th className="px-4 py-3.5">Department</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableRowsSkeleton rows={5} cols={5} />
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: m.avatarColor || "#4f46e5" }}
                        >
                          {m.name?.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {m.name}
                          </p>
                          <p className="text-xs text-slate-500">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {m.department || "Sales"}
                    </td>
                    <td className="px-4 py-3.5">
                      {isAdmin && m.id !== user.id ? (
                        <LuxurySelect
                          size="sm"
                          value={m.role}
                          onChange={(val) => handleUpdate(m.id, { role: val })}
                          className="w-32"
                          options={[
                            { value: "admin", label: "Admin" },
                            { value: "manager", label: "Manager" },
                            { value: "agent", label: "Agent" },
                            { value: "viewer", label: "Viewer" },
                          ]}
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                          <Shield className="h-3 w-3 text-indigo-600" />
                          {m.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {isAdmin && m.id !== user.id ? (
                        <button
                          onClick={() =>
                            handleUpdate(m.id, { isActive: !m.isActive })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer ${
                            m.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {m.isActive ? "Active" : "Inactive"}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() =>
                            setDrawerState({
                              open: true,
                              member: m,
                              mode: "view",
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
                          title="View Member"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {(isAdmin || m.id === user?.id) && (
                          <button
                            onClick={() =>
                              setDrawerState({
                                open: true,
                                member: m,
                                mode: "edit",
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors cursor-pointer"
                            title="Edit Member"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}

                        {isAdmin && m.id !== user.id && (
                          <button
                            onClick={() => handleDelete(m.id)}
                            disabled={deletingId === m.id}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
                            title="Delete Member"
                          >
                            {deletingId === m.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Add Team Member
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3.5">
              <input
                type="text"
                required
                placeholder="Full Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Temporary Password (min 6 chars) *"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <LuxurySelect
                  value={form.role}
                  onChange={(val) => setForm({ ...form, role: val })}
                  options={[
                    ...(isAdmin
                      ? [
                          { value: "admin", label: "Admin" },
                          { value: "manager", label: "Manager" },
                        ]
                      : []),
                    { value: "agent", label: "Agent" },
                    { value: "viewer", label: "Viewer" },
                  ]}
                />
                <input
                  type="text"
                  placeholder="Department (Sales)"
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  {creating ? "Creating..." : "Create Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <TeamDrawer
        open={drawerState.open}
        member={drawerState.member}
        initialMode={drawerState.mode}
        isSelf={drawerState.member?.id === user?.id}
        canEdit={isAdmin || drawerState.member?.id === user?.id}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onSaved={(updatedUser) => {
          if (updatedUser) {
            setDrawerState((prev) => ({ ...prev, member: updatedUser }));
          }
          fetchMembers();
          refreshAll();
        }}
      />
    </div>
  );
}
