import { connectDB } from "./db";
import Settings from "@/models/Settings";

export const DEFAULT_STATUSES = [
  { id: "new", label: "New", color: "#3b82f6", order: 0, category: "open" },
  {
    id: "contacted",
    label: "Contacted",
    color: "#8b5cf6",
    order: 1,
    category: "open",
  },
  {
    id: "qualified",
    label: "Qualified",
    color: "#06b6d4",
    order: 2,
    category: "open",
  },
  {
    id: "proposal",
    label: "Proposal Sent",
    color: "#f59e0b",
    order: 3,
    category: "open",
  },
  {
    id: "negotiation",
    label: "Negotiation",
    color: "#ec4899",
    order: 4,
    category: "open",
  },
  { id: "won", label: "Won", color: "#10b981", order: 5, category: "won" },
  { id: "lost", label: "Lost", color: "#ef4444", order: 6, category: "lost" },
];

export const DEFAULT_SOURCES = [
  "Website",
  "WhatsApp",
  "LinkedIn",
  "Google Ads",
  "Referral",
  "Social Media",
  "Trade Show",
  "Cold Call",
  "Other",
];

export async function ensureDefaultSettings(workspaceId = null, businessName = "") {
  await connectDB();
  const key = workspaceId ? `ws_${workspaceId.toString()}` : "default";
  let settings = await Settings.findOne({ key });
  if (!settings) {
    settings = await Settings.create({
      key,
      workspaceId: workspaceId || null,
      businessName:
        businessName || process.env.NEXT_PUBLIC_APP_NAME || "UniversalCRM",
      industry: "General Business",
      statuses: DEFAULT_STATUSES,
      sources: DEFAULT_SOURCES,
      customFields: [],
    });
  }
  return settings;
}
