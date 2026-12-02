import Lead from "@/models/Lead";

export async function generateNextLeadCode() {
  const latest = await Lead.findOne({ leadCode: { $regex: /^LEAD\d+$/ } })
    .sort({ createdAt: -1 })
    .select("leadCode")
    .lean();

  if (!latest?.leadCode) {
    const count = await Lead.countDocuments();
    return `LEAD${String(count + 1).padStart(3, "0")}`;
  }

  const num = parseInt(latest.leadCode.replace("LEAD", ""), 10) || 0;
  return `LEAD${String(num + 1).padStart(3, "0")}`;
}
