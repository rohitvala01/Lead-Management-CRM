import User from "@/models/User";
import Lead from "@/models/Lead";

export async function pickRoundRobinAssignee() {
  const agents = await User.find({
    isActive: true,
    role: { $in: ["agent", "manager"] },
  })
    .sort({ createdAt: 1 })
    .select("_id")
    .lean();

  if (!agents.length) return null;

  const latestAssigned = await Lead.findOne({ assignedTo: { $ne: null } })
    .sort({ createdAt: -1 })
    .select("assignedTo")
    .lean();

  if (!latestAssigned?.assignedTo) {
    return agents[0]._id;
  }

  const lastIdx = agents.findIndex(
    (a) => a._id.toString() === latestAssigned.assignedTo.toString()
  );
  const nextIdx = lastIdx === -1 ? 0 : (lastIdx + 1) % agents.length;
  return agents[nextIdx]._id;
}
