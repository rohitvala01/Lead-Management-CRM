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
  Users,
  CalendarDays,
  Zap,
  X,
  Building2,
  Smartphone,
  Landmark,
  AlertCircle,
  Quote,
  Star,
  Activity,
  KeyRound,
  FileCheck2,
  Layers,
} from "lucide-react";
import CrmLogo from "@/components/CrmLogo";
import PwaInstallButton from "@/components/PwaInstallButton";
import { PRICING_PLANS, getPlanQuote } from "@/lib/pricingPlans";
import {
  CountUp,
  FaqSection,
  HeroLivePreview,
  InteractiveShowcase,
  Reveal,
} from "@/components/LandingAnimations";

const FEATURES = [
  {
    icon: Plug,
    title: "Multi-Platform Lead Capture",
    desc: "Auto-import leads in real time from Meta Lead Ads, Google Ads, LinkedIn, WhatsApp, Website forms, Zapier, and IndiaMART.",
    color: "bg-blue-50 text-blue-600 ring-1 ring-blue-100",
    accent: "group-hover:border-blue-300",
  },
  {
    icon: Kanban,
    title: "Visual Kanban Pipeline",
    desc: "Drag-and-drop deals across custom stages from New to Won with instant status updates and priority tags.",
    color: "bg-cyan-50 text-cyan-600 ring-1 ring-cyan-100",
    accent: "group-hover:border-cyan-300",
  },
  {
    icon: Zap,
    title: "Round-Robin Auto-Assign",
    desc: "Distribute incoming leads fairly across your active sales reps the second they arrive.",
    color: "bg-amber-50 text-amber-600 ring-1 ring-amber-100",
    accent: "group-hover:border-amber-300",
  },
  {
    icon: CalendarDays,
    title: "Follow-Up Calendar & Alerts",
    desc: "Schedule calls and meetings with real-time browser & in-app notifications so no follow-up slips.",
    color: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100",
    accent: "group-hover:border-emerald-300",
  },
  {
    icon: LayoutDashboard,
    title: "Live Conversion Analytics",
    desc: "Track source ROI, win rates, pipeline velocity, and team leaderboard metrics in one dashboard.",
    color: "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100",
    accent: "group-hover:border-indigo-300",
  },
  {
    icon: Users,
    title: "Role-Based Team Workspace",
    desc: "Granular Admin, Manager, Sales Agent, and Viewer permissions with full activity audit trails.",
    color: "bg-rose-50 text-rose-600 ring-1 ring-rose-100",
    accent: "group-hover:border-rose-300",
  },
];

const PLATFORMS_ROW_1 = [
  { name: "Meta Lead Ads", tag: "FB & IG Instant Forms", dot: "bg-blue-500" },
  { name: "Google Ads", tag: "Search & YouTube", dot: "bg-emerald-500" },
  { name: "LinkedIn Ads", tag: "B2B Lead Gen", dot: "bg-sky-500" },
  { name: "WhatsApp Cloud", tag: "Official API Chat", dot: "bg-green-500" },
  { name: "Website Forms", tag: "HTML / React / Next", dot: "bg-indigo-500" },
  { name: "Zapier & Make", tag: "5,000+ Connected Apps", dot: "bg-amber-500" },
];

