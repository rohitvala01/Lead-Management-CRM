import mongoose from "mongoose";
import User from "@/models/User";
import Lead from "@/models/Lead";

/**
 * Picks the next assignee based on who currently has the fewest "new" leads.
 * If candidateUserIds is provided and non-empty, selection is restricted to those users;
 * otherwise all active agents and managers in the workspace are eligible.
 */
export async function pickRoundRobinAssignee(
  workspaceId = null,
  candidateUserIds = null
) {
  const wsFilter = workspaceId
    ? { $or: [{ workspaceId }, { _id: workspaceId }, { createdBy: workspaceId }] }
    : {};

  const hasCandidates =
    Array.isArray(candidateUserIds) && candidateUserIds.length > 0;

  const userQuery = {
    ...wsFilter,
    isActive: true,
    ...(hasCandidates
      ? { _id: { $in: candidateUserIds } }
      : { role: { $in: ["agent", "manager"] } }),
  };

  const agents = await User.find(userQuery)
    .sort({ createdAt: 1 })
    .select("_id")
    .lean();

  if (!agents.length) return null;
  if (agents.length === 1) return agents[0]._id;

  const agentIds = agents.map((a) => a._id);
  const wsObjectId =
    workspaceId && mongoose.isValidObjectId(workspaceId)
      ? new mongoose.Types.ObjectId(workspaceId)
      : null;

  const matchStage = {
    status: "new",
    assignedTo: { $in: agentIds },
    ...(wsObjectId ? { workspaceId: wsObjectId } : {}),
  };

  const newCounts = await Lead.aggregate([
    { $match: matchStage },
    { $group: { _id: "$assignedTo", count: { $sum: 1 } } },
  ]);

  const countMap = new Map();
  for (const row of newCounts) {
    countMap.set(row._id.toString(), row.count);
  }

  let minCount = Infinity;
  for (const agent of agents) {
    const c = countMap.get(agent._id.toString()) || 0;
    if (c < minCount) minCount = c;
  }

  const tiedAgents = agents.filter(
    (a) => (countMap.get(a._id.toString()) || 0) === minCount
  );

  if (tiedAgents.length === 1) {
    return tiedAgents[0]._id;
  }

  // Break ties fairly using round-robin after the most recently assigned lead
  const latestAssigned = await Lead.findOne({
    ...(workspaceId ? { workspaceId } : {}),
    assignedTo: { $in: tiedAgents.map((a) => a._id) },
  })
    .sort({ createdAt: -1 })
    .select("assignedTo")
    .lean();

  if (!latestAssigned?.assignedTo) {
    return tiedAgents[0]._id;
  }

  const lastIdx = tiedAgents.findIndex(
    (a) => a._id.toString() === latestAssigned.assignedTo.toString()
  );
  const nextIdx = lastIdx === -1 ? 0 : (lastIdx + 1) % tiedAgents.length;
  return tiedAgents[nextIdx]._id;
}
