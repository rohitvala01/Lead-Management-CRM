"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Kanban,
  LayoutDashboard,
  Lock,
  Plug,
  ShieldCheck,
  Sparkles,
  Users,
  CalendarDays,
  Zap,
  X,
  Building2,
  Smartphone,
  Landmark,
  AlertCircle,
} from "lucide-react";
import CrmLogo from "@/components/CrmLogo";
import { PRICING_PLANS, getPlanQuote } from "@/lib/pricingPlans";

const FEATURES = [
  {
    icon: Plug,
    title: "Multi-Platform Lead Capture",
    desc: "Auto-import leads in real time from Meta Lead Ads, Google Ads, LinkedIn, WhatsApp, Website forms, Zapier, and IndiaMART.",
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Kanban,
    title: "Visual Kanban Pipeline",
    desc: "Drag-and-drop deals across custom stages from New to Won with instant status updates and priority tags.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: Zap,
    title: "Round-Robin Auto-Assign",
    desc: "Distribute incoming leads fairly across your active sales reps the second they arrive.",
    color: "bg-amber-50 text-amber-600",
  },
  {
    icon: CalendarDays,
    title: "Follow-Up Calendar & Alerts",
    desc: "Schedule calls and meetings with real-time browser & in-app notifications so no follow-up slips.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: LayoutDashboard,
    title: "Live Conversion Analytics",
    desc: "Track source ROI, win rates, pipeline velocity, and team leaderboard metrics in one dashboard.",
    color: "bg-sky-50 text-sky-600",
  },
  {
    icon: Users,
    title: "Role-Based Team Workspace",
    desc: "Granular Admin, Manager, Sales Agent, and Viewer permissions with full activity audit trails.",
    color: "bg-rose-50 text-rose-600",
  },
];

const PLATFORMS = [
  { name: "Meta Lead Ads", tag: "FB & IG" },
  { name: "Google Ads", tag: "Search & YT" },
  { name: "LinkedIn Ads", tag: "B2B Forms" },
  { name: "WhatsApp Cloud", tag: "Instant Chat" },
  { name: "Website Forms", tag: "HTML / React" },
  { name: "Zapier & Make", tag: "5,000+ Apps" },
  { name: "IndiaMART", tag: "B2B Portal" },
];