const PLATFORMS_ROW_2 = [
  { name: "IndiaMART", tag: "B2B Buyer Portal", dot: "bg-rose-500" },
  { name: "Typeform", tag: "Conversational Forms", dot: "bg-violet-500" },
  { name: "Webflow", tag: "Native Webhook Sync", dot: "bg-blue-400" },
  { name: "Calendly", tag: "Booked Demo Events", dot: "bg-cyan-500" },
  { name: "Custom REST API", tag: "JSON Webhook Payload", dot: "bg-slate-500" },
  { name: "CSV Bulk Import", tag: "Instant Sheet Migration", dot: "bg-teal-500" },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Connect Lead Channels",
    desc: "Paste your unique ZOKEP webhook into Meta, Google, IndiaMART, or your website form in under 3 minutes.",
    icon: Plug,
  },
  {
    step: "02",
    title: "Auto-Assign in Real Time",
    desc: "Incoming leads are deduplicated, tagged by source, and routed via Round-Robin to your next available rep.",
    icon: Zap,
  },
  {
    step: "03",
    title: "Track & Follow Up",
    desc: "Reps get instant alerts, log calls, schedule follow-ups on the calendar, and drag deals across Kanban stages.",
    icon: CalendarDays,
  },
  {
    step: "04",
    title: "Close & Measure ROI",
    desc: "Watch win rates climb with live conversion analytics showing exactly which ad campaigns generate revenue.",
    icon: LayoutDashboard,
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Before ZOKEP, Meta leads sat in spreadsheets for hours. Now every lead is assigned in under 30 seconds and our demo-to-close rate jumped 38%.",
    name: "Raghavendra Nair",
    role: "VP of Sales, FinEdge Solutions",
    metric: "+38% Win Rate",
    initials: "RN",
  },
  {
    quote:
      "Having IndiaMART, WhatsApp Cloud, and Google Ads flowing into one Kanban board transformed our 18-person inside sales team overnight.",
    name: "Meera Deshmukh",
    role: "Head of Growth, BuildMart B2B",
    metric: "4.2x Faster Response",
    initials: "MD",
  },
  {
    quote:
      "The 2-hour live demo let our entire leadership team test role-based permissions and custom fields before we even pulled out a card.",
    name: "Daniel Brooks",
    role: "Founder, PeakScale Agency",
    metric: "14,000+ Leads Tracked",
    initials: "DB",
  },
];

