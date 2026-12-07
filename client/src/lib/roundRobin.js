import User from "@/models/User";
import Lead from "@/models/Lead";

export async function pickRoundRobinAssignee(workspaceId = null) {
  const wsFilter = workspaceId
    ? { $or: [{ workspaceId }, { _id: workspaceId }, { createdBy: workspaceId }] }
    : {};
  const agents = await User.find({
    ...wsFilter,
    isActive: true,
    role: { $in: ["agent", "manager"] },
  })
    .sort({ createdAt: 1 })
    .select("_id")
    .lean();

  if (!agents.length) return null;

  const leadFilter = workspaceId
    ? { workspaceId, assignedTo: { $ne: null } }
    : { assignedTo: { $ne: null } };
  const latestAssigned = await Lead.findOne(leadFilter)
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
