export const PRICING_PLANS = [
  {
    id: "starter",
    name: "Starter",
    tagline: "Perfect for solo founders & small sales teams getting started",
    monthlyPrice: 19,
    annualPrice: 15, // per month billed annually ($180/yr)
    badge: "",
    highlighted: false,
    cta: "Start with Starter",
    features: [
      "Up to 1,000 leads / month",
      "3 team member seats",
      "Visual Kanban Pipeline & Calendar",
      "Website & WhatsApp lead capture",
      "Email & in-app follow-up alerts",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    tagline: "Best for growing teams capturing leads from multiple ad platforms",
    monthlyPrice: 49,
    annualPrice: 39, // per month billed annually ($468/yr)
    badge: "Most Popular",
    highlighted: true,
    cta: "Choose Growth Plan",
    features: [
      "Unlimited leads & activities",
      "Up to 15 team member seats",
      "All 7+ integrations (Meta, Google Ads, LinkedIn, Zapier, IndiaMART)",
      "Round-robin smart lead auto-assignment",
      "Real-time analytics & conversion reports",
      "Custom pipeline stages & custom fields",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "Full-scale CRM automation with dedicated webhooks & unlimited seats",
    monthlyPrice: 99,
    annualPrice: 79, // per month billed annually ($948/yr)
    badge: "Best Value",
    highlighted: false,
    cta: "Go Enterprise",
    features: [
      "Unlimited leads & unlimited team seats",
      "Custom REST API keys & dedicated webhooks",
      "Role-based access (Admin, Manager, Agent, Viewer)",
      "Multi-source attribution & ROI tracking",
      "Priority onboarding & 24/7 support",
    ],
  },
];

export function getPlanQuote(planId, billingCycle = "monthly") {
  const plan = PRICING_PLANS.find((p) => p.id === planId);
  if (!plan) return null;
  const isAnnual = billingCycle === "annual";
  const monthlyRate = isAnnual ? plan.annualPrice : plan.monthlyPrice;
  const totalAmount = isAnnual ? plan.annualPrice * 12 : plan.monthlyPrice;
  return {
    plan,
    billingCycle: isAnnual ? "annual" : "monthly",
    monthlyRate,
    totalAmount,
  };
}
