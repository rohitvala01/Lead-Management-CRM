"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  GitBranch,
  Kanban,
  LayoutDashboard,
  Plug,
  TrendingUp,
  UserCheck,
  Zap,
} from "lucide-react";

/**
 * Scroll-triggered reveal wrapper using IntersectionObserver.
 * Transitions opacity and transform smoothly once the element enters the viewport.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform = {
    up: "translate-y-7",
    down: "-translate-y-7",
    left: "translate-x-7",
    right: "-translate-x-7",
    scale: "scale-95",
  }[direction];

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible
          ? "opacity-100 translate-x-0 translate-y-0 scale-100"
          : `opacity-0 ${hiddenTransform}`
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Animated number counter triggered when scrolled into view.
 */
export function CountUp({
  end,
  prefix = "",
  suffix = "",
  decimals = 0,
  duration = 1400,
}) {
  const ref = useRef(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const startTime = performance.now();
          const tick = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(end * eased);
            if (progress < 1) {
              requestAnimationFrame(tick);
            } else {
              setValue(end);
            }
          };
          requestAnimationFrame(tick);
          observer.unobserve(node);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [end, duration]);

  const formatted =
    decimals > 0
      ? value.toFixed(decimals)
      : Math.round(value).toLocaleString();

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

const STREAM_POOL = [
  {
    id: 1,
    name: "Aarav Mehta",
    company: "Mehta Logistics",
    source: "Meta Lead Ads",
    stage: "Qualified",
    rep: "Priya S.",
    value: "$4,200",
    badge: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  },
  {
    id: 2,
    name: "Sarah Jenkins",
    company: "CloudScale AI",
    source: "Google Ads",
    stage: "Proposal Sent",
    rep: "Vikram R.",
    value: "$12,500",
    badge: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  },
  {
    id: 3,
    name: "Rohan Kapoor",
    company: "Kora Interiors",
    source: "WhatsApp Cloud",
    stage: "New Lead",
    rep: "Auto-Assigned",
    value: "$2,800",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  {
    id: 4,
    name: "Elena Rostova",
    company: "Vanguard Retail",
    source: "LinkedIn Ads",
    stage: "Demo Booked",
    rep: "Ananya K.",
    value: "$9,400",
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
  },
  {
    id: 5,
    name: "Devansh Patel",
    company: "Apex Machinery",
    source: "IndiaMART",
    stage: "Hot Lead",
    rep: "Round-Robin #2",
    value: "$6,750",
    badge: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  },
];

/**
 * Interactive Hero Command Center with live-streaming leads and switchable views.
 */
export function HeroLivePreview() {
  const [activeTab, setActiveTab] = useState("stream");
  const [tick, setTick] = useState(0);
  const [leadsToday, setLeadsToday] = useState(148);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
      setLeadsToday((prev) => prev + 1);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const visibleLeads = [0, 1, 2].map(
    (offset) => STREAM_POOL[(tick + offset) % STREAM_POOL.length]
  );

  return (
    <div className="relative">
      {/* Ambient glow behind card */}
      <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-blue-600/25 via-cyan-500/15 to-indigo-500/20 blur-2xl" />

      <div className="relative rounded-3xl border border-white/15 bg-slate-900/90 p-5 shadow-2xl shadow-black/50 backdrop-blur-xl">
        {/* Window Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
            <span className="ml-2 text-xs font-semibold text-slate-300">
              UniversalCRM — Command Center
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-800/90 p-1 text-[11px] font-semibold">
            {[
              { id: "stream", label: "Live Stream" },
              { id: "kanban", label: "Pipeline" },
              { id: "routing", label: "Routing" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-2.5 py-1 transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Row */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5 transition-colors hover:border-cyan-400/30">
            <p className="text-[11px] font-medium text-slate-400">Leads Today</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-white tabular-nums">
              {leadsToday}
            </p>
            <p className="text-[11px] font-semibold text-emerald-400">
              +24% vs yesterday
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5 transition-colors hover:border-cyan-400/30">
            <p className="text-[11px] font-medium text-slate-400">
              Avg Response
            </p>
            <p className="mt-1 font-mono text-xl font-extrabold text-white">
              1m 12s
            </p>
            <p className="text-[11px] font-semibold text-cyan-400">
              Round-robin active
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5 transition-colors hover:border-cyan-400/30">
            <p className="text-[11px] font-medium text-slate-400">Win Rate</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-white">
              34.2%
            </p>
            <p className="text-[11px] font-semibold text-blue-400">
              +$48.2k pipeline
            </p>
          </div>
        </div>

        {/* Dynamic Tab Body */}
        {activeTab === "stream" && (
          <div className="mt-4 space-y-2.5">
            {visibleLeads.map((row, idx) => (
              <div
                key={`${row.id}-${tick}`}
                style={{ animationDelay: `${idx * 60}ms` }}
                className="animate-lead-in flex items-center justify-between rounded-xl border border-white/10 bg-slate-800/50 px-3.5 py-2.5 transition-colors hover:bg-slate-800/80"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/20 to-cyan-500/20 text-xs font-bold text-cyan-300 border border-cyan-400/20">
                    {row.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">
                      {row.name}{" "}
                      <span className="font-normal text-slate-400">
                        · {row.company}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {row.source} •{" "}
                      <span className="text-slate-300">{row.rep}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    {row.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "kanban" && (
          <div className="mt-4 grid grid-cols-3 gap-2.5 animate-lead-in">
            {[
              {
                stage: "New (14)",
                color: "border-t-cyan-400",
                items: ["Rohan Kapoor · $2.8k", "Neha Gupta · $5.1k"],
              },
              {
                stage: "Qualified (9)",
                color: "border-t-blue-400",
                items: ["Aarav Mehta · $4.2k", "Elena Rostova · $9.4k"],
              },
              {
                stage: "Won (6)",
                color: "border-t-emerald-400",
                items: ["Sarah Jenkins · $12.5k", "Apex Corp · $18.0k"],
              },
            ].map((col) => (
              <div
                key={col.stage}
                className={`rounded-xl border border-white/10 border-t-2 ${col.color} bg-slate-800/50 p-2.5`}
              >
                <p className="text-[11px] font-bold text-slate-200 mb-2">
                  {col.stage}
                </p>
                <div className="space-y-1.5">
                  {col.items.map((item) => (
                    <div
                      key={item}
                      className="rounded-lg bg-slate-900/90 px-2 py-1.5 text-[10px] font-medium text-slate-300 border border-white/5"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "routing" && (
          <div className="mt-4 space-y-2.5 animate-lead-in">
            {[
              {
                rep: "Priya Sharma",
                role: "Senior AE • Meta & LinkedIn",
                load: 84,
                status: "Next in Queue",
              },
              {
                rep: "Vikram Rathore",
                role: "Inside Sales • Google Ads",
                load: 68,
                status: "Active",
              },
              {
                rep: "Ananya Kulkarni",
                role: "Enterprise • WhatsApp & Web",
                load: 52,
                status: "Active",
              },
            ].map((r) => (
              <div
                key={r.rep}
                className="rounded-xl border border-white/10 bg-slate-800/50 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-white">{r.rep}</p>
                    <p className="text-[11px] text-slate-400">{r.role}</p>
                  </div>
                  <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                    {r.status}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-700">
                  <div
                    style={{ width: `${r.load}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const SHOWCASE_TABS = [
  {
    id: "capture",
    label: "Omnichannel Capture",
    icon: Plug,
    headline: "Every ad, form, and WhatsApp inquiry lands in one clean inbox.",
    desc: "Stop exporting CSVs from Meta Lead Ads or missing IndiaMART buyer alerts. UniversalCRM ingests webhook payloads in under 300ms, deduplicates contacts, and enriches company metadata automatically.",
    bullets: [
      "Zero-code webhooks for Meta, Google, LinkedIn & IndiaMART",
      "Automatic duplicate detection by phone & email",
      "UTM campaign & ad-set attribution preserved per lead",
    ],
    metricLabel: "Ingestion Latency",
    metricValue: "280ms avg",
  },
  {
    id: "kanban",
    label: "Visual Pipeline",
    icon: Kanban,
    headline: "Drag-and-drop deals across custom stages with zero friction.",
    desc: "See your entire revenue pipeline at a glance. Move leads from New → Contacted → Proposal → Won with instant activity logs, deal values, and priority badges.",
    bullets: [
      "Custom pipeline stages tailored to your sales cycle",
      "Instant stage conversion & deal value rollups",
      "Inline quick-actions for calls, notes, and status changes",
    ],
    metricLabel: "Pipeline Clarity",
    metricValue: "100% real-time",
  },
  {
    id: "routing",
    label: "Round-Robin Engine",
    icon: Zap,
    headline: "Route hot leads to available reps in under a second.",
    desc: "Speed-to-lead wins deals. Our round-robin engine balances workload fairly across your active sales agents, respects availability, and triggers instant notifications.",
    bullets: [
      "Fair, automated lead distribution across active reps",
      "Source-based or team-based assignment rules",
      "Full audit trail of every reassignment",
    ],
    metricLabel: "Speed-to-Lead",
    metricValue: "10x faster",
  },
  {
    id: "followups",
    label: "Smart Follow-Ups",
    icon: CalendarDays,
    headline: "Never let a warm prospect go cold with automated reminders.",
    desc: "Schedule callbacks, demos, and WhatsApp follow-ups directly inside each lead drawer. Built-in browser and in-app alerts keep every rep on schedule.",
    bullets: [
      "Calendar view of upcoming calls & overdue tasks",
      "Real-time browser & dashboard reminder alerts",
      "One-click reschedule and call outcome logging",
    ],
    metricLabel: "Missed Follow-Ups",
    metricValue: "Reduced by 89%",
  },
  {
    id: "analytics",
    label: "Revenue Analytics",
    icon: LayoutDashboard,
    headline: "Know which ad channel and sales rep drives real ROI.",
    desc: "Track source-by-source conversion rates, rep leaderboards, response times, and monthly revenue velocity—all updated live as deals move.",
    bullets: [
      "Channel ROI breakdown across Meta, Google & Organic",
      "Rep performance leaderboard & win-rate tracking",
      "Exportable executive reports in one click",
    ],
    metricLabel: "Conversion Lift",
    metricValue: "+34.2% avg",
  },
];

/**
 * Interactive 5-tab Product Showcase section.
 */
export function InteractiveShowcase() {
  const [activeId, setActiveId] = useState("capture");
  const active =
    SHOWCASE_TABS.find((t) => t.id === activeId) || SHOWCASE_TABS[0];
  const ActiveIcon = active.icon;

  return (
    <div className="mt-12">
      {/* Tab Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SHOWCASE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveId(tab.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-all duration-300 cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white shadow-lg shadow-slate-900/20 scale-[1.02]"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  isActive ? "text-cyan-400" : "text-slate-400"
                }`}
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Showcase Panel */}
      <div
        key={active.id}
        className="animate-lead-in mt-8 grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <ActiveIcon className="h-3.5 w-3.5" />
            {active.label}
          </div>
          <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {active.headline}
          </h3>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            {active.desc}
          </p>
          <ul className="space-y-2.5 pt-1">
            {active.bullets.map((b) => (
              <li
                key={b}
                className="flex items-start gap-2.5 text-sm font-medium text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Visual Right Card */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white shadow-2xl">
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-cyan-500/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-blue-600/20 blur-2xl" />

            <div className="relative flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500">
                  <ActiveIcon className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{active.label}</p>
                  <p className="text-[11px] text-slate-400">
                    Live Workspace Module
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-right">
                <p className="text-[10px] uppercase tracking-wider text-emerald-300">
                  {active.metricLabel}
                </p>
                <p className="font-mono text-xs font-extrabold text-white">
                  {active.metricValue}
                </p>
              </div>
            </div>

            <div className="relative mt-5 space-y-3">
              {[
                {
                  title: "Webhook Payload Verified",
                  sub: "Signature valid • Lead enriched with company & UTM data",
                  icon: CheckCircle2,
                  tag: "Step 1",
                },
                {
                  title: "Assigned via Round-Robin",
                  sub: "Matched to active rep in Sales Pod A",
                  icon: UserCheck,
                  tag: "Step 2",
                },
                {
                  title: "Follow-Up & Alert Triggered",
                  sub: "In-app notification + 15-min SLA timer started",
                  icon: BellRing,
                  tag: "Step 3",
                },
              ].map((step) => {
                const StepIcon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <StepIcon className="h-4 w-4 text-cyan-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-white">
                          {step.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {step.sub}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-cyan-300">
                      {step.tag}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const FAQS = [
  {
    q: "How fast can we connect Meta Lead Ads, Google Ads, or WhatsApp?",
    a: "Under 5 minutes. Every workspace comes with ready-to-use webhook URLs and step-by-step integration cards for Meta, Google, LinkedIn, WhatsApp Cloud, Zapier, Make, Website forms, and IndiaMART.",
  },
  {
    q: "What happens when I book a Live Demo?",
    a: "You get instant, auto-provisioned Admin credentials for a live UniversalCRM sandbox pre-loaded with sample leads and pipelines. Your demo workspace stays active for 2 hours so your team can test everything hands-on.",
  },
  {
    q: "Do I get my CRM credentials immediately after purchasing a plan?",
    a: "Yes. As soon as checkout completes, your dedicated workspace and Super Admin ID & Password are generated on-screen and ready for one-click sign-in.",
  },
  {
    q: "Can I add custom lead fields and custom pipeline stages?",
    a: "Yes. Admins can configure custom pipeline stages, lead sources, priority tags, and custom fields directly from Settings without writing any code.",
  },
  {
    q: "How does Round-Robin lead assignment work?",
    a: "Incoming leads are distributed sequentially across your active sales agents so no single rep is overloaded and every prospect receives a fast response.",
  },
  {
    q: "Is role-based access control included?",
    a: "Yes. You can invite team members as Admins, Managers, Sales Agents, or Viewers, with granular visibility and full activity audit logs.",
  },
];

/**
 * Smooth animated FAQ accordion.
 */
export function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className={`rounded-2xl border transition-all duration-300 ${
              isOpen
                ? "border-blue-300 bg-white shadow-md shadow-blue-950/5"
                : "border-slate-200 bg-white/80 hover:border-slate-300"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-900 sm:text-base">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-300 ${
                  isOpen ? "rotate-180 text-blue-600" : ""
                }`}
              />
            </button>
            <div
              className={`grid transition-all duration-300 ease-in-out ${
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
