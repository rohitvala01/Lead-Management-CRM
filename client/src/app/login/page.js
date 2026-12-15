"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import CrmLogo from "@/components/CrmLogo";
import { useToast } from "@/context/ToastContext";

export default function LoginPage() {
  const router = useRouter();
  const { toastSuccess, withLoader } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const emailParam = params.get("email");
      const expiredParam = params.get("expired");
      const deactivatedParam = params.get("deactivated");
      if (emailParam) {
        setForm((prev) => ({ ...prev, email: emailParam }));
      }
      if (expiredParam === "1") {
        setError(
          "Your demo session has expired. Please purchase a plan on the landing page to continue."
        );
      } else if (deactivatedParam === "1") {
        setError(
          "Your session ended because your account was deactivated or removed by the administrator."
        );
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    fetch("/api/auth/me", { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) {
          router.push("/dashboard");
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timeoutId));

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await withLoader(async () => {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Invalid email or password");
        }

        toastSuccess("Welcome back! Redirecting to dashboard...", "Signed In");
        router.push(data.redirectTo || "/dashboard");
        router.refresh();
      }, "Signing in...");
    } catch (err) {
      setError(err?.message || "Network error. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070B14] text-white">
      {/* Ambient Dot Grid & Drifting Aurora */}
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
      <div className="animate-aurora pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl" />
      <div
        className="animate-aurora pointer-events-none absolute -bottom-28 right-0 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-3xl"
        style={{ animationDelay: "3s" }}
      />

      <div className="relative flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md animate-lead-in">
          <div className="mb-7 flex flex-col items-center text-center">
            <Link href="/" className="group inline-flex flex-col items-center">
              <CrmLogo
                className="h-14 transition-transform duration-300 group-hover:scale-105"
                light
              />
            </Link>
          </div>

          <div className="relative rounded-3xl border border-white/15 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                Sign in
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Enter your workspace credentials
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-shine flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/30 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-4 text-center text-xs">
              <Link
                href="/"
                className="font-medium text-slate-400 hover:text-cyan-400 transition-colors"
              >
                ← Back to Home &amp; Pricing
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