export default function LandingPageClient() {
  const router = useRouter();
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [billingCycle, setBillingCycle] = useState("annual");
  const [copiedField, setCopiedField] = useState("");
  const [scrolled, setScrolled] = useState(false);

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
    paymentMethod: "razorpay",
  });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [autoLoggingIn, setAutoLoggingIn] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState(null);
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);

  const saveCredentialsToStorage = (creds) => {
    setSavedCredentials(creds);
    try {
      localStorage.setItem("zokep_saved_credentials", JSON.stringify(creds));
    } catch {}
  };

  useEffect(() => {
    const clearIfExpired = () => {
      try {
        const raw = localStorage.getItem("zokep_saved_credentials");
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.label === "2-Hour Live Demo" && !parsed?.expiresAt) {
          localStorage.removeItem("zokep_saved_credentials");
          setSavedCredentials(null);
          setCredentialsModalOpen(false);
          return;
        }
        if (parsed?.expiresAt && Date.now() >= Number(parsed.expiresAt)) {
          localStorage.removeItem("zokep_saved_credentials");
          setSavedCredentials(null);
          setCredentialsModalOpen(false);
          return;
        }
        if (parsed?.email && parsed?.password) {
          setSavedCredentials(parsed);
          fetch(
            `/api/public/credentials/check?email=${encodeURIComponent(
              parsed.email
            )}`
          )
            .then((r) => r.json())
            .then((d) => {
              if (d && d.valid === false) {
                localStorage.removeItem("zokep_saved_credentials");
                setSavedCredentials(null);
                setCredentialsModalOpen(false);
              }
            })
            .catch(() => {});
        }
      } catch {}
    };

    clearIfExpired();
    const interval = setInterval(clearIfExpired, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setLoggedInUser(d.user);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
      saveCredentialsToStorage({
        email: data.credentials.email,
        password: data.credentials.password,
        loginUrl: data.credentials.loginUrl,
        label: "2-Hour Live Demo",
        isDemo: true,
        expiresAt: data.credentials.expiresAt
          ? new Date(data.credentials.expiresAt).getTime()
          : Date.now() + 2 * 60 * 60 * 1000,
      });
    } catch {
      setDemoError("Network error. Please try again.");
    } finally {
      setDemoLoading(false);
    }
  };

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePurchase = async (e) => {
    e.preventDefault();
    setCheckoutError("");
    setCheckoutLoading(true);
    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setCheckoutError(
          "Could not load Razorpay Checkout. Please check your connection and try again."
        );
        setCheckoutLoading(false);
        return;
      }

      const orderRes = await fetch("/api/public/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: checkoutForm.name,
          email: checkoutForm.email,
          planId: checkoutPlanId,
          billingCycle,
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setCheckoutError(orderData.error || "Could not create Razorpay order");
        setCheckoutLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ZOKEP",
        description: `${activeQuote?.plan?.name || "CRM"} Plan (${billingCycle})`,
        order_id: orderData.orderId,
        prefill: {
          name: checkoutForm.name,
          email: checkoutForm.email,
          contact: checkoutForm.phone || undefined,
        },
        theme: { color: "#2563eb" },
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/api/public/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: checkoutForm.name,
                email: checkoutForm.email,
                phone: checkoutForm.phone,
                companyName: checkoutForm.companyName,
                planId: checkoutPlanId,
                billingCycle,
                paymentMethod: "razorpay",
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              setCheckoutError(
                verifyData.error || "Payment verification failed"
              );
              return;
            }
            setCheckoutResult(verifyData);
            saveCredentialsToStorage({
              email: verifyData.credentials.email,
              password: verifyData.credentials.password,
              loginUrl: verifyData.credentials.loginUrl,
              label: `${verifyData.order?.planName || "Premium"} Plan`,
              transactionId: verifyData.order?.transactionId,
            });
          } catch {
            setCheckoutError("Network error while verifying payment.");
          } finally {
            setCheckoutLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setCheckoutLoading(false);
          },
        },
      });

      rzp.on("payment.failed", (resp) => {
        setCheckoutError(
          resp?.error?.description || "Payment failed. Please try again."
        );
        setCheckoutLoading(false);
      });

      rzp.open();
    } catch {
      setCheckoutError("Network error. Please try again.");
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
    <div className="landing-page min-h-screen bg-slate-50 text-slate-900 overflow-x-clip">
      {/* Floating Sticky Rounded Frosted-White Navbar */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4 sm:px-6 lg:px-10 pointer-events-none">
        <div
          className={`pointer-events-auto flex w-full items-center justify-between rounded-full border px-5 py-2 sm:px-7 transition-all duration-300 ${
            scrolled
              ? "border-slate-200 bg-white/95 shadow-2xl shadow-slate-950/20 backdrop-blur-xl"
              : "border-white/80 bg-white/92 shadow-xl shadow-slate-950/15 backdrop-blur-lg"
          }`}
        >
          <Link href="/" className="group flex items-center">
            <CrmLogo className="h-11 transition-transform duration-300 group-hover:scale-105" />
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-bold text-slate-700 md:flex">
            <a
              href="#showcase"
              className="hover:text-indigo-700 transition-colors"
            >
              Product
            </a>
            <a
              href="#features"
              className="hover:text-indigo-700 transition-colors"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-indigo-700 transition-colors"
            >
              How It Works
            </a>
            <a
              href="#integrations"
              className="hover:text-indigo-700 transition-colors"
            >
              Integrations
            </a>
            <a
              href="#pricing"
              className="hover:text-indigo-700 transition-colors"
            >
              Pricing
            </a>
            <a href="#faq" className="hover:text-indigo-700 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <PwaInstallButton variant="nav" label="Install App" />
            {loggedInUser ? (
              <Link
                href="/dashboard"
                className="btn-shine inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-700 to-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-700/25 hover:brightness-110 transition-all"
              >
                Go to Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                {savedCredentials && (
                  <button
                    type="button"
                    onClick={() => setCredentialsModalOpen(true)}
                    title="View your saved CRM ID & Password"
                    aria-label="View your saved CRM ID & Password"
                    className="relative flex h-9 w-9 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                  </button>
                )}
                <Link
                  href="/login"
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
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
                  className="btn-shine inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-700 to-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-700/25 hover:brightness-110 transition-all cursor-pointer"
                >
                  Book Live Demo
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Dark Obsidian Animated Hero Section */}
      <section className="relative overflow-hidden bg-[#070B14] pt-28 pb-20 text-white sm:pt-32 sm:pb-28">
        {/* Ambient Aurora & Dot Grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
        <div className="animate-aurora pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl" />
        <div
          className="animate-aurora pointer-events-none absolute -bottom-24 right-0 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-3xl"
          style={{ animationDelay: "3s" }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <Reveal delay={80}>
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] leading-[1.08]">
                  Capture Every Lead.{" "}
                  <span className="animate-gradient-text bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                    Close Deals Faster.
                  </span>
                </h1>
              </Reveal>

              <Reveal delay={180}>
                <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
                  Connect Meta Lead Ads, Google Ads, LinkedIn, WhatsApp Cloud,
                  Website forms, and IndiaMART in minutes. Route leads via
                  round-robin, manage visual Kanban pipelines, and launch a live
                  2-hour sandbox workspace instantly.
                </p>
              </Reveal>

              <Reveal delay={250}>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDemoResult(null);
                      setDemoError("");
                      setDemoOpen(true);
                    }}
                    className="btn-shine inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/30 hover:brightness-110 hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    Book Free Live Demo
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#pricing"
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/10 hover:-translate-y-0.5 transition-all"
                  >
                    View Pricing Plans
                  </a>
                  <PwaInstallButton variant="hero" label="Download Mobile App" />
                </div>
              </Reveal>

              <Reveal delay={320}>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-medium text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-cyan-400" />
                    Instant 2-Hour Demo Access
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    Auto-Provisioned Credentials
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Plug className="h-4 w-4 text-blue-400" />
                    12+ Ad &amp; Form Integrations
                  </span>
                </div>
              </Reveal>
            </div>

            {/* Interactive Live Command Center Preview */}
            <div className="lg:col-span-6">
              <Reveal delay={200} direction="left">
                <HeroLivePreview />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Row Infinite Marquee Integrations Strip */}
      <section
        id="integrations"
        className="border-b border-slate-200 bg-white py-12 overflow-hidden"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400">
            Built-In Real-Time Lead Capture Integrations
          </p>
        </div>

        <div className="marquee-wrapper mt-7 space-y-3">
          {/* Row 1 */}
          <div className="animate-marquee gap-3">
            {[...PLATFORMS_ROW_1, ...PLATFORMS_ROW_1].map((p, i) => (
              <div
                key={`r1-${p.name}-${i}`}
                className="flex min-w-[210px] items-center gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-3 shadow-xs transition-all hover:border-blue-300 hover:bg-white hover:shadow-md"
              >
                <span className={`h-2.5 w-2.5 rounded-full ${p.dot}`} />
                <div>
                  <p className="text-xs font-bold text-slate-900">{p.name}</p>
                  <p className="text-[11px] text-slate-500">{p.tag}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Row 2 Reverse */}
          <div className="animate-marquee-reverse gap-3">
            {[...PLATFORMS_ROW_2, ...PLATFORMS_ROW_2].map((p, i) => (
              <div
                key={`r2-${p.name}-${i}`}
                className="flex min-w-[210px] items-center gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 px-4 py-3 shadow-xs transition-all hover:border-cyan-300 hover:bg-white hover:shadow-md"
              >
                <span className={`h-2.5 w-2.5 rounded-full ${p.dot}`} />
                <div>
                  <p className="text-xs font-bold text-slate-900">{p.name}</p>
                  <p className="text-[11px] text-slate-500">{p.tag}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Animated Impact Metrics Bar */}
      <section className="bg-slate-900 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {[
              {
                label: "Faster Speed-to-Lead",
                end: 10,
                suffix: "x",
                sub: "Instant webhook routing",
              },
              {
                label: "Webhook Uptime SLA",
                end: 99.9,
                decimals: 1,
                suffix: "%",
                sub: "Zero dropped ad leads",
              },
              {
                label: "Pipeline Velocity Lift",
                end: 3.4,
                decimals: 1,
                suffix: "x",
                sub: "Visual Kanban + Alerts",
              },
              {
                label: "Daily Leads Captured",
                end: 14500,
                suffix: "+",
                sub: "Across active workspaces",
              },
            ].map((stat, idx) => (
              <Reveal key={stat.label} delay={idx * 80}>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
                  <p className="font-mono text-3xl font-extrabold text-cyan-400 sm:text-4xl">
                    <CountUp
                      end={stat.end}
                      decimals={stat.decimals || 0}
                      suffix={stat.suffix}
                    />
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-white">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{stat.sub}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Product Showcase */}
      <section id="showcase" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Built for high-velocity sales teams
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Explore every module inside ZOKEP—from instant webhook
                ingestion to automated follow-up alerts.
              </p>
            </div>
          </Reveal>

          <InteractiveShowcase />
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Everything your sales team needs in one CRM
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Stop losing leads across spreadsheets, ad managers, and WhatsApp
                chats.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <Reveal key={f.title} delay={idx * 70}>
                  <div
                    className={`group h-full rounded-2xl border border-slate-200 bg-slate-50/40 p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:bg-white hover:shadow-xl ${f.accent}`}
                  >
                    <div
                      className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${f.color}`}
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
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Step Animated Workflow */}
      <section
        id="workflow"
        className="border-t border-slate-200 bg-slate-50 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                From ad click to closed deal in 4 automated steps
              </h2>
            </div>
          </Reveal>

          <div className="relative mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((w, idx) => {
              const Icon = w.icon;
              return (
                <Reveal key={w.step} delay={idx * 90}>
                  <div className="relative h-full rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-cyan-400 shadow-sm">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-2xl font-extrabold text-slate-200">
                        {w.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-extrabold text-slate-900">
                      {w.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {w.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customer Stories & Social Proof */}
      <section className="border-t border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Teams close more deals with ZOKEP
              </h2>
            </div>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {TESTIMONIALS.map((t, idx) => (
              <Reveal key={t.name} delay={idx * 80}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-slate-50/60 p-7 transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-xl">
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-amber-400" />
                      ))}
                    </div>
                    <Quote className="mt-5 h-6 w-6 text-blue-200" />
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-slate-200/80 pt-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-cyan-300">
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {t.name}
                      </p>
                      <p className="text-xs text-slate-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise Security Strip */}
      <section className="bg-[#070B14] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Built for multi-team governance &amp; data isolation
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  Every workspace is isolated with strict role-based access,
                  encrypted credentials, and complete activity audit trails.
                </p>
              </Reveal>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  icon: KeyRound,
                  title: "JWT + HTTP-Only Sessions",
                  desc: "Signed session tokens with instant role verification.",
                },
                {
                  icon: Users,
                  title: "Granular RBAC Permissions",
                  desc: "Admin, Manager, Sales Agent & Viewer access levels.",
                },
                {
                  icon: Activity,
                  title: "Full Activity Audit Logs",
                  desc: "Track every lead edit, stage change, and assignment.",
                },
                {
                  icon: Layers,
                  title: "Isolated Tenant Workspaces",
                  desc: "Dedicated credentials & custom fields per organization.",
                },
              ].map((sec, idx) => {
                const Icon = sec.icon;
                return (
                  <Reveal key={sec.title} delay={idx * 70}>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-cyan-400/30">
                      <Icon className="h-5 w-5 text-cyan-400" />
                      <h3 className="mt-2.5 text-sm font-bold text-white">
                        {sec.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">{sec.desc}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="border-t border-slate-200 bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Choose the plan that fits your team
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Purchase a plan and receive your dedicated Admin ID &amp;
                Password credentials immediately after payment.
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
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_PLANS.map((plan, idx) => {
              const price =
                billingCycle === "annual"
                  ? plan.annualPrice
                  : plan.monthlyPrice;
              return (
                <Reveal key={plan.id} delay={idx * 80}>
                  <div
                    className={`relative flex h-full flex-col justify-between rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1.5 ${
                      plan.highlighted
                        ? "border-blue-600 bg-gradient-to-b from-blue-50/50 to-white shadow-xl shadow-blue-950/10"
                        : "border-slate-200 bg-white shadow-xs hover:shadow-lg"
                    }`}
                  >
                    {plan.badge && (
                      <span
                        className={`absolute -top-3 right-6 rounded-full px-3 py-1 text-[11px] font-bold ${
                          plan.highlighted
                            ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-sm"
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
                        <span className="font-mono text-4xl font-extrabold text-slate-900">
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
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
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
                      className={`btn-shine mt-8 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
                        plan.highlighted
                          ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-600/25 hover:brightness-110"
                          : "bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                    >
                      {plan.cta}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="border-t border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Got questions? We have answers.
              </h2>
            </div>
          </Reveal>

          <FaqSection />
        </div>
      </section>

      {/* Final High-Converting CTA Banner */}
      <section className="bg-[#070B14] py-20 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-cyan-400/25 bg-gradient-to-br from-slate-900 via-[#0B1426] to-slate-900 p-8 text-center shadow-2xl sm:p-14">
              <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
              <div className="relative flex justify-center mb-5">
                <CrmLogo className="h-14" light />
              </div>
              <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to capture every lead automatically?
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
                Launch an instant 2-hour live demo workspace with zero setup, or
                pick a plan to get your dedicated ZOKEP credentials now.
              </p>
              <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setDemoResult(null);
                    setDemoError("");
                    setDemoOpen(true);
                  }}
                  className="btn-shine inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/30 hover:brightness-110 transition-all cursor-pointer"
                >
                  Start Instant 2-Hour Demo
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/10 transition-all"
                >
                  Compare Plans
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#050810] py-12 text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-xs sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <CrmLogo className="h-10" light />
            <p className="text-[11px] text-slate-500">
              © {new Date().getFullYear()} ZOKEP. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-medium">
            <a href="#showcase" className="hover:text-cyan-400 transition-colors">
              Product
            </a>
            <a href="#features" className="hover:text-cyan-400 transition-colors">
              Features
            </a>
            <a
              href="#integrations"
              className="hover:text-cyan-400 transition-colors"
            >
              Integrations
            </a>
            <button
              type="button"
              onClick={() => {
                setDemoResult(null);
                setDemoOpen(true);
              }}
              className="hover:text-cyan-400 transition-colors cursor-pointer"
            >
              Book Demo
            </button>
            <a href="#pricing" className="hover:text-cyan-400 transition-colors">
              Pricing
            </a>
            <Link href="/login" className="hover:text-cyan-400 transition-colors">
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

                {/* Razorpay Payment Info */}
                <div className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          Razorpay Secure Checkout
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Cards, UPI, Netbanking &amp; Wallets supported
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      256-bit SSL
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checkoutLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <Lock className="h-4 w-4" />
                  {checkoutLoading
                    ? "Opening Razorpay..."
                    : `Pay $${activeQuote.totalAmount} with Razorpay`}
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

      {/* SAVED CREDENTIALS MODAL */}
      {credentialsModalOpen && savedCredentials && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="animate-modal-pop relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setCredentialsModalOpen(false)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Your CRM Credentials
                  </h3>
                  <p className="text-xs text-slate-500">
                    {savedCredentials.label || "Active Workspace"}
                    {savedCredentials.transactionId
                      ? ` • ${savedCredentials.transactionId}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-emerald-100">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">Login Email</p>
                    <p className="truncate font-mono text-xs font-bold text-slate-900">
                      {savedCredentials.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(savedCredentials.email, "saved-email")
                    }
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedField === "saved-email" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-emerald-100">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500">Password</p>
                    <p className="truncate font-mono text-xs font-bold text-slate-900">
                      {savedCredentials.password}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(savedCredentials.password, "saved-pass")
                    }
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedField === "saved-pass" ? (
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
                      savedCredentials.email,
                      savedCredentials.password
                    )
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {autoLoggingIn
                    ? "Logging in..."
                    : "Sign In & Launch CRM Now"}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.removeItem("zokep_saved_credentials");
                    } catch {}
                    setSavedCredentials(null);
                    setCredentialsModalOpen(false);
                  }}
                  className="text-center text-xs font-medium text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  Clear saved credentials from this browser
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