export default function LandingPageClient() {
  const router = useRouter();
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [billingCycle, setBillingCycle] = useState("annual");
  const [copiedField, setCopiedField] = useState("");

  // Demo Modal State
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoForm, setDemoForm] = useState({
    name: "",
    email: "",
    phone: "",
    companyName: "",
    durationHours: 2,
  });
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");
  const [demoResult, setDemoResult] = useState(null);

  // Checkout Modal State
  const [checkoutPlanId, setCheckoutPlanId] = useState("");
  const [checkoutForm, setCheckoutForm] = useState({
    name: "",
    email: "",
    phone: "",
    companyName: "",
    paymentMethod: "card",
    cardNumber: "4242 •••• •••• 4242",
    cardExpiry: "12/28",
    cardCvv: "842",
    upiId: "business@upi",
    bankName: "HDFC Bank",
  });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [autoLoggingIn, setAutoLoggingIn] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setLoggedInUser(d.user);
      })
      .catch(() => {});
  }, []);

  const copyText = (val, key) => {
    navigator.clipboard.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(""), 1800);
  };

  const handleBookDemo = async (e) => {
    e.preventDefault();
    setDemoError("");
    setDemoLoading(true);
    try {
      const res = await fetch("/api/public/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(demoForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setDemoError(data.error || "Could not create demo account");
        return;
      }
      setDemoResult(data.credentials);
    } catch {
      setDemoError("Network error. Please try again.");
    } finally {
      setDemoLoading(false);
    }
  };

  const handlePurchase = async (e) => {
    e.preventDefault();
    setCheckoutError("");
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/public/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: checkoutForm.name,
          email: checkoutForm.email,
          phone: checkoutForm.phone,
          companyName: checkoutForm.companyName,
          planId: checkoutPlanId,
          billingCycle,
          paymentMethod: checkoutForm.paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Payment failed");
        return;
      }
      setCheckoutResult(data);
    } catch {
      setCheckoutError("Network error. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleInstantLogin = async (email, password) => {
    setAutoLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        router.push(`/login?email=${encodeURIComponent(email)}`);
      }
    } catch {
      router.push(`/login?email=${encodeURIComponent(email)}`);
    } finally {
      setAutoLoggingIn(false);
    }
  };

  const activeQuote = checkoutPlanId
    ? getPlanQuote(checkoutPlanId, billingCycle)
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <CrmLogo className="h-9 w-9 rounded-xl shadow-xs" />
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                UniversalCRM
              </span>
              <span className="ml-2 hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600 sm:inline-block">
                Lead Hub
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-indigo-600 transition-colors">
              Features
            </a>
            <a
              href="#integrations"
              className="hover:text-indigo-600 transition-colors"
            >
              Integrations
            </a>
            <a href="#pricing" className="hover:text-indigo-600 transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {loggedInUser ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                Go to Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDemoResult(null);
                    setDemoError("");
                    setDemoOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Book Live Demo
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-indigo-50/40 to-slate-50 pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
                <Zap className="h-3.5 w-3.5 text-indigo-600" />
                Instant Live Demo + Automated Lead Capture CRM
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-[1.12]">
                Capture Every Lead.{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Close Deals Faster.
                </span>
              </h1>

              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                Connect Meta Lead Ads, Google Ads, LinkedIn, WhatsApp, Website
                forms, and IndiaMART in minutes. Try a live timed demo workspace
                instantly, or pick a plan to get your own CRM credentials right
                away.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDemoResult(null);
                    setDemoError("");
                    setDemoOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 transition-all cursor-pointer"
                >
                  Book Free Live Demo
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-50 transition-all"
                >
                  View Pricing Plans
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-indigo-500" />
                  Instant 2-Hour Demo Access
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Auto-Provisioned Credentials
                </span>
                <span className="flex items-center gap-1.5">
                  <Plug className="h-4 w-4 text-violet-500" />
                  7+ Ad &amp; Form Integrations
                </span>
              </div>
            </div>

            {/* Hero Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-semibold text-slate-500">
                      UniversalCRM — Live Lead Stream
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Real-time Sync
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                    <p className="text-[11px] font-medium text-slate-500">
                      Leads Today
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                      148
                    </p>
                    <p className="text-[11px] font-semibold text-emerald-600">
                      +24% vs yesterday
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                    <p className="text-[11px] font-medium text-slate-500">
                      Avg Response
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                      1m 12s
                    </p>
                    <p className="text-[11px] font-semibold text-indigo-600">
                      Round-robin active
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100">
                    <p className="text-[11px] font-medium text-slate-500">
                      Win Rate
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                      34.2%
                    </p>
                    <p className="text-[11px] font-semibold text-violet-600">
                      Pipeline healthy
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      name: "Aarav Mehta",
                      source: "Meta Lead Ads",
                      stage: "Qualified",
                      badge: "bg-blue-50 text-blue-700",
                    },
                    {
                      name: "Sarah Jenkins",
                      source: "Google Ads",
                      stage: "Proposal Sent",
                      badge: "bg-amber-50 text-amber-700",
                    },
                    {
                      name: "Rohan Kapoor",
                      source: "WhatsApp Cloud",
                      stage: "New Lead",
                      badge: "bg-emerald-50 text-emerald-700",
                    },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {row.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Captured via {row.source}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${row.badge}`}
                      >
                        {row.stage}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Integrations Strip */}
      <section
        id="integrations"
        className="border-y border-slate-200 bg-white py-10"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400">
            Built-in Real-Time Lead Capture Integrations
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {PLATFORMS.map((p) => (
              <div
                key={p.name}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-3.5 text-center"
              >
                <span className="text-xs font-bold text-slate-900">
                  {p.name}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  {p.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Everything your sales team needs in one CRM
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Stop losing leads across spreadsheets, ad managers, and WhatsApp
              chats.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${f.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="border-t border-slate-200 bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              Simple, Transparent Pricing
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Choose the plan that fits your team
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Purchase a plan and receive your dedicated Admin ID &amp; Password
              credentials immediately after payment.
            </p>

            {/* Billing Cycle Toggle */}
            <div className="mt-7 inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  billingCycle === "monthly"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  billingCycle === "annual"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Annual
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                  Save 20%
                </span>
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_PLANS.map((plan) => {
              const price =
                billingCycle === "annual"
                  ? plan.annualPrice
                  : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between rounded-3xl border p-7 transition-all ${
                    plan.highlighted
                      ? "border-indigo-600 bg-indigo-50/30 shadow-xl shadow-indigo-100"
                      : "border-slate-200 bg-white shadow-xs"
                  }`}
                >
                  {plan.badge && (
                    <span
                      className={`absolute -top-3 right-6 rounded-full px-3 py-1 text-[11px] font-bold ${
                        plan.highlighted
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-900 text-white"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {plan.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      {plan.tagline}
                    </p>

                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-slate-900">
                        ${price}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        / month
                        {billingCycle === "annual"
                          ? ` (billed $${price * 12}/yr)`
                          : ""}
                      </span>
                    </div>

                    <ul className="mt-6 space-y-3 border-t border-slate-200/80 pt-6">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-xs font-medium text-slate-700"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutResult(null);
                      setCheckoutError("");
                      setCheckoutPlanId(plan.id);
                    }}
                    className={`mt-8 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
                      plan.highlighted
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-700"
                        : "bg-slate-900 text-white hover:bg-slate-800"
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <CrmLogo className="h-6 w-6 rounded-lg" />
            <span className="font-bold text-slate-800">UniversalCRM</span>
            <span>© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setDemoResult(null);
                setDemoOpen(true);
              }}
              className="hover:text-indigo-600 cursor-pointer"
            >
              Book Demo
            </button>
            <a href="#pricing" className="hover:text-indigo-600">
              Pricing
            </a>
            <Link href="/login" className="hover:text-indigo-600">
              Sign In
            </Link>
          </div>
        </div>
      </footer>

      {/* BOOK DEMO MODAL */}
      {demoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setDemoOpen(false)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {!demoResult ? (
              <form onSubmit={handleBookDemo} className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
                    <Clock className="h-3.5 w-3.5" />
                    Auto-Expiring Demo Account
                  </span>
                  <h3 className="mt-2.5 text-xl font-extrabold text-slate-900">
                    Book Your Instant Live Demo
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Get immediate CRM credentials. Your demo account
                    automatically turns off after 2 hours.
                  </p>
                </div>

                {demoError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {demoError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Rahul Sharma"
                      value={demoForm.name}
                      onChange={(e) =>
                        setDemoForm({ ...demoForm, name: e.target.value })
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
                      value={demoForm.phone}
                      onChange={(e) =>
                        setDemoForm({ ...demoForm, phone: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="rahul@company.com"
                    value={demoForm.email}
                    onChange={(e) =>
                      setDemoForm({ ...demoForm, email: e.target.value })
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
                    placeholder="Acme Corp"
                    value={demoForm.companyName}
                    onChange={(e) =>
                      setDemoForm({
                        ...demoForm,
                        companyName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-semibold text-indigo-900">
                    <Clock className="h-4 w-4 text-indigo-600" />
                    Demo Duration
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-indigo-700 border border-indigo-200">
                    2 Hours • Auto-Expires
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={demoLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {demoLoading
                    ? "Provisioning Demo Workspace..."
                    : "Generate Demo Login"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Demo Account Ready!
                    </h3>
                    <p className="text-xs text-slate-500">
                      Active for {demoResult.durationHours} hours (expires{" "}
                      {new Date(demoResult.expiresAt).toLocaleTimeString()})
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">
                        Demo Email / ID
                      </p>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {demoResult.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(demoResult.email, "demo-email")}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedField === "demo-email" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">
                        Temporary Password
                      </p>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {demoResult.password}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(demoResult.password, "demo-pass")
                      }
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedField === "demo-pass" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={autoLoggingIn}
                    onClick={() =>
                      handleInstantLogin(demoResult.email, demoResult.password)
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {autoLoggingIn
                      ? "Signing you in..."
                      : "Enter Demo Workspace Now"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/login?email=${encodeURIComponent(demoResult.email)}`}
                    className="text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Or sign in manually at /login
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT / PURCHASE PLAN MODAL */}
      {checkoutPlanId && activeQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative my-8 w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setCheckoutPlanId("")}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {!checkoutResult ? (
              <form onSubmit={handlePurchase} className="space-y-4">
                <div className="border-b border-slate-100 pb-3.5">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                    {activeQuote.plan.name} Plan •{" "}
                    {activeQuote.billingCycle === "annual"
                      ? "Annual Billing"
                      : "Monthly Billing"}
                  </span>
                  <div className="mt-2 flex items-baseline justify-between">
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Complete Your Purchase
                    </h3>
                    <span className="text-2xl font-extrabold text-indigo-600">
                      ${activeQuote.totalAmount}
                    </span>
                  </div>
                </div>

                {checkoutError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {checkoutError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Priya Patel"
                      value={checkoutForm.name}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          name: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Business / Company
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Growth Labs"
                        value={checkoutForm.companyName}
                        onChange={(e) =>
                          setCheckoutForm({
                            ...checkoutForm,
                            companyName: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Account Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="priya@growthlabs.com"
                      value={checkoutForm.email}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          email: e.target.value,
                        })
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
                      value={checkoutForm.phone}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          phone: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <label className="block text-xs font-bold text-slate-700">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "card", label: "Card", icon: CreditCard },
                      { id: "upi", label: "UPI", icon: Smartphone },
                      { id: "netbanking", label: "Netbanking", icon: Landmark },
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = checkoutForm.paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setCheckoutForm({
                              ...checkoutForm,
                              paymentMethod: m.id,
                            })
                          }
                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  {checkoutForm.paymentMethod === "card" && (
                    <div className="grid grid-cols-3 gap-2.5 pt-1">
                      <input
                        type="text"
                        required
                        value={checkoutForm.cardNumber}
                        onChange={(e) =>
                          setCheckoutForm({
                            ...checkoutForm,
                            cardNumber: e.target.value,
                          })
                        }
                        placeholder="Card Number"
                        className="col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={checkoutForm.cardExpiry}
                        onChange={(e) =>
                          setCheckoutForm({
                            ...checkoutForm,
                            cardExpiry: e.target.value,
                          })
                        }
                        placeholder="MM/YY"
                        className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={checkoutForm.cardCvv}
                        onChange={(e) =>
                          setCheckoutForm({
                            ...checkoutForm,
                            cardCvv: e.target.value,
                          })
                        }
                        placeholder="CVV"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {checkoutForm.paymentMethod === "upi" && (
                    <input
                      type="text"
                      required
                      value={checkoutForm.upiId}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          upiId: e.target.value,
                        })
                      }
                      placeholder="yourname@okaxis"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  )}

                  {checkoutForm.paymentMethod === "netbanking" && (
                    <select
                      value={checkoutForm.bankName}
                      onChange={(e) =>
                        setCheckoutForm({
                          ...checkoutForm,
                          bankName: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                    >
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>State Bank of India</option>
                      <option>Axis Bank</option>
                      <option>Kotak Mahindra Bank</option>
                    </select>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={checkoutLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <Lock className="h-4 w-4" />
                  {checkoutLoading
                    ? "Processing Payment..."
                    : `Pay $${activeQuote.totalAmount} & Get Credentials`}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Payment Successful!
                    </h3>
                    <p className="text-xs text-slate-500">
                      {checkoutResult.order.planName} Plan activated • Receipt{" "}
                      <span className="font-mono font-semibold">
                        {checkoutResult.order.transactionId}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
                  <p className="text-xs font-bold text-emerald-900">
                    Your Permanent CRM Login Credentials
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-emerald-100">
                    <div>
                      <p className="text-[11px] text-slate-500">Login Email</p>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {checkoutResult.credentials.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(checkoutResult.credentials.email, "paid-email")
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedField === "paid-email" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-emerald-100">
                    <div>
                      <p className="text-[11px] text-slate-500">Password</p>
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {checkoutResult.credentials.password}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          checkoutResult.credentials.password,
                          "paid-pass"
                        )
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedField === "paid-pass" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={autoLoggingIn}
                    onClick={() =>
                      handleInstantLogin(
                        checkoutResult.credentials.email,
                        checkoutResult.credentials.password
                      )
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {autoLoggingIn
                      ? "Logging in..."
                      : "Sign In & Launch CRM Now"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    href={checkoutResult.credentials.loginUrl}
                    className="text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Go to /login with pre-filled email
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
