"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Building2,
  GitBranch,
  Share2,
  SlidersHorizontal,
  Plug,
  ArrowRight,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useToast } from "@/context/ToastContext";
import LuxurySelect from "@/components/LuxurySelect";
import { SettingsSkeleton } from "@/components/Skeleton";

const INDUSTRIES = [
  "IT & Software",
  "Real Estate",
  "Digital Agency",
  "Education / EdTech",
  "Healthcare",
  "E-Commerce",
  "Finance & Insurance",
  "Consulting",
  "Manufacturing",
  "General Business",
  "Other",
];

export default function SettingsPage() {
  const { settings, refreshAll } = useCrm();
  const { toastSuccess, toastError, withLoader } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [newSource, setNewSource] = useState("");
  const [optionInputs, setOptionInputs] = useState({});
  const [pwMode, setPwMode] = useState("change"); // "change" | "forgot"
  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    email: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  useEffect(() => {
    if (settings) {
      setForm({
        businessName: settings.businessName || "",
        industry: settings.industry || "General Business",
        autoAssignRoundRobin: Boolean(settings.autoAssignRoundRobin),
        statuses: settings.statuses || [],
        sources: settings.sources || [],
        customFields: settings.customFields || [],
      });
    }
  }, [settings]);

  if (!form) return <SettingsSkeleton />;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await withLoader(async () => {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to save settings");
        }
        await refreshAll();
        setSavedMsg("Settings saved successfully!");
        toastSuccess("Settings saved successfully", "Settings Updated");
        setTimeout(() => setSavedMsg(""), 3000);
      }, "Saving settings...");
    } catch {
      // Error toast handled by withLoader
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (pwForm.newPassword.trim().length < 6) {
      const msg = "New password must be at least 6 characters.";
      setPwError(msg);
      toastError(msg);
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      const msg = "New password and confirm password do not match.";
      setPwError(msg);
      toastError(msg);
      return;
    }

    setPwSaving(true);
    try {
      await withLoader(async () => {
        const res = await fetch("/api/auth/change-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: pwMode,
            currentPassword: pwForm.currentPassword,
            email: pwForm.email,
            newPassword: pwForm.newPassword,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update password");
        }
        setPwSuccess("Password updated successfully!");
        toastSuccess("Password updated successfully", "Password Changed");
        setPwForm({
          currentPassword: "",
          email: "",
          newPassword: "",
          confirmPassword: "",
        });
        setTimeout(() => setPwSuccess(""), 4000);
      }, "Updating password...");
    } catch (err) {
      setPwError(err?.message || "Network error while updating password.");
    } finally {
      setPwSaving(false);
    }
  };

  const addStatus = () => {
    const id = `stage_${Date.now()}`;
    setForm({
      ...form,
      statuses: [
        ...form.statuses,
        {
          id,
          label: "New Stage",
          color: "#6366f1",
          order: form.statuses.length,
          category: "open",
        },
      ],
    });
  };

  const moveStatus = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= form.statuses.length) return;
    const next = [...form.statuses];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setForm({ ...form, statuses: next });
  };

  const addSource = () => {
    const val = newSource.trim();
    if (!val || form.sources.includes(val)) return;
    setForm({
      ...form,
      sources: [...form.sources, val],
    });
    setNewSource("");
  };

  const addCustomField = () => {
    const key = `field_${Date.now()}`;
    setForm({
      ...form,
      customFields: [
        ...form.customFields,
        {
          key,
          label: "New Field",
          type: "text",
          options: [],
          required: false,
        },
      ],
    });
  };

  const addFieldOption = (idx) => {
    const val = (optionInputs[idx] || "").trim();
    if (!val) return;
    const next = [...form.customFields];
    const existing = next[idx].options || [];
    if (!existing.includes(val)) {
      next[idx] = { ...next[idx], options: [...existing, val] };
      setForm({ ...form, customFields: next });
    }
    setOptionInputs((prev) => ({ ...prev, [idx]: "" }));
  };

  return (
    <div className="w-full space-y-6">
      <form onSubmit={handleSave} className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ZOKEP Settings
          </h1>
          <p className="text-sm text-slate-500">
            Customize your business profile, pipeline stages, lead sources, and dynamic fields.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer self-start"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      {/* Top Row: Business Profile & Lead Sources */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Business Profile */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Business Profile
              </h2>
              <p className="text-xs text-slate-500">
                Workspace identity &amp; automatic lead routing
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Name
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) =>
                  setForm({ ...form, businessName: e.target.value })
                }
                placeholder="Your Company Name"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Industry
              </label>
              <LuxurySelect
                value={
                  INDUSTRIES.includes(form.industry) ? form.industry : "Other"
                }
                onChange={(val) => setForm({ ...form, industry: val })}
                options={INDUSTRIES}
              />
            </div>
          </div>

          {/* Toggle Switch for Round-Robin */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
            <div className="pr-4">
              <p className="text-sm font-semibold text-slate-800">
                Auto-Assign Round-Robin
              </p>
              <p className="text-xs text-slate-500">
                Automatically distribute new &amp; public leads evenly across active team members
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.autoAssignRoundRobin}
              onClick={() =>
                setForm({
                  ...form,
                  autoAssignRoundRobin: !form.autoAssignRoundRobin,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                form.autoAssignRoundRobin ? "bg-indigo-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  form.autoAssignRoundRobin ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Lead Sources */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Lead Sources
              </h2>
              <p className="text-xs text-slate-500">
                Channels available when creating or capturing leads
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2">
            {form.sources.map((src, idx) => (
              <span
                key={idx}
                className="inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700"
              >
                <span className="truncate">{src}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      sources: form.sources.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-full p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition-colors cursor-pointer"
                  title="Remove source"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add new source (e.g. LinkedIn, Instagram)"
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSource();
                }
              }}
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addSource}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Pipeline Statuses & Custom Lead Fields */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Pipeline Statuses */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pipeline Statuses
                </h2>
                <p className="text-xs text-slate-500">
                  Define and reorder the stages every lead moves through
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addStatus}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Status
            </button>
          </div>

          <div className="space-y-2.5">
            {form.statuses.map((st, idx) => (
              <div
                key={st.id}
                className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5"
              >
                <input
                  type="color"
                  value={st.color}
                  onChange={(e) => {
                    const next = [...form.statuses];
                    next[idx] = { ...st, color: e.target.value };
                    setForm({ ...form, statuses: next });
                  }}
                  className="h-8 w-8 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                  title="Stage color"
                />

                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const next = [...form.statuses];
                    next[idx] = { ...st, label: e.target.value };
                    setForm({ ...form, statuses: next });
                  }}
                  className="flex-1 min-w-[130px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                />

                <LuxurySelect
                  size="sm"
                  className="w-40"
                  value={st.category}
                  onChange={(val) => {
                    const next = [...form.statuses];
                    next[idx] = { ...st, category: val };
                    setForm({ ...form, statuses: next });
                  }}
                  options={[
                    { value: "open", label: "Open Stage", color: "#6366f1" },
                    { value: "won", label: "Won (Converted)", color: "#10b981" },
                    { value: "lost", label: "Lost (Closed)", color: "#ef4444" },
                  ]}
                />

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStatus(idx, -1)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === form.statuses.length - 1}
                    onClick={() => moveStatus(idx, 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  {form.statuses.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          statuses: form.statuses.filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                      title="Delete stage"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Lead Fields */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Custom Lead Fields
                </h2>
                <p className="text-xs text-slate-500">
                  Capture industry-specific fields on leads &amp; public form
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addCustomField}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Field
            </button>
          </div>

          {form.customFields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
              No custom fields yet. Click &ldquo;Add Field&rdquo; to create one.
            </div>
          ) : (
            <div className="space-y-3">
              {form.customFields.map((cf, idx) => (
                <div
                  key={cf.key}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Field Label"
                      value={cf.label}
                      onChange={(e) => {
                        const next = [...form.customFields];
                        next[idx] = { ...cf, label: e.target.value };
                        setForm({ ...form, customFields: next });
                      }}
                      className="flex-1 min-w-[150px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium focus:border-indigo-500 focus:outline-none"
                    />

                    <LuxurySelect
                      size="sm"
                      className="w-32"
                      value={cf.type}
                      onChange={(val) => {
                        const next = [...form.customFields];
                        next[idx] = { ...cf, type: val };
                        setForm({ ...form, customFields: next });
                      }}
                      options={[
                        { value: "text", label: "Text" },
                        { value: "number", label: "Number" },
                        { value: "select", label: "Dropdown" },
                        { value: "date", label: "Date" },
                      ]}
                    />

                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(cf.required)}
                        onChange={(e) => {
                          const next = [...form.customFields];
                          next[idx] = { ...cf, required: e.target.checked };
                          setForm({ ...form, customFields: next });
                        }}
                        className="rounded border-slate-300"
                      />
                      Required
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          customFields: form.customFields.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                      title="Delete field"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {cf.type === "select" && (
                    <div className="space-y-2 border-t border-slate-200/70 pt-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Dropdown Options
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(cf.options || []).map((opt, optIdx) => (
                          <span
                            key={optIdx}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {opt}
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...form.customFields];
                                next[idx] = {
                                  ...cf,
                                  options: (cf.options || []).filter(
                                    (_, i) => i !== optIdx
                                  ),
                                };
                                setForm({ ...form, customFields: next });
                              }}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add option..."
                          value={optionInputs[idx] || ""}
                          onChange={(e) =>
                            setOptionInputs((prev) => ({
                              ...prev,
                              [idx]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addFieldOption(idx);
                            }
                          }}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addFieldOption(idx)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Add Option
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Account Security &amp; Password
              </h2>
              <p className="text-xs text-slate-500">
                {pwMode === "change"
                  ? "Update your password using your current password."
                  : "Forgot your current password? Verify your registered email to set a new password."}
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setPwMode("change");
                setPwError("");
                setPwSuccess("");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                pwMode === "change"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Change Password
            </button>
            <button
              type="button"
              onClick={() => {
                setPwMode("forgot");
                setPwError("");
                setPwSuccess("");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                pwMode === "forgot"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Forgot Password?
            </button>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {pwError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {pwSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {pwMode === "change" ? (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Current Password
                </label>
                <input
                  type={showPw ? "text" : "password"}
                  required
                  placeholder="Enter current password"
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, currentPassword: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="Confirm your account email"
                  value={pwForm.email}
                  onChange={(e) =>
                    setPwForm({ ...pwForm, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                New Password
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                placeholder="Min 6 characters"
                value={pwForm.newPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, newPassword: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Confirm New Password
              </label>
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={pwForm.confirmPassword}
                onChange={(e) =>
                  setPwForm({ ...pwForm, confirmPassword: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowPw((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {showPw ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide passwords
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Show passwords
                </>
              )}
            </button>

            <button
              type="submit"
              disabled={pwSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {pwSaving
                ? "Updating..."
                : pwMode === "change"
                ? "Update Password"
                : "Reset Password"}
            </button>
          </div>
        </form>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Plug className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Platform Lead Capture Integrations
            </h2>
            <p className="text-xs text-slate-500">
              Connect Meta Lead Ads, Google Ads, LinkedIn, WhatsApp, Website forms, Zapier, and API keys in the Integration Hub.
            </p>
          </div>
        </div>
        <Link
          href="/integrations"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:self-auto"
        >
          Open Integration Hub
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
